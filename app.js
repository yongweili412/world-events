/* ===== World Events v2 —— 世界事件档案（事件≠新闻，一事件多来源） ===== */

// ===== 基础工具 =====
function escapeHtml(s) {
  return (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ===== 统一 SVG 图标（描边风格，随字号缩放）—— 替代 emoji 功能图标（P0 规则）=====
const ICONS = {
  globe:    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
  map:      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>',
  sources:  '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>',
  search:   '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
  x:        '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  zap:      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  calendar: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="1" y1="10" x2="23" y2="10"/></svg>',
  pin:      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  edit:     '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>',
  save:     '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>',
  clipboard:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="15" y2="16"/></svg>',
  info:     '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  alert:    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
};
function icon(name) { return ICONS[name] || ''; }

function highlight(text, kw) {
  const esc = escapeHtml(text);
  if (!kw) return esc;
  const safeKw = escapeHtml(kw).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  try {
    return esc.replace(new RegExp(safeKw, 'gi'), m => `<mark style="background:#FEF08A;color:#713F12;border-radius:3px;padding:0 1px">${m}</mark>`);
  } catch (e) { return esc; }
}

// 写入/更新 <meta>：og:* 用 property，其余用 name（含 twitter:*）
function setMeta(key, val) {
  if (!val) return;
  const attr = key.startsWith('og:') ? 'property' : 'name';
  let el = document.querySelector('meta[' + attr + '="' + key + '"]');
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', val);
}

function catOf(ev) {
  const c = ev.category;
  return Array.isArray(c) ? (c[0] || '其他') : (c || '其他');
}
function regionOf(ev) {
  const loc = ev.location || {};
  return loc.region || ev.region || '全球';
}
function countryOf(ev) {
  const loc = ev.location || {};
  return loc.country || ev.country || '';
}

function getCategoryColor(cat) {
  const map = {
    '政治': '#534AB7', '灾难': '#185FA5', '军事': '#8B2E2E',
    '科技': '#0C447C', '经济': '#854F0B', '国际关系': '#3A6EA5',
    '社会': '#A32D2D', '体育': '#BA7517', '文化': '#7A4E9E',
    '环境': '#3B6D11', '其他': '#5F5E5A',
    // 兼容旧值
    '自然灾害': '#185FA5', '国际政治': '#534AB7', '灾难事故': '#185FA5',
    '军事冲突': '#8B2E2E', '经济金融': '#854F0B'
  };
  return map[cat] || '#5F5E5A';
}
function getCategoryBg(cat) {
  const map = {
    '政治': '#EEEDFE', '灾难': '#E6F1FB', '军事': '#FBE9E9',
    '科技': '#E6F1FB', '经济': '#FAEEDA', '国际关系': '#E7F0F9',
    '社会': '#FCEBEB', '体育': '#FAEEDA', '文化': '#F2EBF9',
    '环境': '#EAF3DE', '其他': '#F1EFE8',
    // 兼容旧值
    '自然灾害': '#E6F1FB', '国际政治': '#EEEDFE', '灾难事故': '#E6F1FB',
    '军事冲突': '#FBE9E9', '经济金融': '#FAEEDA'
  };
  return map[cat] || '#F1EFE8';
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });
}

// ===== 数据加载（2026-10 重构）=====
// 旧方案：所有页面都加载 data/events.js（114.6MB 原始 / 14.5MB gzip），详情页 126 秒打不开。
// 新方案：
//   data/index-lite.json  全库轻量索引（约 2-3MB gzip），列表 / 搜索 / 地图 / 存档共用
//   data/m/YYYY-MM.json   单月全量，详情页先查索引定位月份，只加载那一个月（平均几百 KB）
const INDEX_LITE_URL = './data/index-lite.json';
const MONTH_SHARD_URL = (ym) => './data/m/' + ym + '.json';

let __fullEvents = null;   // 现为轻量索引数组（沿用旧变量名，避免改动所有调用点）
let __litePromise = null;  // 并发请求去重：多个模块同时要数据时只 fetch 一次

async function getFullEvents() {
  if (__fullEvents) return __fullEvents;
  if (__litePromise) return __litePromise;
  __litePromise = (async () => {
    try {
      const resp = await fetch(INDEX_LITE_URL);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      if (Array.isArray(data) && data.length > 0) {
        __fullEvents = data;
        return data;
      }
    } catch (e) {
      console.warn('加载全库索引失败，降级使用内嵌数据:', e.message);
    }
    return window.__EMBEDDED_EVENTS__ || [];
  })();
  try {
    return await __litePromise;
  } finally {
    __litePromise = null;
  }
}

// 兼容原有调用名（country / map / admin 页面内部仍用它）
async function loadEvents() {
  return getFullEvents();
}

// 详情页专用：事件 ID 自带日期（evt_YYYYMMDD_NNN），直接解析月份只取那一个分片。
// 为什么不先拉 index-lite：索引全量有几 MB，而单月分片 gzip 后通常 <1MB——
// 详情页的访客只想看这一条，没必要把整个目录先下载完。
// 解析失败或分片里找不到（legacyIds 日期可能不同月）时，才回退到 index-lite 定位。
async function getEventById(id) {
  if (!id) return null;
  const monthFromId = (s) => {
    const m = /^evt_(\d{4})(\d{2})\d{2}_/.exec(String(s || ''));
    return m ? m[1] + '-' + m[2] : '';
  };
  // 2026-11-28 修复：原实现一进来就 await getFullEvents()——每打开一篇文章
  // 都要先下载 42.6MB（gzip 10.9MB）全库索引，详情页因此常卡在「加载中」。
  // 现改为：先用 id 自带的月份直接取月分片（数百 KB，绝大多数命中），
  // 只有月分片未命中（legacyIds 跨月等少数情况）才退到索引兜底。
  const ym0 = monthFromId(id);
  if (ym0) {
    try {
      const resp = await fetch(MONTH_SHARD_URL(ym0));
      if (resp.ok) {
        const full = findEvent(await resp.json(), id);
        if (full) return full;                    // 命中：完整字段，零索引开销
      }
    } catch (e) { /* 落到索引兜底 */ }
  }
  // 兜底：仅当月分片取不到时才加载索引（含 legacyIds 跨月查找）
  const months = [];
  try {
    const idx = await getFullEvents();
    const hit = idx.find(e => e.id === id) || idx.find(e => (e.legacyIds || []).includes(id));
    if (hit) {
      const ym = (hit.date || '').slice(0, 7);
      if (ym && !months.includes(ym)) months.push(ym);
      for (const lid of (hit.legacyIds || [])) {
        const ym2 = monthFromId(lid);
        if (ym2 && !months.includes(ym2)) months.push(ym2);
      }
    }
  } catch (e) { /* 索引不可用：继续按候选月份尝试 */ }
  for (const ym of months) {
    if (ym === ym0) continue;
    try {
      const resp = await fetch(MONTH_SHARD_URL(ym));
      if (!resp.ok) continue;
      const monthEvents = await resp.json();
      const full = findEvent(monthEvents, id);
      if (full) return full;
    } catch (e) { /* 下一个候选月份 */ }
  }
  // 分片全部未命中：回退索引字段（缺正文但至少能展示）
  try {
    const idx = await getFullEvents();
    const hit = idx.find(e => e.id === id) || idx.find(e => (e.legacyIds || []).includes(id));
    if (hit) return hit;
  } catch (e) { /* ignore */ }
  return null;
}

