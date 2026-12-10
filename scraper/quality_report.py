# -*- coding: utf-8 -*-
"""数据质量体检：量化三类历史遗留问题，并标出「可自动修」与「需长期投入」。

2026-12-10 现状：
  · 单来源 86%（缺交叉验证）
  · timeline 只有 1 条 92%（事件脉络形同虚设）
  · 描述 <40 字 20%（详情页信息量不足）

本脚本不直接改数据，只产出可执行的清单：
  1. 疑似重复未合并（同日期 + 同国家 + 标题高度相似）→ 可高置信度自动合并
  2. 短描述 + 高价值 + 有来源                          → 需抓全文重写（要网络与 LLM）
  3. 单来源 + 高价值                                   → 需补第二来源（要新数据源）

用法：
  python scraper/quality_report.py            # 只出报告
  python scraper/quality_report.py --merge    # 同时执行高置信度重复合并
"""
import argparse
import collections
import datetime
import difflib
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHARD_DIR = os.path.join(ROOT, "data", "events")
REPORT = os.path.join(ROOT, "data", "quality_report.json")

MIN_VALUE = 75          # 高价值阈值（与静态页一致）
SHORT_DESC = 40         # 描述字数下限
MERGE_SIM = 0.85        # 自动合并的标题相似度阈值（保守）


def load():
    files, rows = {}, []
    for p in sorted(os.listdir(SHARD_DIR)):
        if not re.match(r"^\d{4}(-\d{2})?\.json$", p):
            continue
        data = json.load(open(os.path.join(SHARD_DIR, p), encoding="utf-8"))
        files[p[:-5]] = data
        rows.extend(data)
    return files, rows


def country_of(e):
    return ((e.get("location") or {}).get("country") or "").strip()


