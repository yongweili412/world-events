# -*- coding: utf-8 -*-
"""来源链接存档备份：给高价值事件的来源查 Wayback Machine 快照。

背景（2026-12-10）：linkcheck 实测来源链接失效率 19.9%（397/2000），
「永久存档」的核心承诺在漏——五分之一的原始报道已打不开。

策略（保守、只读为主）：
  · 只处理 archiveValue >= MIN_VALUE 的事件（先照顾高价值）；
  · 对每个来源 URL 查 Wayback 是否**已有**快照（archive.org/wayback/available），
    有则把快照地址写进 sources[].archiveUrl，详情页可显示「快照备份」；
  · 不主动触发新存档（save 接口有速率限制且对第三方站点不友好），
    只做「查已有快照 + 记录」；
  · 进度记在 data/link_archive_progress.json，已查过的 URL 不再重复查；
  · 限速 1 秒/次，避免把 archive.org 打出 429。

用法：
  python scraper/archive_links.py --limit 500                 # 云端一批
  python scraper/archive_links.py --limit 500 --dry-run       # 只统计
  python scraper/archive_links.py --limit 500 --recent-months 12
"""
import argparse
import datetime
import json
import os
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scraper"))

PROGRESS = os.path.join(ROOT, "data", "link_archive_progress.json")
REPORT = os.path.join(ROOT, "data", "link_archive_report.json")
MIN_VALUE = 75
UA = {"User-Agent": "world-events-archive/1.0 (link preservation; github.com/yongweili412/world-events)"}
TIMEOUT = 20


def load_progress():
    try:
        with open(PROGRESS, encoding="utf-8") as f:
            d = json.load(f)
    except Exception:
        d = {}
    d.setdefault("tried", [])
    d.setdefault("found", 0)
    d.setdefault("missing", 0)
    return d


def save_progress(p):
    os.makedirs(os.path.dirname(PROGRESS) or ".", exist_ok=True)
    with open(PROGRESS, "w", encoding="utf-8") as f:
        json.dump(p, f, ensure_ascii=False, indent=1)


def wayback_snapshot(url):
    """查 Wayback 是否有快照；返回快照地址或 None。"""
    api = "http://archive.org/wayback/available?url=" + urllib.parse.quote(url, safe="")
    try:
        req = urllib.request.Request(api, headers=UA)
        with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
            data = json.loads(r.read())
    except Exception:
        return None
    snaps = (data.get("archived_snapshots") or {}).get("closest") or {}
    if snaps.get("available") and snaps.get("url"):
        return snaps["url"].replace("http://", "https://", 1)
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=500)
    ap.add_argument("--recent-months", type=int, default=0)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    import scraper as sp
    events = sp.load_events()
    prog = load_progress()
    tried = set(prog["tried"])

    date_cut = ""
    if args.recent_months > 0:
        date_cut = (datetime.date.today() - datetime.timedelta(days=args.recent_months * 30)).isoformat()

    cand = []
    for ev in events:
        if (ev.get("archiveValue") or 0) < MIN_VALUE:
            continue
        if date_cut and str(ev.get("date") or "") < date_cut:
            continue
        for s in (ev.get("sources") or []):
            u = str(s.get("url") or "")
            if not u.startswith("http") or s.get("archiveUrl"):
                continue
            if u in tried:
                continue
            cand.append((ev, s, u))

    # 去重：同一 URL 只查一次
    seen, uniq = set(), []
    for ev, s, u in cand:
        if u in seen:
            continue
        seen.add(u)
        uniq.append((ev, s, u))

    batch = uniq[:args.limit]
    print(f"候选 {len(uniq):,} 个来源（时间窗={date_cut or '不限'}），本次处理 {len(batch)} 个 "
          f"dry-run={args.dry_run}", flush=True)

    found = missing = 0
    for ev, s, u in batch:
        snap = wayback_snapshot(u)
        prog["tried"].append(u)
        if snap:
            s["archiveUrl"] = snap
            found += 1
            print(f"  ✅ {ev.get('id')} → {snap[:80]}", flush=True)
        else:
            missing += 1
        time.sleep(1.0)

    prog["found"] += found
    prog["missing"] += missing
    print(f"\n本次：找到快照 {found} / 无快照 {missing}（累计找到 {prog['found']}）", flush=True)

    if args.dry_run:
        print("DRY-RUN：不写回、不记进度", flush=True)
        return 0

    save_progress(prog)
    with open(REPORT, "w", encoding="utf-8") as f:
        json.dump({
            "generatedAt": datetime.datetime.now().isoformat(timespec="seconds"),
            "lastRun": {"processed": len(batch), "found": found, "missing": missing},
            "totals": {"tried": len(prog["tried"]), "found": prog["found"], "missing": prog["missing"]},
            "note": "archiveUrl 写在 sources[] 上；无快照的来源仍需人工或后续批次处理",
        }, f, ensure_ascii=False, indent=1)

    if found:
        sp.save_events(events)
        import subprocess
        r = subprocess.run([sys.executable, "scraper/shard_events.py", "split"],
                           cwd=ROOT, capture_output=True, text=True, timeout=900)
        if r.returncode != 0:
            print("  ❌ split 失败，本次不落库，避免数据丢失", flush=True)
            return 1
        print("  💾 已落盘到分片真源", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
