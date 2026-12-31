/* 週案ノート：データと計算（画面には触らない）
   データは「名札 → {v:中身, t:書いた時刻}」の一覧。2台で使っても、名札ごとに新しいほうを残せば混ざらない。
   名札: c:日付:時間.列＝コマ / d:日付＝休み・授業日 / w:月曜＝週のメモ / base:日付＝基本時間割
         ev:＝行事 / tk:＝タスク / mm:＝メモ / un:＝単元 / set＝設定 */
'use strict';
const pad = n => String(n).padStart(2, '0');
const toYmd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => toYmd(new Date());
const utc = s => new Date(s + 'T00:00:00Z');
const addDays = (s, n) => { const d = utc(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dow = s => utc(s).getUTCDay();
const monday = s => addDays(s, -((dow(s) + 6) % 7));
const md = s => +s.slice(5, 7) + '/' + +s.slice(8);
const W = '日月火水木金土';
const mdw = s => md(s) + '(' + W[dow(s)] + ')';
const fyOf = s => +s.slice(0, 4) - (s.slice(5) < '04-01' ? 1 : 0);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const maru = n => !n ? '' : n <= 20 ? String.fromCharCode(0x245f + n) : '(' + n + ')';
const r1 = n => Math.round(n * 10) / 10;

/* ---------- 祝日 ---------- */
const holCache = {};
function holidays(y) {
  if (holCache[y]) return holCache[y];
  const h = {}, set = (m, d, n) => { h[y + '-' + pad(m) + '-' + pad(d)] = n; };
  const nth = (m, k) => { const f = dow(y + '-' + pad(m) + '-01'); return 1 + (8 - f) % 7 + (k - 1) * 7; };
  const eq = b => Math.floor(b + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4));
  set(1, 1, '元日'); set(1, nth(1, 2), '成人の日'); set(2, 11, '建国記念の日'); set(2, 23, '天皇誕生日');
  set(3, eq(20.8431), '春分の日'); set(4, 29, '昭和の日'); set(5, 3, '憲法記念日'); set(5, 4, 'みどりの日'); set(5, 5, 'こどもの日');
  set(7, nth(7, 3), '海の日'); set(8, 11, '山の日'); set(9, nth(9, 3), '敬老の日'); set(9, eq(23.2488), '秋分の日');
  set(10, nth(10, 2), 'スポーツの日'); set(11, 3, '文化の日'); set(11, 23, '勤労感謝の日');
  const base = Object.keys(h).sort();
  base.forEach(d => { if (dow(d) === 0) { let x = d; do x = addDays(x, 1); while (h[x]); h[x] = '振替休日'; } });
  base.forEach(d => { const m = addDays(d, 1); if (!h[m] && h[addDays(d, 2)] && dow(m) !== 0) h[m] = '国民の休日'; });
  return holCache[y] = h;
}

/* ---------- 教科と標準時数（小学校・学習指導要領） ---------- */
const SUBJ = { 国語:350, 書写:330, 社会:30, 算数:215, 理科:140, 生活:95, 音楽:275, 図工:20, 家庭:310, 体育:180, 道徳:45, 外国語:250, 総合:120, 学活:200, 自立活動:160, クラブ:290, 委員会:235, 行事:0 };
const SAME = { 書写:'国語' };   // 時数は国語として数える
const STD = {
  1: { 国語:306, 算数:136, 生活:102, 音楽:68, 図工:68, 体育:102, 道徳:34, 学活:34 },
  2: { 国語:315, 算数:175, 生活:105, 音楽:70, 図工:70, 体育:105, 道徳:35, 学活:35 },
  3: { 国語:245, 社会:70, 算数:175, 理科:90, 音楽:60, 図工:60, 体育:105, 道徳:35, 外国語:35, 総合:70, 学活:35 },
  4: { 国語:245, 社会:90, 算数:175, 理科:105, 音楽:60, 図工:60, 体育:105, 道徳:35, 外国語:35, 総合:70, 学活:35 },
  5: { 国語:175, 社会:100, 算数:175, 理科:105, 音楽:50, 図工:50, 家庭:60, 体育:90, 道徳:35, 外国語:70, 総合:70, 学活:35 },
  6: { 国語:175, 社会:105, 算数:175, 理科:105, 音楽:50, 図工:50, 家庭:55, 体育:90, 道徳:35, 外国語:70, 総合:70, 学活:35 }
};
const DEFAULT_SET = {
  cls: '', days: 5, tracks: [{ name: '', grade: 5 }], extra: [], targets: {}, carry: {},
  periods: [
    { id:'a', name:'朝', s:'08:20', e:'08:35', w:0 },
    { id:'1', name:'1', s:'08:45', e:'09:30', w:1 }, { id:'2', name:'2', s:'09:35', e:'10:20', w:1 },
    { id:'3', name:'3', s:'10:40', e:'11:25', w:1 }, { id:'4', name:'4', s:'11:30', e:'12:15', w:1 },
    { id:'5', name:'5', s:'13:40', e:'14:25', w:1 }, { id:'6', name:'6', s:'14:30', e:'15:15', w:1 }
  ],
  vac: [{ name:'夏休み', from:'07-21', to:'08-31' }, { name:'冬休み', from:'12-25', to:'01-07' }, { name:'春休み', from:'03-25', to:'04-07' }]
};

/* ---------- 入れ物 ---------- */
let recs = {}, undoStack = [], persist = () => {};
const get = k => recs[k] ? recs[k].v : null;
const conf = () => Object.assign({}, DEFAULT_SET, get('set') || {});
const list = p => Object.keys(recs).filter(k => k.startsWith(p) && recs[k].v).map(k => Object.assign({ id: k }, recs[k].v));
function put(ch, hist = true) {
  const old = {};
  for (const k in ch) {
    const v = ch[k] == null ? null : ch[k], cur = get(k);
    if (JSON.stringify(cur) === JSON.stringify(v)) continue;
    old[k] = cur;
    recs[k] = { v, t: Math.max(Date.now(), (recs[k] ? recs[k].t : 0) + 1) };
  }
  if (!Object.keys(old).length) return false;
  if (hist) { undoStack.push(old); if (undoStack.length > 50) undoStack.shift(); }
  persist();
  return true;
}
function undo() { const o = undoStack.pop(); if (o) put(o, false); return !!o; }
function merge(more) {
  let n = 0;
  for (const k in more || {}) { const m = more[k]; if (m && typeof m.t === 'number' && 'v' in m && (!recs[k] || m.t > recs[k].t)) { recs[k] = m; n++; } }
  return n;
}

/* ---------- 日とコマ ---------- */
function dayInfo(d) {
  const o = get('d:' + d), hol = holidays(+d.slice(0, 4))[d], x = d.slice(5);
  if (o) return { off: !!o.off, name: o.off ? (o.name || hol || '休み') : '' };
  if (hol) return { off: true, name: hol };
  const v = conf().vac.find(v => v.from <= v.to ? x >= v.from && x <= v.to : x >= v.from || x <= v.to);
  if (v) return { off: true, name: v.name };
  const w = dow(d);
  return { off: w === 0 || (w === 6 && conf().days < 6), name: '' };
}
function baseFor(d) {
  let best = null;
  for (const k in recs) if (k.startsWith('base:') && recs[k].v && k.slice(5) <= d && (!best || k > best)) best = k;
  return best ? recs[best].v : {};
}
const ck = (d, slot) => 'c:' + d + ':' + slot;
/* 画面に出すコマ。自分で変えたものがなければ基本時間割の教科 */
function cell(d, slot, info, base) {
  if ((info || dayInfo(d)).off) return null;
  const c = get(ck(d, slot));
  if (c) return c.s || c.t || c.u ? c : null;
  const s = ((base || baseFor(d))[dow(d)] || {})[slot];
  return s ? { s } : null;
}
const hasBody = c => !!(c && (c.u || c.t || c.m || c.l));
const bodyOf = c => { const o = {}; ['u', 'un', 'n', 't', 'm', 'l'].forEach(k => { if (c && c[k]) o[k] = c[k]; }); return o; };
const unitName = c => c.u ? ((get(c.u) || {}).name || c.un || '') + maru(c.n) : '';
const lessonOf = c => { const u = c.u && get(c.u); return u && u.lessons && u.lessons[c.n - 1] || ''; };
const slotsOf = cf => cf.periods.flatMap(p => cf.tracks.map((_, k) => ({ p, k, slot: p.id + '.' + k })));

/* 期間のコマを順に見る */
function eachCell(from, to, fn) {
  const sl = slotsOf(conf());
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const info = dayInfo(d); if (info.off) continue;
    const base = baseFor(d);
    for (const x of sl) { const c = cell(d, x.slot, info, base); if (c && fn(d, x, c) === false) return; }
  }
}
const fyEnd = d => (fyOf(d) + 1) + '-03-31';
/* その教科の、まだ実施していないコマ（年度末まで） */
function openSlots(s, k, from, afterSlot) {
  const out = []; let pass = !afterSlot;
  const order = slotsOf(conf()).map(x => x.slot), at = order.indexOf(afterSlot);
  eachCell(from, fyEnd(from), (d, x, c) => {
    if (!pass && d === from && order.indexOf(x.slot) <= at) return;
    if (c.s === s && x.k === k && !c.done && s) out.push({ d, slot: x.slot, c });
  });
  return out;
}
/* 内容を後ろのコマへ玉つきで送る。空いているコマに当たったところで止まる */
function pushBack(ch, bodies, slots) {
  const q = bodies.slice(); let last = '';
  for (const x of slots) {
    if (!q.length) break;
    if (hasBody(x.c)) q.push(bodyOf(x.c));
    ch[ck(x.d, x.slot)] = Object.assign({ s: x.c.s }, q.shift()); last = x.d;
  }
  return { left: q.length, last };
}
function delay(d, slot) {
  const c = cell(d, slot), k = +slot.split('.')[1], ch = {};
  const r = pushBack(ch, [bodyOf(c)], openSlots(c.s, k, d, slot));
  if (r.left) return r;
  ch[ck(d, slot)] = { s: c.s };
  put(ch); return r;
}
/* 空いたコマに、後ろの内容を1つずつつめる */
function pullUp(d, slot) {
  const c = cell(d, slot), k = +slot.split('.')[1], ch = {};
  let hole = { d, slot, c }, n = 0;
  for (const x of openSlots(c.s, k, d, slot)) {
    if (!hasBody(x.c)) { if (n) break; continue; }
    ch[ck(hole.d, hole.slot)] = Object.assign({ s: c.s }, bodyOf(x.c)); hole = x; n++;
  }
  if (n) { ch[ck(hole.d, hole.slot)] = { s: c.s }; put(ch); }
  return n;
}
/* 休みにして、内容は次のコマから順に送る */
function closeDay(d, name, shift) {
  const ch = {}; let left = 0;
  if (shift) {
    const g = {};
    for (const x of slotsOf(conf())) {
      const c = cell(d, x.slot);
      if (c && c.s && !c.done && hasBody(c)) { (g[c.s + '|' + x.k] = g[c.s + '|' + x.k] || { s: c.s, k: x.k, b: [] }).b.push(bodyOf(c)); ch[ck(d, x.slot)] = { s: c.s }; }
    }
    for (const i in g) {
      const nx = addDays(d, 1);
      left += pushBack(ch, g[i].b, fyOf(nx) === fyOf(d) ? openSlots(g[i].s, g[i].k, nx) : []).left;
    }
    if (left) return { left };
  }
  ch['d:' + d] = { off: true, name };
  put(ch); return { left: 0 };
}
/* 単元を、その教科の空いているコマへ順に入れる */
function fillUnit(id, k, from, start, afterSlot) {
  const u = get(id), ch = {}, days = []; let n = start;
  for (const x of openSlots(u.s, k, from, afterSlot)) {
    if (n > u.hours) break;
    if (hasBody(x.c)) continue;
    ch[ck(x.d, x.slot)] = { s: u.s, u: id, un: u.name, n }; days.push(x.d); n++;
  }
  if (days.length) put(ch);
  return { count: days.length, left: Math.max(0, u.hours - n + 1), from: days[0], to: days[days.length - 1] };
}
/* 入れかえ（相手が空なら移動） */
function swap(a, b) {
  const A = cell(a.d, a.slot), B = cell(b.d, b.slot);
  if (!A || dayInfo(b.d).off || (a.d === b.d && a.slot === b.slot)) return false;
  return put({ [ck(b.d, b.slot)]: Object.assign({}, A), [ck(a.d, a.slot)]: B ? Object.assign({}, B) : { s: '' } });
}

/* ---------- 時数 ---------- */
function count(fy, k, now) {
  const res = {}, months = ['04','05','06','07','08','09','10','11','12','01','02','03'], cf = conf();
  const row = s => res[s] = res[s] || { target: 0, carry: 0, done: 0, plan: 0, miss: 0, m: {} };
  const tr = cf.tracks[k], tg = Object.assign({}, STD[tr.grade] || {}, (cf.targets || {})[k] || {}), ca = ((cf.carry || {})[fy] || {})[k] || {};
  for (const s in tg) row(s).target = +tg[s] || 0;
  for (const s in ca) if (+ca[s]) { row(s).carry = +ca[s]; row(s).done = +ca[s]; }
  eachCell(fy + '-04-01', (fy + 1) + '-03-31', (d, x, c) => {
    if (x.k !== k || !x.p.w || !c.s) return;
    const r = row(SAME[c.s] || c.s);
    if (c.done) { r.done += x.p.w; const m = d.slice(5, 7); r.m[m] = (r.m[m] || 0) + x.p.w; }
    else if (d >= now) r.plan += x.p.w; else r.miss += x.p.w;
  });
  return { rows: res, months };
}