def norm_title(t):
    """去标点与空白，便于相似度比较。"""
    return re.sub(r"[\s，。、；：！？,.;:!?\"'“”‘’（）()《》\-—·]+", "", (t or "").lower())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--merge", action="store_true", help="执行高置信度重复合并")
    args = ap.parse_args()

    files, rows = load()
    print(f"全库 {len(rows):,} 条", flush=True)

    # ---- 1. 疑似重复未合并 ----
    by_key = collections.defaultdict(list)
    for e in rows:
        d = (e.get("date") or "")[:10]
        if d:
            by_key[(d, country_of(e))].append(e)

    dup_pairs, merged_ids = [], set()
    for key, items in by_key.items():
        if len(items) < 2:
            continue
        used = set()
        for i, a in enumerate(items):
            if a["id"] in merged_ids or i in used:
                continue
            for j in range(i + 1, len(items)):
                if j in used:
                    continue
                b = items[j]
                if b["id"] in merged_ids:
                    continue
                sim = difflib.SequenceMatcher(None, norm_title(a.get("title")),
                                              norm_title(b.get("title"))).ratio()
                if sim >= MERGE_SIM:
                    dup_pairs.append({"date": key[0], "country": key[1], "sim": round(sim, 3),
                                      "keep": a["id"], "drop": b["id"],
                                      "keepTitle": a.get("title"), "dropTitle": b.get("title")})
                    merged_ids.add(b["id"])
                    used.add(j)
                    break

    # ---- 2/3. 短描述与单来源（高价值） ----
    short_desc, single_src = [], []
    for e in rows:
        if (e.get("archiveValue") or 0) < MIN_VALUE:
            continue
        desc = (e.get("description") or "").strip()
        if len(desc) < SHORT_DESC and e.get("sources"):
            short_desc.append({"id": e["id"], "date": e.get("date"), "len": len(desc),
                               "title": e.get("title"), "value": e.get("archiveValue")})
        if len(e.get("sources") or []) == 1:
            single_src.append({"id": e["id"], "date": e.get("date"),
                               "title": e.get("title"), "value": e.get("archiveValue")})

    short_desc.sort(key=lambda x: -(x["value"] or 0))
    single_src.sort(key=lambda x: -(x["value"] or 0))

    stats = {
        "total": len(rows),
        "singleSource": sum(1 for e in rows if len(e.get("sources") or []) == 1),
        "timelineSingle": sum(1 for e in rows if len(e.get("timeline") or []) <= 1),
        "shortDesc": sum(1 for e in rows if len((e.get("description") or "").strip()) < SHORT_DESC),
        "suspectedDuplicates": len(dup_pairs),
    }
    stats["singleSourceRatio"] = round(stats["singleSource"] / stats["total"], 4)
    stats["timelineSingleRatio"] = round(stats["timelineSingle"] / stats["total"], 4)
    stats["shortDescRatio"] = round(stats["shortDesc"] / stats["total"], 4)

    print("\n=== 现状 ===")
    print(f"  单来源      {stats['singleSource']:,} ({stats['singleSourceRatio']:.1%})")
    print(f"  timeline单条 {stats['timelineSingle']:,} ({stats['timelineSingleRatio']:.1%})")
    print(f"  描述<40字   {stats['shortDesc']:,} ({stats['shortDescRatio']:.1%})")
    print(f"  疑似重复未合并 {len(dup_pairs):,} 对（相似度>={MERGE_SIM}）")
    print(f"  高价值+短描述 {len(short_desc):,} 条 | 高价值+单来源 {len(single_src):,} 条")

    # ---- 可自动修：高置信度合并 ----
    if args.merge and dup_pairs:
        idx = {e["id"]: e for rs in files.values() for e in rs}
        done = 0
        for pair in dup_pairs:
            keep, drop = idx.get(pair["keep"]), idx.get(pair["drop"])
            if not keep or not drop:
                continue
            urls = {s.get("url") for s in (keep.get("sources") or [])}
            for s in (drop.get("sources") or []):
                if s.get("url") not in urls:
                    keep.setdefault("sources", []).append(s)
                    urls.add(s.get("url"))
            seen = {(t.get("date"), (t.get("text") or "")[:40]) for t in (keep.get("timeline") or [])}
            for t in (drop.get("timeline") or []):
                k = (t.get("date"), (t.get("text") or "")[:40])
                if k not in seen:
                    keep.setdefault("timeline", []).append(t)
                    seen.add(k)
            keep["tags"] = list(dict.fromkeys((keep.get("tags") or []) + (drop.get("tags") or [])))[:12]
            keep["legacyIds"] = list(dict.fromkeys((keep.get("legacyIds") or []) + [drop["id"]]
                                                    + (drop.get("legacyIds") or [])))
            done += 1
        for name, data in files.items():
            files[name] = [e for e in data if e["id"] not in merged_ids]
            open(os.path.join(SHARD_DIR, name + ".json"), "w", encoding="utf-8").write(
                json.dumps(files[name], ensure_ascii=False, indent=2))
        print(f"\n✅ 已合并 {done} 对重复事件（删除 {len(merged_ids)} 条，旧 id 进 legacyIds）")
    elif dup_pairs:
        print("\n（加 --merge 可执行高置信度合并）")

    with open(REPORT, "w", encoding="utf-8") as f:
        json.dump({
            "generatedAt": datetime.datetime.now().isoformat(timespec="seconds"),
            "stats": stats,
            "suspectedDuplicates": dup_pairs[:500],
            "highValueShortDesc": short_desc[:500],
            "highValueSingleSource": single_src[:500],
            "notes": {
                "suspectedDuplicates": f"同日期+同国家+标题相似度>={MERGE_SIM}，可高置信度自动合并",
                "highValueShortDesc": "需抓来源全文重写（依赖网络与 LLM），无法纯本地改善",
                "highValueSingleSource": "需引入第二数据源或跨源匹配，无法纯本地改善",
            },
        }, f, ensure_ascii=False, indent=1)
    print(f"\n报告：{os.path.relpath(REPORT, ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