// 来源数量：索引里是 srcCount（数字），完整事件里是 sources 数组
function srcCountOf(ev) {
  if (typeof ev.srcCount === 'number') return ev.srcCount;
  return (ev.sources || []).length;
}

// 按 id 或旧 ID（legacyIds）查找事件，兼容历史分享链接
function findEvent(events, id) {
  return events.find(e => e.id === id)
      || events.find(e => (e.legacyIds || []).includes(id));
}

// 地区固定排序（具体在前，大洲在后）
const REGION_ORDER = ['中国', '美国', '俄罗斯', '乌克兰', '欧盟', '印度', '东南亚', '中东', '苏丹',
                      '亚洲', '欧洲', '非洲', '北美洲', '南美洲', '大洋洲', '全球'];
function sortRegions(regions) {
  return regions.sort((a, b) => {
    const ia = REGION_ORDER.indexOf(a), ib = REGION_ORDER.indexOf(b);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });
}

// ===== 事件卡片（搜索结果/列表通用） =====
function renderEventCard(ev, kw) {
  const cat = catOf(ev);
  const nSrc = srcCountOf(ev);
  const region = regionOf(ev);
  let extra = '';
  if (ev.status === 'ongoing') extra += ' <span style="color:#B45309;font-size:12px">● 持续发展</span>';
  if (ev.summaryFull === true) extra += ' <span class="full-pill">全文速览</span>';
  if (nSrc > 1) extra += ` <span style="color:var(--text-secondary);font-size:12px">${ICONS.sources} ${nSrc} 个来源</span>`;
  // 2026-12-10：封面图覆盖仅 3%（抓取成功率 25%），96% 卡片是纯文字块。
  // 无图时改用分类色块占位（112×56，比真图矮，避免页面被撑长），视觉统一且不依赖外部抓取。
  const hasImg = ev.image && /^https?:\/\//.test(ev.image);
  const thumb = hasImg
    ? `<img src="${escapeHtml(ev.image)}" alt="" loading="lazy" referrerpolicy="no-referrer"
           style="width:112px;height:78px;object-fit:cover;border-radius:8px;border:1px solid var(--border);background:#F1F5F9;flex-shrink:0"
           onerror="this.style.display='none'">`
    : `<div class="card-thumb-ph" aria-hidden="true"
           style="width:112px;height:56px;border-radius:8px;flex-shrink:0;display:flex;
                  align-items:center;justify-content:center;text-align:center;padding:0 6px;
                  background:color-mix(in srgb, ${getCategoryColor(cat)} 16%, transparent);color:${getCategoryColor(cat)};
                  border:1px solid var(--border);font-size:13px;font-weight:600;line-height:1.3">
         ${escapeHtml(cat)}
       </div>`;
  const main = `
      <div style="min-width:0;flex:1">
        <div class="timeline-date">
          <span class="timeline-category" style="background:color-mix(in srgb, ${getCategoryColor(cat)} 16%, transparent);color:${getCategoryColor(cat)}">${escapeHtml(cat)}</span>
          ${formatDate(ev.date)} · ${escapeHtml(region)}${extra}
        </div>
        <div class="timeline-title">${highlight(ev.title, kw)}</div>
        <div class="timeline-summary">${highlight(ev.summary, kw)}</div>
        <div class="timeline-meta">
          ${(ev.tags || []).map(t => `<span class="timeline-tag">#${escapeHtml(t)}</span>`).join('')}
        </div>
      </div>`;
  return `
    <a class="timeline-item" href="./event.html?id=${escapeHtml(ev.id)}" style="display:flex;gap:12px;align-items:flex-start">
      <div class="timeline-dot" style="background:${getCategoryColor(cat)};box-shadow:0 0 0 2px ${getCategoryColor(cat)}"></div>
      ${thumb}
      ${main}
    </a>`;
}

const SEARCH_RENDER_LIMIT = 200;
const DAY_RENDER_LIMIT = 80;      // 日期视图每页条数（2026-12-10）
let __dayState = null;            // { events, shown }

function renderDayFooter() {
  const st = __dayState;
  const footer = document.getElementById('day-more');
  if (!st || !footer) return;
  if (st.shown < st.events.length) {
    const remain = st.events.length - st.shown;
    footer.innerHTML = '<div class="load-more-tip"><button class="btn btn-secondary" '
      + 'onclick="loadMoreDay()" aria-label="加载更多事件">加载更多（还有 ' + remain + ' 条）</button></div>';
  } else {
    footer.innerHTML = '';
  }
}

window.loadMoreDay = function () {
  const st = __dayState;
  if (!st) return;
  const next = Math.min(st.shown + DAY_RENDER_LIMIT, st.events.length);
  const box = document.getElementById('day-more');
  const html = st.events.slice(st.shown, next).map(ev => renderEventCard(ev, '')).join('');
  if (box) box.insertAdjacentHTML('beforebegin', html);
  st.shown = next;
  renderDayFooter();
};
let __searchState = { results: [], kw: '', shown: 0 };

// ===== 首页：日期中心视图（"今天世界发生了什么"） =====
// 2026-11-20 修复「只能往前跳 3 天」：
// 首页首屏只内嵌最近 INDEX_EMBED_COUNT 条（约 3 天），原实现把 min/max 与前后按钮
// 直接绑在这批内嵌数据上，导致更早的日期既选不到也点不到。
// 现在：① 用 data/dates.json（全库有事件的日期，约 80KB）驱动前后跳转与可选范围；
//       ② 选中非内嵌日期时按需加载 data/m/YYYY-MM.json，只取当月；
//       ③ 首屏仍用内嵌数据，索引在后台预热，不增加首屏阻塞。

let __dateIndex = null;        // 全库日期升序数组
let __dateIndexPromise = null;
let __monthCache = {};         // { 'YYYY-MM': [events] }
let __dateRenderSeq = 0;       // 竞态保护：快速切换日期时只渲染最后一次

async function getDateIndex() {
  if (__dateIndex) return __dateIndex;
  if (__dateIndexPromise) return __dateIndexPromise;
  __dateIndexPromise = (async () => {
    try {
      const r = await fetch('./data/dates.json');
      if (r.ok) {
        const d = await r.json();
        if (Array.isArray(d) && d.length) __dateIndex = d;
      }
    } catch (e) {
      console.warn('日期索引加载失败，回退到内嵌日期范围:', e.message);
    }
    return __dateIndex || [];
  })();
  try {
    return await __dateIndexPromise;
  } finally {
    __dateIndexPromise = null;
  }
}

async function loadMonthEvents(ym) {
  if (__monthCache[ym]) return __monthCache[ym];
  try {
    const r = await fetch(MONTH_SHARD_URL(ym));
    if (!r.ok) return [];
    const d = await r.json();
    __monthCache[ym] = Array.isArray(d) ? d : [];
  } catch (e) {
    __monthCache[ym] = [];
  }
  return __monthCache[ym];
}

function isValidYmd(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return !Number.isNaN(Date.parse(s + 'T00:00:00'));
}

async function initDateView() {
  const list = document.getElementById('timeline-list');
  if (!list) return;
  // 首屏优先用内嵌数据（零额外请求）；内嵌不足时才去取全库索引
  const embedded = window.__EMBEDDED_EVENTS__ || [];
  const events = embedded.length ? embedded : await getFullEvents();
  if (!events.length) {
    list.innerHTML = '<div class="empty-state"><p>暂无事件数据</p></div>';
    return;
  }
  const allDates = [...new Set(events.map(e => e.date))].sort();

  // 当前日期：URL ?date= > 全库最新日期。URL 指定但不在内嵌数据里也保留，
  // 由 renderDay 去加载对应月份分片（此前会被强制改到最近日期，等于跳不过去）。
  const params = new URLSearchParams(location.search);
  let current = params.get('date') || '';
  if (!isValidYmd(current)) current = window.__LATEST_DATE__ || allDates[allDates.length - 1];

  const earliest = window.__EARLIEST_DATE__ || allDates[0];
  const latest = window.__LATEST_DATE__ || allDates[allDates.length - 1];

  async function renderDay(date) {
    const seq = ++__dateRenderSeq;
    current = date;

    // 先在内嵌数据里找；找不到再按需加载该月分片（不下载全库索引）
    let dayEvents = events.filter(e => e.date === date);
    if (!dayEvents.length && isValidYmd(date)) {
      const month = await loadMonthEvents(date.slice(0, 7));
      if (seq !== __dateRenderSeq) return;   // 已被更新的跳转取代
      dayEvents = month.filter(e => e.date === date);
    }
    dayEvents.sort((a, b) => (a.id > b.id ? 1 : -1));

    // 前后跳转：优先用全库日期索引；索引未就绪时退回内嵌日期，保证首屏可用
    const dateList = (__dateIndex && __dateIndex.length) ? __dateIndex : allDates;
    let prev = null, next = null;
    const i = dateList.indexOf(date);
    if (i > 0) prev = dateList[i - 1];
    if (i >= 0 && i < dateList.length - 1) next = dateList[i + 1];
    if (i === -1) {   // 当前日期本身没有事件：取最近的前后有效日期
      prev = dateList.filter(d => d < date).pop() || null;
      next = dateList.find(d => d > date) || null;
    }
    const lo = (__dateIndex && __dateIndex.length) ? __dateIndex[0] : earliest;
    const hi = (__dateIndex && __dateIndex.length) ? __dateIndex[__dateIndex.length - 1] : latest;

    const nav = document.getElementById('date-nav');
    if (nav) {
      nav.innerHTML = `
        <button class="date-btn" aria-label="前一天" ${prev ? `onclick="gotoDate('${prev}')"` : 'disabled'}>← ${prev || '—'}</button>
        <input type="date" id="date-picker" value="${date}" min="${lo}" max="${hi}" style="padding:6px 10px;border:1px solid var(--border);border-radius:8px;font-size:14px">
        <button class="date-btn" aria-label="后一天" ${next ? `onclick="gotoDate('${next}')"` : 'disabled'}>${next || '—'} →</button>
        <button class="date-btn" onclick="gotoDate('${hi}')" aria-label="跳到最新日期">最新</button>`;
      const picker = document.getElementById('date-picker');
      if (picker) picker.addEventListener('change', e => { if (e.target.value) gotoDate(e.target.value); });
    }
    const head = document.getElementById('day-title');
    if (head) head.textContent = formatDate(date) + ' · 世界大事';
    const cnt = document.getElementById('day-count');
    if (cnt) cnt.textContent = `当日 ${dayEvents.length} 个事件`;
    if (!dayEvents.length) {
      list.innerHTML = '<div class="empty-state"><p>该日期暂无事件记录</p></div>';
      __dayState = null;
    } else {
      // 2026-12-10：单日事件峰值 375 条，原先一次性渲染全部 DOM 会卡顿。
      // 改为分页渲染（每页 80 条），与搜索结果一致。
      __dayState = { events: dayEvents, shown: 0 };
      const first = Math.min(DAY_RENDER_LIMIT, dayEvents.length);
      list.innerHTML = dayEvents.slice(0, first).map(ev => renderEventCard(ev, '')).join('')
        + '<div id="day-more"></div>';
      __dayState.shown = first;
      renderDayFooter();
    }
    const u = new URL(location.href);
    u.searchParams.set('date', date);
    history.replaceState(null, '', u);
  }
  window.gotoDate = function (d) {
    if (!isValidYmd(d)) return;                       // 非法日期直接忽略
    // 边界优先用全库日期索引：只靠 __EARLIEST_DATE__ 会在索引未就绪时把历史日期夹回去
    const lo = (__dateIndex && __dateIndex.length) ? __dateIndex[0]
             : (window.__EARLIEST_DATE__ || earliest);
    const hi = (__dateIndex && __dateIndex.length) ? __dateIndex[__dateIndex.length - 1]
             : (window.__LATEST_DATE__ || latest);
    if (d < lo) d = lo;                               // 超范围夹到边界，避免空白页
    if (d > hi) d = hi;
    const si = document.getElementById('search-input');
    if (si) si.value = '';
    const df = document.getElementById('date-from'); if (df) df.value = '';
    const dt = document.getElementById('date-to'); if (dt) dt.value = '';
    renderDay(d);
    window.scrollTo(0, 0);
  };
  // URL 直跳一个不在内嵌范围内的历史日期时，先等索引就绪再渲染，
  // 否则首次渲染的 min/max 还是内嵌范围，日期框会显示异常。
  if (isValidYmd(current) && !allDates.includes(current)) {
    await getDateIndex();
  }
  await renderDay(current);

  // 后台预热全库日期索引（约 80KB）：加载完成后刷新一次导航，
  // 让「前一天/后一天」能跨出内嵌的最近几天；索引失败不影响首屏。
  getDateIndex().then(ds => {
    if (ds.length) renderDay(current);
  });
}

// ===== 首页：搜索（关键词 + 日期范围，命中高亮，一键清空） =====
function initFilters() {
  const searchInput = document.getElementById('search-input');
  const catSelect = document.getElementById('cat-filter');
  const regionSelect = document.getElementById('region-filter');
  const dateFrom = document.getElementById('date-from');
  const dateTo = document.getElementById('date-to');
  if (!searchInput) return;

  const fillSelects = (cats, regions) => {
    if (catSelect) cats.forEach(c => { catSelect.innerHTML += `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`; });
    if (regionSelect) regions.forEach(r => { regionSelect.innerHTML += `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`; });
  };

  // 下拉框选项：优先用 build.py 预置的 __CATS__/__REGIONS__（P1-C）。
  // 在此之前为了填两个下拉框就要下载 20MB 全库索引，首页白白吃掉移动端流量；
  // 索引推迟到用户真正搜索时再加载。旧缓存页面没有预置变量时才回退到拉索引。
  const presetCats = window.__CATS__ || [];
  const presetRegions = window.__REGIONS__ || [];
  if (presetCats.length && presetRegions.length) {
    fillSelects(presetCats, presetRegions);
  } else {
    getFullEvents().then(events => {
      fillSelects([...new Set(events.map(catOf))].sort(),
                  sortRegions([...new Set(events.map(regionOf))]));
    });
  }

  // 预热时机（2026-11-28 调整）：原来 focus 就预加载，用户只是点一下搜索框
  // 就会下载 42.6MB（gzip 10.9MB）全库索引。改为「真正开始输入」后才拉取；
  // 筛选下拉与日期仍保留 change 预热（那是明确的筛选意图）。
  let warmed = false;
  const warmIndex = () => {
    if (warmed) return;
    warmed = true;
    getFullEvents();
  };
  searchInput.addEventListener('input', warmIndex);
  [catSelect, regionSelect, dateFrom, dateTo].forEach(el => {
    if (el) el.addEventListener('change', warmIndex, { once: true });
  });

  let debounceTimer = null;
  let lastRenderedDay = true; // 当前是否处于日期视图
  const doFilter = async () => {
    const keyword = searchInput.value.trim().toLowerCase();
    const catVal = catSelect ? catSelect.value : '';
    const regionVal = regionSelect ? regionSelect.value : '';
    const dFrom = dateFrom ? dateFrom.value : '';
    const dTo = dateTo ? dateTo.value : '';
    // 首次搜索要下载全库索引（gzip 约 10.9MB），给出明确进度反馈，
    // 否则用户会以为「点了没反应」。
    if (!__fullEvents) {
      const listEl = document.getElementById('timeline-list');
      if (listEl) {
        listEl.innerHTML = '<div class="load-more-tip">'
          + (ICONS.search || '') +
          ' 正在加载全库索引（首次约 10MB，之后走浏览器缓存）…</div>';
      }
    }
    const events = await getFullEvents();

    // 什么条件都没填 → 恢复日期视图
    if (!keyword && !catVal && !regionVal && !dFrom && !dTo) {
      if (window.gotoDate && !lastRenderedDay) window.gotoDate(window.__LATEST_DATE__ || '');
      lastRenderedDay = true;
      return;
    }

    const filtered = events.filter(ev => {
      if (catVal && catOf(ev) !== catVal) return false;
      if (regionVal && regionOf(ev) !== regionVal) return false;
      if (dFrom && ev.date < dFrom) return false;
      if (dTo && ev.date > dTo) return false;
      if (keyword) {
        const hay = [ev.title, ev.summary, ev.description, ev.aiSummary,
                     (ev.location || {}).country, regionOf(ev),
                     ...(ev.tags || []),
                     ...(ev.sources || []).map(s => s.name + ' ' + (s.title || ''))].join(' ').toLowerCase();
        return hay.includes(keyword);
      }
      return true;
    });
    lastRenderedDay = false;

    filtered.sort((a, b) => b.date.localeCompare(a.date));
    const list = document.getElementById('timeline-list');
    if (!list) return;
    if (filtered.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <p>没有找到与“${escapeHtml(searchInput.value.trim())}”相关的事件</p>
          <p style="margin-top:6px;font-size:13px;color:var(--text-secondary)">试试更换关键词，或调整分类/地区/日期范围</p>
          <button onclick="clearSearch()" class="btn btn-primary" style="margin-top:14px">${ICONS.x} 一键清空搜索，回到今日事件</button>
        </div>`;
      return;
    }
    const kw = searchInput.value.trim();
    __searchState = { results: filtered, kw: kw, shown: 0 };
    const first = Math.min(SEARCH_RENDER_LIMIT, filtered.length);
    list.innerHTML = `
      <div class="load-more-tip">${ICONS.search} 共命中 ${filtered.length} 个事件（按日期排序）</div>
      <div id="search-results">` +
      filtered.slice(0, first).map(ev => renderEventCard(ev, kw)).join('') +
      `</div><div id="search-more"></div>`;
    __searchState.shown = first;
    renderSearchFooter();
  };

  function renderSearchFooter() {
    const st = __searchState;
    const footer = document.getElementById('search-more');
    if (!footer) return;
    if (st.shown < st.results.length) {
      const remain = st.results.length - st.shown;
      footer.innerHTML = `<div class="load-more-tip"><button class="btn btn-secondary" onclick="loadMoreSearch()">${ICONS.search} 加载更多（还有 ${remain} 条）</button></div>`;
    } else {
      footer.innerHTML = `<div class="load-more-tip">已显示全部 ${st.results.length} 条</div>`;
    }
  }

  window.loadMoreSearch = function () {
    const st = __searchState;
    const box = document.getElementById('search-results');
    if (!box) return;
    const next = Math.min(st.shown + SEARCH_RENDER_LIMIT, st.results.length);
    box.insertAdjacentHTML('beforeend', st.results.slice(st.shown, next).map(ev => renderEventCard(ev, st.kw)).join(''));
    st.shown = next;
    renderSearchFooter();
  };

  window.clearSearch = function () {
    searchInput.value = '';
    if (catSelect) catSelect.value = '';
    if (regionSelect) regionSelect.value = '';
    if (dateFrom) dateFrom.value = '';
    if (dateTo) dateTo.value = '';
    if (window.gotoDate) window.gotoDate(window.__LATEST_DATE__ || '');
    else location.href = './index.html';
  };

  searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(doFilter, 250);
  });
  [catSelect, regionSelect, dateFrom, dateTo].forEach(el => {
    if (el) el.addEventListener('change', doFilter);
  });
}

// ===== 事件详情页：历史档案式 =====
async function renderEventDetail() {
  const container = document.getElementById('event-detail');
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  if (!id) {
    container.innerHTML = '<div class="empty-state"><p>未找到事件ID</p><p><a href="./index.html">返回首页</a></p></div>';
    return;
  }
  // 按需加载：先从索引定位月份，再只取那一个月的事件（不再下载全库）
  const ev = await getEventById(id);
  if (!ev) {
    container.innerHTML = '<div class="empty-state"><p>未找到该事件</p><p><a href="./index.html">返回首页</a></p></div>';
    return;
  }

  const cat = catOf(ev);
  const loc = ev.location || {};
  const region = loc.region || ev.region || '全球';
  const country = loc.country || ev.country || '';
  const nSrc = srcCountOf(ev);

  const statusBadge = ev.status === 'ongoing'
    ? '<span style="background:#FEF3C7;color:#B45309;font-size:12px;font-weight:600;border-radius:4px;padding:2px 8px">● 持续发展中</span>'
    : '<span style="background:#F1F5F9;color:#475569;font-size:12px;font-weight:600;border-radius:4px;padding:2px 8px">已记录</span>';

  // AI 速览（含来源标注）
  // 速览去重（评估报告 5.2）：约 94% 的 summary 只是正文（description）开头几十字的复制，
  // 与正文完全重复。仅当速览提供了正文之外的信息时才显示：
  //   · summaryFull=true（真全文总结，4.6%），或
  //   · description 为空 / 不以 summary 开头（两者内容确实不同）
  let aiBox = '';
  const summaryText = (ev.summary || '').trim();
  const descText = (ev.description || '').trim();
  const isRestate = summaryText && descText
    && (descText.startsWith(summaryText.slice(0, 40)) || summaryText.startsWith(descText.slice(0, 40)));
  const showAiBox = ev.aiSummary && ev.aiSummary.trim()
    && (ev.summaryFull || !descText || !isRestate);
  if (showAiBox) {
    const aiNote = ev.summaryFull ? '基于全文总结提炼' : '基于正文开头提炼';
    const aiBadge = ev.summaryFull ? '<span style="background:#2563EB;color:#fff;font-size:11px;font-weight:600;border-radius:4px;padding:1px 6px;margin-left:6px;vertical-align:1px">全文版</span>' : '';
    aiBox = `
      <div style="background:linear-gradient(135deg,#EAF3FB,#F0FDF6);border:1px solid #BFDBFE;border-left:4px solid #2563EB;border-radius:10px;padding:16px 18px;margin-bottom:18px">
        <div style="font-size:13px;font-weight:700;color:#1D4ED8;margin-bottom:8px">${ICONS.zap} 一分钟速览（AI 提炼）${aiBadge}</div>
        <div style="font-size:15px;line-height:1.9;color:#1F2937">${escapeHtml(ev.aiSummary)}</div>
        <div style="font-size:12px;color:#6B7280;margin-top:8px">${aiNote} · 原始报道见下方"新闻来源"</div>
      </div>`;
  }

  // 事件时间线
  let timelineHtml = '';
  const tl = ev.timeline || [];
  if (tl.length) {
    const nodes = tl.map((t, i) => `
      <div style="display:flex;gap:12px">
        <div style="display:flex;flex-direction:column;align-items:center">
          <div style="width:10px;height:10px;border-radius:50%;background:${getCategoryColor(cat)};flex-shrink:0;margin-top:6px"></div>
          ${i < tl.length - 1 ? '<div style="width:2px;flex:1;background:var(--border);min-height:24px"></div>' : ''}
        </div>
        <div style="padding-bottom:16px">
          <div style="font-size:12px;color:var(--text-secondary);font-weight:600;margin-bottom:2px">${escapeHtml(t.date)}</div>
          <div style="font-size:14px;line-height:1.7">${escapeHtml(t.text || '')}</div>
        </div>
      </div>`).join('');
    timelineHtml = `
      <h2 style="font-size:18px;font-weight:700;margin:24px 0 12px;border-left:4px solid ${getCategoryColor(cat)};padding-left:10px">事件时间线</h2>
      <div>${nodes}</div>`;
  }

  // 新闻来源（原始链接 = 版权合规的证据入口）
  let sourcesHtml = '';
  const srcs = ev.sources || [];
  if (srcs.length) {
    const items = srcs.map(s => `
      <li style="margin-bottom:10px">
        <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener" style="color:var(--primary);text-decoration:none;font-weight:600">
          ${escapeHtml(s.title || s.url || s.name)} ↗
        </a>
        ${s.archiveUrl ? `<a href="${escapeHtml(s.archiveUrl)}" target="_blank" rel="noopener" style="color:var(--text-secondary);text-decoration:none;font-size:12px;margin-left:8px" title="原链接失效时可用此快照查看">快照备份</a>` : ''}
        <div style="font-size:12px;color:var(--text-secondary);margin-top:2px">${escapeHtml(s.name || '未知来源')} · ${escapeHtml(s.date || '')}${s.snippet ? ' · ' + escapeHtml(s.snippet) : ''}</div>
      </li>`).join('');
    sourcesHtml = `
      <h2 style="font-size:18px;font-weight:700;margin:24px 0 12px;border-left:4px solid ${getCategoryColor(cat)};padding-left:10px">新闻来源（${srcs.length}）</h2>
      <ul style="padding-left:20px;margin:0;list-style:disc">${items}</ul>
      <p style="font-size:12px;color:var(--text-secondary);margin-top:10px">本页仅收录自行整理的事件摘要与来源链接，完整报道请点击原文阅读，版权属原媒体。</p>`;
  }

  // 相关事件：按「标签相似 0.5 + 同分类 0.3 + 时间接近 0.15 + 同地区 0.05」加权
  // 旧逻辑只按地区取最新，在 70 个地区的大库里必然推出毫不相干的内容（如德国法庭新闻下推足球）
  //
  // 性能（2026-11-10）：这段原先在首屏同步执行，会强制下载整份 index-lite
  // （12 万条，gzip 10.8MB）——手机打开任何一篇文章都要等 10MB 流量。
  // 改为懒加载：滚到接近页底时才取索引并计算，首屏只依赖当月分片。
  const loadRelatedEvents = async () => {
    // 2026-11-28：改为读预计算的 relatedEvents 字段（同日期+同分类/同国家，最多 3 条）。
    // 原实现滚到页底会 await getFullEvents()——每篇文章都要下载 42.6MB 全库索引，
    // 移动端等于滚一下就吃掉 10.9MB 流量。现在只按 id 拉 1-3 个月分片（有月缓存）。
    const ids = (ev.relatedEvents || []).filter(id => id && id !== ev.id).slice(0, 3);
    if (!ids.length) return '';
    const related = [];
    for (const rid of ids) {
      try {
        const r = await getEventById(rid);
        if (r && r.id !== ev.id) related.push(r);
      } catch (e) { /* 单条取不到就跳过，不影响其它 */ }
    }
    if (!related.length) return '';
    return `
      <h2 style="font-size:18px;font-weight:700;margin:24px 0 12px;border-left:4px solid ${getCategoryColor(cat)};padding-left:10px">同日相关事件</h2>
      ${related.map(r => `
        <a href="./event.html?id=${encodeURIComponent(r.id)}" class="timeline-item" style="margin-bottom:10px">
          <div class="timeline-dot" style="background:${getCategoryColor(catOf(r))};box-shadow:0 0 0 2px ${getCategoryColor(catOf(r))}"></div>
          <div class="timeline-date">${escapeHtml(r.date || '')} · ${escapeHtml(regionOf(r))}</div>
          <div class="timeline-title" style="font-size:16px">${escapeHtml(r.title || '')}</div>
          ${r.summary ? `<div class="timeline-summary">${escapeHtml(String(r.summary).slice(0, 100))}</div>` : ''}
        </a>`).join('')}`;
  };

  // 事件主图（来源原文配图，外链展示，版权归原媒体）
  let imgBox = '';
  if (ev.image && /^https?:\/\//.test(ev.image)) {
    const srcName = (ev.sources && ev.sources[0] && ev.sources[0].name) || '';
    imgBox = `
      <figure style="margin:0 0 18px">
        <img src="${escapeHtml(ev.image)}" alt="${escapeHtml(ev.title)}" loading="lazy" referrerpolicy="no-referrer"
             style="width:100%;max-height:430px;object-fit:cover;border-radius:10px;border:1px solid var(--border);background:#F1F5F9"
             onerror="this.closest('figure').style.display='none'">
        <figcaption style="font-size:12px;color:var(--text-secondary);margin-top:6px">图片来自：${escapeHtml(srcName || '原文报道')}（版权归原媒体所有）</figcaption>
      </figure>`;
  }

  container.innerHTML = `
    <div class="event-meta" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:14px">
      <span class="timeline-category" style="background:color-mix(in srgb, ${getCategoryColor(cat)} 16%, transparent);color:${getCategoryColor(cat)}">${escapeHtml(cat)}</span>
      ${statusBadge}
      <span class="event-meta-item">${ICONS.calendar} ${formatDate(ev.date)}</span>
      ${(country || region) ? `<span class="event-meta-item">${ICONS.pin} ${escapeHtml(country ? (country + '（' + region + '）') : region)}</span>` : ''}
      ${nSrc > 1 ? `<span class="event-meta-item">${ICONS.sources} ${nSrc} 个来源</span>` : ''}
    </div>
    <h1 style="font-size:24px;font-weight:700;margin-bottom:12px;line-height:1.5">${escapeHtml(ev.title)}</h1>
    ${imgBox}
    ${aiBox}
    <div class="event-content" style="margin-bottom:8px">
      <p style="font-size:15px;line-height:1.9">${escapeHtml(ev.summary || '')}</p>
      ${ev.description && ev.description !== ev.summary ? `<p style="font-size:14px;line-height:1.9;color:var(--text-secondary)">${escapeHtml(ev.description)}</p>` : ''}
    </div>
    ${timelineHtml}
    ${sourcesHtml}
    <div id="related-slot"></div>
    <div style="margin-top:20px">
      ${(ev.tags || []).map(t => `<span class="timeline-tag" style="margin-bottom:4px;display:inline-block">#${escapeHtml(t)}</span>`).join('')}
    </div>
    <div style="margin-top:24px;padding-top:20px;border-top:1px solid var(--border)">
      <a href="./index.html" style="color:var(--primary);text-decoration:none">← 返回今日世界</a>
    </div>
  `;

  // 懒加载相关事件：接近视口（提前 300px）时才取索引，避免详情页首屏拖 10MB。
  // IntersectionObserver 不可用时退回"立即加载"，功能不丢。
  const relatedSlot = document.getElementById('related-slot');
  if (relatedSlot) {
    const fillRelated = async () => {
      try { relatedSlot.innerHTML = await loadRelatedEvents(); }
      catch (e) { relatedSlot.innerHTML = ''; }
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        if (!entries.some(en => en.isIntersecting)) return;
        io.disconnect();
        fillRelated();
      }, { rootMargin: '300px' });
      io.observe(relatedSlot);
    } else {
      fillRelated();
    }
  }

  // 每条详情页自己的标题与社交名片（此前所有详情页共用「事件详情 - 全球大事记」，
  // 搜索引擎无法区分，分享到微信/Telegram 也是一张白卡片）
  const pageTitle = (ev.date ? ev.date + ' ' : '') + ev.title;
  document.title = pageTitle + ' - 全球大事记';
  setMeta('description', (ev.summary || ev.title || '').slice(0, 120));
  setMeta('og:title', pageTitle);
  setMeta('og:description', (ev.summary || ev.title || '').slice(0, 150));
  setMeta('og:type', 'article');
  setMeta('og:url', location.href);
  setMeta('og:site_name', '全球大事记');
  if (ev.image && /^https?:\/\//.test(ev.image)) setMeta('og:image', ev.image);
  // 必须用 PNG：Facebook / X / 微信 都不渲染 SVG 的 og:image，之前分享出来是白卡
  else setMeta('og:image', 'https://yongweili412.github.io/world-events/assets/og-default.png');
  setMeta('twitter:card', 'summary_large_image');
  setMeta('og:locale', 'zh_CN');
}

// 支持 ?q=关键词 直接打开搜索结果（也对应首页 JSON-LD 里的 SearchAction）：
// 把关键词写进输入框并触发一次 input 事件，复用现有的防抖搜索逻辑。
function applyQueryParam() {
  const q = (new URLSearchParams(location.search).get('q') || '').trim();
  if (!q) return;
  const input = document.getElementById('search-input');
  if (!input) return;
  input.value = q;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

// ===== 地区档案页 =====
async function renderCountry() {
  const container = document.getElementById('country-detail');
  if (!container) return;
  const events = await getFullEvents();
  const regions = sortRegions([...new Set(events.map(regionOf))]);

  const params = new URLSearchParams(window.location.search);
  let region = params.get('region') || '';
  if (!regions.includes(region)) region = regions[0] || '';

  const sel = document.getElementById('region-select');
  if (sel) {
    sel.innerHTML = regions.map(r => `<option value="${escapeHtml(r)}"${r === region ? ' selected' : ''}>${escapeHtml(r)}</option>`).join('');
    sel.addEventListener('change', e => {
      const u = new URL(location.href); u.searchParams.set('region', e.target.value);
      location.href = u.toString();
    });
  }

  const list = events.filter(e => regionOf(e) === region).sort((a, b) => b.date.localeCompare(a.date));
  const cnt = document.getElementById('region-count');
  if (cnt) cnt.textContent = `共 ${list.length} 个事件 · 覆盖 ${new Set(list.map(e => e.date)).size} 天`;

  const byMonth = {};
  list.forEach(e => { (byMonth[e.date.slice(0, 7)] = byMonth[e.date.slice(0, 7)] || []).push(e); });
  container.innerHTML = Object.keys(byMonth).sort().reverse().map(ym => `
    <h2 style="font-size:17px;font-weight:700;margin:24px 0 8px;color:var(--primary)">${ym.replace('-', '年')}月</h2>
    ${byMonth[ym].map(ev => renderEventCard(ev, '')).join('')}`).join('');
}

// ===== 管理后台 =====
async function renderAdminList() {
  const list = document.getElementById('admin-list');
  if (!list) return;
  const events = await loadEvents();
  events.sort((a, b) => b.date.localeCompare(a.date));
  list.innerHTML = events.map(ev => `
    <div style="display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--border);flex-wrap:wrap">
      <span style="color:var(--text-secondary);font-size:13px;min-width:90px">${escapeHtml(ev.date)}</span>
      <span style="flex:1;font-size:14px">${escapeHtml(ev.title)}</span>
      <span class="timeline-category" style="background:color-mix(in srgb, ${getCategoryColor(catOf(ev))} 16%, transparent);color:${getCategoryColor(catOf(ev))}">${escapeHtml(catOf(ev))}</span>
      <button onclick="deleteEvent('${escapeHtml(ev.id)}')" class="btn btn-danger" style="font-size:12px;padding:4px 10px">删除</button>
    </div>`).join('');
}

const CC_MAP = {'中国':'CN','美国':'US','俄罗斯':'RU','乌克兰':'UA','欧盟':'EU','印度':'IN','日本':'JP','韩国':'KR','英国':'GB','法国':'FR','德国':'DE','印尼':'ID','印度尼西亚':'ID','泰国':'TH','越南':'VN','菲律宾':'PH','巴基斯坦':'PK','伊朗':'IR','以色列':'IL','巴勒斯坦':'PS','沙特阿拉伯':'SA','土耳其':'TR','埃及':'EG','南非':'ZA','尼日利亚':'NG','苏丹':'SD','巴西':'BR','加拿大':'CA','澳大利亚':'AU','孟加拉国':'BD','尼泊尔':'NP','阿富汗':'AF','伊拉克':'IQ','墨西哥':'MX','阿根廷':'AR','西班牙':'ES','意大利':'IT','瑞典':'SE','瑞士':'CH','荷兰':'NL','波兰':'PL','匈牙利':'HU','捷克':'CZ','塞尔维亚':'RS','克罗地亚':'HR','拉脱维亚':'LV','爱沙尼亚':'EE','海地':'HT','委内瑞拉':'VE','智利':'CL','哥伦比亚':'CO','秘鲁':'PE','古巴':'CU','哈萨克斯坦':'KZ','乌兹别克斯坦':'UZ','吉尔吉斯斯坦':'KG','新加坡':'SG','马来西亚':'MY','蒙古':'MN','新西兰':'NZ','爱尔兰':'IE','奥地利':'AT','比利时':'BE','希腊':'GR','丹麦':'DK','挪威':'NO','芬兰':'FI','葡萄牙':'PT'};

async function saveEvent(formData) {
  const events = await loadEvents();
  const date = formData.get('date') || new Date().toISOString().slice(0, 10);
  const n = events.filter(e => e.date === date).length + 1;
  const country = formData.get('country') || '未知';
  const region = formData.get('region') || '其他';
  const cat = formData.get('category') || '其他';
  const title = formData.get('title') || '无标题';
  const summary = formData.get('summary') || '';

  const newEv = {
    id: `evt_${date.replace(/-/g, '')}_${String(n).padStart(3, '0')}`,
    legacyIds: [],
    title,
    summary,
    description: summary,
    date,
    time: '',
    location: { country, countryCode: CC_MAP[country] || '', region, city: '' },
    category: [cat],
    tags: (formData.get('tags') || '').split(/[,，]/).map(t => t.trim()).filter(Boolean),
    status: 'closed',
    sources: (formData.get('sourceUrl') || formData.get('source')) ? [{
      name: formData.get('source') || '', url: formData.get('sourceUrl') || '',
      date, title, snippet: summary.slice(0, 120)
    }] : [],
    timeline: [{ date, text: summary.slice(0, 90) }],
    relatedEvents: [],
  };
  events.push(newEv);
  await saveEventsFile(events);
  showToast('事件已保存！');
  setTimeout(() => location.reload(), 800);
}

async function deleteEvent(id) {
  if (!confirm('确定要删除这个事件吗？')) return;
  const events = await loadEvents();
  await saveEventsFile(events.filter(e => e.id !== id));
  showToast('已删除');
  setTimeout(() => location.reload(), 800);
}

async function saveEventsFile(events) {
  const json = JSON.stringify(events, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'events.json'; a.click();
  URL.revokeObjectURL(url);
  showToast('events.json 已下载，请放入 data/ 文件夹覆盖原文件');
}

function showToast(msg) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

function showError(msg) {
  const list = document.getElementById('timeline-list');
  if (list) list.innerHTML = `<div class="empty-state"><p>${ICONS.alert} ${msg}</p><p style="margin-top:8px;font-size:13px">请尝试强制刷新（Ctrl+F5）</p></div>`;
}

// ===== 世界地图页 =====
// 中文国名 → world.json(echarts) 英文名（覆盖 guess_country 词表及常见国家）
const WORLD_NAME_MAP = {
  '中国': 'China', '美国': 'United States', '俄罗斯': 'Russia', '乌克兰': 'Ukraine',
  '日本': 'Japan', '韩国': 'Korea', '朝鲜': 'Dem. Rep. Korea', '印度': 'India',
  '巴基斯坦': 'Pakistan', '阿富汗': 'Afghanistan', '英国': 'United Kingdom', '法国': 'France',
  '德国': 'Germany', '意大利': 'Italy', '西班牙': 'Spain', '波兰': 'Poland',
  '荷兰': 'Netherlands', '瑞典': 'Sweden', '瑞士': 'Switzerland', '土耳其': 'Turkey',
  '以色列': 'Israel', '伊朗': 'Iran', '沙特阿拉伯': 'Saudi Arabia', '阿联酋': 'United Arab Emirates',
  '伊拉克': 'Iraq', '叙利亚': 'Syria', '黎巴嫩': 'Lebanon', '也门': 'Yemen',
  '卡塔尔': 'Qatar', '埃及': 'Egypt', '苏丹': 'Sudan', '埃塞俄比亚': 'Ethiopia',
  '尼日利亚': 'Nigeria', '肯尼亚': 'Kenya', '南非': 'South Africa', '刚果（金）': 'Dem. Rep. Congo',
  '澳大利亚': 'Australia', '新西兰': 'New Zealand', '加拿大': 'Canada', '墨西哥': 'Mexico',
  '巴西': 'Brazil', '阿根廷': 'Argentina', '智利': 'Chile', '委内瑞拉': 'Venezuela',
  '哥伦比亚': 'Colombia', '秘鲁': 'Peru', '新加坡': 'Singapore', '印度尼西亚': 'Indonesia',
  '越南': 'Vietnam', '泰国': 'Thailand', '菲律宾': 'Philippines', '马来西亚': 'Malaysia',
  '缅甸': 'Myanmar', '柬埔寨': 'Cambodia', '老挝': 'Laos', '尼泊尔': 'Nepal',
  '斯里兰卡': 'Sri Lanka', '孟加拉国': 'Bangladesh', '哈萨克斯坦': 'Kazakhstan', '比利时': 'Belgium',
  '匈牙利': 'Hungary', '捷克': 'Czech Rep.', '希腊': 'Greece', '葡萄牙': 'Portugal',
  '奥地利': 'Austria', '爱尔兰': 'Ireland', '芬兰': 'Finland', '挪威': 'Norway',
  '丹麦': 'Denmark', '罗马尼亚': 'Romania', '摩洛哥': 'Morocco', '阿尔及利亚': 'Algeria',
  '利比亚': 'Libya', '突尼斯': 'Tunisia', '加纳': 'Ghana', '坦桑尼亚': 'Tanzania',
  '乌干达': 'Uganda', '索马里': 'Somalia', '津巴布韦': 'Zimbabwe', '赞比亚': 'Zambia',
  '古巴': 'Cuba', '牙买加': 'Jamaica', '巴拿马': 'Panama', '厄瓜多尔': 'Ecuador',
  '玻利维亚': 'Bolivia', '巴拉圭': 'Paraguay', '乌拉圭': 'Uruguay', '蒙古': 'Mongolia',
  '孟加拉': 'Bangladesh', '捷克共和国': 'Czech Rep.', '阿曼': 'Oman', '科威特': 'Kuwait',
  '巴林': 'Bahrain', '约旦': 'Jordan', '突尼斯': 'Tunisia', '卢森堡': 'Luxembourg'
};
const WORLD_EN2CN = {};
Object.keys(WORLD_NAME_MAP).forEach(cn => {
  const en = WORLD_NAME_MAP[cn];
  if (!(en in WORLD_EN2CN)) WORLD_EN2CN[en] = cn;
});

// 南海诸岛：十段线示意（虚线，走向参照公开版图资料）
const NINE_DASH_SEGMENTS = [
  [[112.10, 21.60], [112.72, 20.63]],
  [[112.35, 19.95], [113.35, 18.65]],
  [[113.55, 18.20], [114.55, 17.30]],
  [[114.75, 16.85], [115.05, 15.85]],
  [[115.35, 14.95], [116.25, 14.05]],
  [[116.70, 13.55], [117.55, 12.55]],
  [[117.85, 11.65], [118.85, 10.75]],
  [[119.25, 9.95], [120.35, 9.05]],
  [[110.55, 17.35], [111.00, 16.40]],
  [[111.35, 15.60], [111.95, 14.55]],
  [[112.30, 10.95], [113.65, 10.25]],
  [[114.05, 9.55], [115.45, 8.85]],
  [[116.25, 8.35], [117.85, 7.65]],
  [[122.70, 9.45], [123.95, 8.65]],
  [[121.95, 12.45], [123.25, 11.70]]
];

let __mapChart = null;

async function initMapPage() {
  const events = getFullEvents();
  const dom = document.getElementById('map-echarts');
  if (!dom || typeof echarts === 'undefined') return;

  // 统计各国事件数
  const eventsByCountry = {};
  const counts = {};
  events.forEach(ev => {
    const cn = (ev.location && ev.location.country) || '';
    if (!cn) return;
    eventsByCountry[cn] = eventsByCountry[cn] || [];
    eventsByCountry[cn].push(ev);
    const en = WORLD_NAME_MAP[cn];
    if (en) counts[en] = (counts[en] || 0) + 1;
  });
  const maxCount = Math.max(1, ...Object.values(counts));

  try {
    const res = await fetch('./assets/world.json');
    const worldJson = await res.json();
    echarts.registerMap('world', worldJson);
  } catch (e) {
    dom.innerHTML = '<p style="text-align:center;padding:80px 20px;color:#888">地图数据加载失败，请刷新重试</p>';
    return;
  }

  __mapChart = echarts.init(dom);
  __mapChart.setOption({
    tooltip: {
      trigger: 'item',
      formatter: p => {
        const cn = WORLD_EN2CN[p.name];
        if (!cn) return p.name;
        const n = counts[p.name] || 0;
        return `<b>${cn}</b><br>${n} 个事件（点击查看）`;
      }
    },
    visualMap: {
      min: 0, max: maxCount, left: 8, bottom: 8,
      text: ['事件多', '少'], calculable: false,
      inRange: { color: ['#dbe7f7', '#9dbbe8', '#5c8fdd', '#2f63b5', '#17407e'] },
      textStyle: { color: '#666', fontSize: 12 }
    },
    geo: {
      map: 'world', roam: true, top: 4, bottom: 20,
      itemStyle: { areaColor: '#eef1f6', borderColor: '#b9c4d4', borderWidth: 0.5 },
      emphasis: { label: { show: true, color: '#333', fontSize: 11 }, itemStyle: { areaColor: '#ffd66b' } }
    },
    series: [
      {
        type: 'map', geoIndex: 0, name: '事件数',
        data: Object.entries(counts).map(([en, v]) => ({ name: en, value: v }))
      },
      {
        type: 'lines', coordinateSystem: 'geo', zlevel: 3, silent: true,
        lineStyle: { type: 'dashed', color: '#c0392b', width: 1.2, opacity: 0.85 },
        data: NINE_DASH_SEGMENTS.map(seg => ({ coords: seg }))
      },
      {
        type: 'scatter', coordinateSystem: 'geo', zlevel: 3, silent: true,
        symbolSize: 0.1,
        data: [{ value: [114.8, 12.5], name: '南海诸岛',
                 label: { show: true, formatter: '南海诸岛', color: '#c0392b', fontSize: 11 } }]
      }
    ]
  });

  __mapChart.on('click', params => {
    if (params.seriesType !== 'map') return;
    const cn = WORLD_EN2CN[params.name];
    if (cn) showMapCountry(cn);
  });

  window.addEventListener('resize', () => __mapChart && __mapChart.resize());
}

function showMapCountry(cnName) {
  const panel = document.getElementById('map-country-panel');
  if (!panel) return;
  const events = getFullEvents().filter(ev => (ev.location && ev.location.country) === cnName)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  panel.style.display = 'block';
  document.getElementById('map-country-name').textContent = `${cnName}`;
  document.getElementById('map-country-count').textContent = `${events.length} 个事件`;
  const box = document.getElementById('map-events');
  if (!events.length) {
    box.innerHTML = '<div class="empty-state"><p>暂无该事件记录</p><p style="margin-top:8px;font-size:13px">该国家的事件可能归入了所在地区，试试「地区档案」页</p></div>';
    return;
  }
  const shown = events.slice(0, 100);
  box.innerHTML = shown.map(ev => {
    const cat = (ev.category && ev.category[0]) || '新闻';
    const nSrc = (ev.sources || []).length;
    return `<div class="evt-item">
      <a href="./event.html?id=${encodeURIComponent(ev.id)}">${escapeHtml(ev.title || '无标题')}</a>
      <div class="evt-meta">${ev.date || ''} · ${escapeHtml(cat)} · ${nSrc} 个来源</div>
    </div>`;
  }).join('') + (events.length > shown.length ? `<p class="load-more-tip">已显示最近 ${shown.length} 条，共 ${events.length} 条</p>` : '');
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function clearMapCountry() {
  const panel = document.getElementById('map-country-panel');
  if (panel) panel.style.display = 'none';
}

// ===== 回到顶部悬浮按钮（长列表页面用） =====
function initBackTop() {
  if (document.getElementById('back-top')) return;
  const btn = document.createElement('button');
  btn.id = 'back-top';
  btn.className = 'back-top';
  btn.type = 'button';
  btn.setAttribute('aria-label', '回到顶部');
  btn.title = '回到顶部';
  btn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg>';
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  document.body.appendChild(btn);
  const sync = () => btn.classList.toggle('show', window.scrollY > 400);
  window.addEventListener('scroll', sync, { passive: true });
  sync();
}

// ===== 页面初始化 =====
document.addEventListener('DOMContentLoaded', () => {
  initBackTop();
  const page = location.pathname.split('/').pop() || 'index.html';
  if (page === 'index.html' || page === '') {
    initDateView();
    initFilters();
    applyQueryParam();
  } else if (page === 'event.html') {
    renderEventDetail();
  } else if (page === 'country.html') {
    renderCountry();
  } else if (page === 'map.html') {
    initMapPage();
  } else if (page === 'admin.html') {
    renderAdminList();
    const form = document.getElementById('event-form');
    if (form) {
      form.addEventListener('submit', e => {
        e.preventDefault();
        saveEvent(new FormData(form));
      });
    }
  }
});
