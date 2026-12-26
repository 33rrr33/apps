// ノートを開いて書く画面
import * as C from './core.js';
import { db, uid, clamp, bbox, union, hits, drawItem, transformItem, hitItem, flat } from './core.js';
import { h, btn, icon, toast, dialog, confirmBox, promptBox, pop, closePop, menu, pick, mmss, seg, run, cfg, saveCfg, busy } from './ui.js';
import { filesToPages, exportPdf, exportPng, backup } from './io.js';

const root = document.getElementById('editor'), GAP = 18;
const TOOLS = [['pen', 'ペン'], ['marker', 'マーカー'], ['eraser', '消しゴム'], ['shape', '図形'], ['lasso', '選択（なげなわ）'], ['text', '文字'], ['tape', '暗記テープ'], ['laser', 'レーザーポインター'], ['hand', '見るだけ（動かす）']];
const SHAPES = [['auto', 'きれいに整える'], ['line', '直線'], ['arrow', '矢印'], ['rect', '四角'], ['ellipse', '丸'], ['tri', '三角']];
const PALETTE = ['#1f2933', '#6b7785', '#ffffff', '#e03131', '#f06595', '#e8730c', '#f2b400', '#2b8a3e', '#0c8599', '#1c5fd4', '#8a3fc7', '#8d5a34', '#ffd93b', '#8ce99a', '#7cc8ff', '#ff9ec4', '#ffb45e', '#c9b1ff'];
const NOTES = ['#fff3a3', '#ffd3df', '#cdeeff', '#d6f5cf'];

let E = null, clip = null, dpr = 1, W = 0, H = 0, act = null, sel = null, edit = null, undo = [], redo = [], settled = true, setT, raf = 0, laser = [], hover = null, space = false;
const V = { z: 1, x: 0, y: 0 }, touches = new Map();
let pinch = null, inert = 0, saveT, dirty = new Set(), bookDirty = false, rec = null, voice = null, play = null, leaving = null;

/* ---------- 画面の骨組み ---------- */
const base = h('canvas'), live = h('canvas.live'), ov = h('div.ov'), stage = h('div.stage', { tabIndex: 0, 'aria-label': 'ノートの紙面' }, base, live, ov);
const B = base.getContext('2d'), L = live.getContext('2d');
const addBtn = h('button.addpage', { type: 'button', onclick: () => addPage(E.list.length) }, icon('add'), 'ページを追加');
const selMenu = h('div.selmenu'), titleB = h('button.title', { type: 'button', title: '名前を変える', onclick: run(rename) }), pageNo = h('button.pageno', { type: 'button', title: 'ページへ移動', onclick: run(jumpBox) });
const uB = btn('undo', '元に戻す', () => step(undo, redo)), rB = btn('redo', 'やり直す', () => step(redo, undo));
const markB = btn('mark', 'しおり', () => { const P = cur(); P.mark = !P.mark; touch(P); syncTop(); renderPanel(); });
const recB = btn('mic', '音声入力・録音', run(() => (voice ? finishVoice() : rec ? stopRec() : startVoice()))), panelB = btn('pages', 'ページ一覧', () => togglePanel());
const toolRow = h('div.tools', { role: 'toolbar', 'aria-label': '道具' }), opts = h('div.opts'), panel = h('aside.panel', { hidden: true }), player = h('div.player', { hidden: true }), vpanel = h('div.voice', { hidden: true });
root.append(
  h('header.top', {}, btn('back', 'ノート一覧にもどる', () => history.back()), panelB, titleB, pageNo, h('span.sp'), uB, rB, markB, recB, btn('share', '書き出す', (e) => shareMenu(e.currentTarget)), btn('more', 'そのほか', (e) => moreMenu(e.currentTarget))),
  h('div.bar2', {}, toolRow, opts), h('div.work', {}, panel, stage), vpanel, player);
ov.append(addBtn, selMenu);

/* ---------- 開く・閉じる ---------- */
export const isOpen = () => !!E;
export async function openBook(id, pageId) {
  if (leaving) await leaving;
  const book = await db.get('books', id); if (!book) throw new Error('ノートが見つかりません');
  const m = new Map((await db.byBook('pages', id)).map((p) => [p.id, p]));
  let list = book.pages.map((i) => m.get(i)).filter(Boolean);
  E = { book, list, start: list.length };
  book.audios ||= [];
  if (!list.length) { const p = C.newPage(id, book.size, book.tpl, book.paper); list.push(p); touch(p); syncOrder(); }
  undo = []; redo = []; sel = edit = act = null; laser = []; root.hidden = false; panel.hidden = true; player.hidden = true; root.classList.remove('withpanel');
  root.classList.toggle('reading', false); titleB.textContent = book.title; buildTools(); layout(); resize(true);
  const i = pageId ? list.findIndex((p) => p.id === pageId) : Math.min(book.last || 0, list.length - 1); goPage(Math.max(0, i)); syncTop(); stage.focus({ preventScroll: true }); rescueVoice();
}
export function closeBook() {
  if (!E) return leaving;
  endText(); cancelAct(); flushVoice(); setSel(null); closePop(); stopPlay();
  const e = E, ds = [...dirty], ch = bookDirty; e.book.last = e.list.indexOf(cur());
  return (leaving = (async () => {
    if (rec) await stopRec();
    E = null; root.hidden = true; clearTimeout(saveT); dirty = new Set(); bookDirty = false; cancelAnimationFrame(raf); raf = 0; cancelAnimationFrame(inert);
    e.list.forEach(evict);
    if (ds.length) await db.putMany('pages', ds.map(C.pageRec));
    if (ch || ds.length) e.book.updated = Date.now();
    if (ds.includes(e.list[0]) || !e.book.thumb || ch) try { e.book.thumb = await C.thumbOf(e.list[0]); } catch { /* 見本なしでも困らない */ }
    await db.put('books', e.book);
    const keep = new Set(e.book.pages), old = (await db.byBook('pages', e.book.id)).filter((p) => !keep.has(p.id)); if (old.length) await db.delMany('pages', old.map((p) => p.id));
    C.freeMedia();
  })().catch((x) => { console.error(x); toast('保存できませんでした。端末の空き容量を確かめてください'); }).finally(() => { leaving = null; }));
}
function touch(P) { if (P) { dirty.add(P); P.th = null; } else bookDirty = true; clearTimeout(saveT); saveT = setTimeout(save, 700); }
export async function save() {
  if (!E || (!dirty.size && !bookDirty)) return;
  const ds = [...dirty], b = E.book; dirty = new Set(); bookDirty = false; b.updated = Date.now(); b.last = E.list.indexOf(cur());
  try { await db.putMany('pages', ds.map(C.pageRec)); await db.put('books', b); if (ds.length && !act && !panel.contains(document.activeElement)) renderPanel(); }
  catch (x) { console.error(x); ds.forEach((d) => dirty.add(d)); bookDirty = true; toast('保存できませんでした。端末の空き容量を確かめてください'); }
}
addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => document.hidden && (endText(), save()));
const syncOrder = () => { E.book.pages = E.list.map((p) => p.id); touch(null); };

/* ---------- 表示 ---------- */
function layout() { let y = 0, m = 0; for (const P of E.list) { P.x = -P.w / 2; P.y = y; y += P.h + GAP; m = Math.max(m, P.w); } E.docH = y - GAP; E.maxW = m; }
function resize(first) {
  if (!E) return; const r = stage.getBoundingClientRect(), i = first ? 0 : E.list.indexOf(cur()), oldW = W; W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1);
  for (const c of [base, live]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  if (first || Math.abs(oldW - W) > 1) { V.z = fitZ(); goPage(i); } else moved();
}
new ResizeObserver(() => E && resize()).observe(stage);
const fitZ = () => clamp((W - 20) / E.maxW, 0.2, 2.1);
function clampV() {
  const half = (E.maxW * V.z) / 2; V.x = half * 2 <= W ? W / 2 : clamp(V.x, W - half - 24, half + 24);
  V.y = clamp(V.y, Math.min(12, H - E.docH * V.z - 96), 12);
}
function moved() { clampV(); settled = false; clearTimeout(setT); setT = setTimeout(() => { settled = true; paintAll(); }, 130); paintAll(); }
function paintAll() { raf ||= requestAnimationFrame(() => { raf = 0; draw(); drawLive(); place(); }); }
function goPage(i) { const P = E.list[i]; if (!P) return; V.x = W / 2; V.y = 10 - P.y * V.z; moved(); }
const vis = (P) => { const y = V.y + P.y * V.z; return y < H && y + P.h * V.z > 0; };
function cur() { const y = (H / 2 - V.y) / V.z; return E.list.find((P) => y < P.y + P.h + GAP) || E.list[E.list.length - 1]; }
const org = (P) => [Math.round((V.x + P.x * V.z) * dpr), Math.round((V.y + P.y * V.z) * dpr)];
const envOf = (P) => ({ dark: C.isDark(P), img: (id) => C.imageNow(id) || (C.loadImage(id).then((im) => im && E && P.cv && repaint(P)), null), dim: play ? (it) => dimmed(it) : null });
const dimmed = (it, t = play.now) => it.ts && it.ts >= play.a.start && it.ts <= play.a.start + play.a.dur * 1000 && it.ts > t;

function paintInto(ctx, P, k, ox, oy, rc) { // rc=[x0,y0,x1,y1] の範囲だけ描き直す
  const r = rc || [0, 0, P.w, P.h], x0 = Math.max(ox, Math.floor(ox + r[0] * k) - 1), y0 = Math.max(oy, Math.floor(oy + r[1] * k) - 1), x1 = Math.min(ox + Math.round(P.w * k), Math.ceil(ox + r[2] * k) + 1), y1 = Math.min(oy + Math.round(P.h * k), Math.ceil(oy + r[3] * k) + 1);
  if (x1 <= x0 || y1 <= y0) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip(); ctx.setTransform(k, 0, 0, k, ox, oy);
  C.drawPaper(ctx, P, P.bgc); const env = envOf(P), q = [(x0 - ox) / k, (y0 - oy) / k, (x1 - ox) / k, (y1 - oy) / k];
  for (const it of C.ordered(P.items)) if (!P.hide?.has(it) && hits(bbox(it), q)) drawItem(ctx, it, env);
  ctx.restore();
}
const cap = (P) => Math.sqrt(5.5e6 / (P.w * P.h));
function buildCache(P) {
  const k = Math.min(V.z * dpr, cap(P)); P.cv ||= document.createElement('canvas'); P.cv.width = Math.round(P.w * k); P.cv.height = Math.round(P.h * k); P.cs = k;
  needBg(P); paintInto(P.cv.getContext('2d'), P, k, 0, 0);
}
function needBg(P) {
  if (!P.bg) return; const want = Math.min(V.z * dpr, Math.sqrt(8e6 / (P.w * P.h))); if ((P.bgWant || 0) >= want * 0.98) return;
  P.bgWant = want; const e = E;
  C.renderPdf(P.bg, want, () => E === e && P.cv && P.bgWant === want).then((c) => { if (!c || E !== e || !P.cv) { if (P.bgWant === want) P.bgWant = P.bgc ? P.bgs : 0; return; } P.bgc = c; P.bgs = want; repaint(P); }, () => { if (E === e) toast('PDFの一部を表示できませんでした'); });
}
function evict(P) { if (P.cv) P.cv.width = 0; if (P.bgc) P.bgc.width = 0; P.cv = P.bgc = null; P.bgWant = 0; }
const crisp = (P) => settled && V.z * dpr > cap(P) * 1.01;
function draw() {
  if (!E) return; B.setTransform(1, 0, 0, 1, 0, 0); B.clearRect(0, 0, base.width, base.height);
  const a = E.list.findIndex(vis); let built = 0;
  E.list.forEach((P, i) => { if ((P.cv || P.bgc) && Math.abs(i - Math.max(a, 0)) > 4) evict(P); });
  for (const P of E.list) {
    if (!vis(P)) continue; const [ox, oy] = org(P), k = V.z * dpr, w = Math.round(P.w * k), hh = Math.round(P.h * k);
    B.fillStyle = 'rgba(30,40,60,.13)'; B.fillRect(ox - 1, oy - 1, w + 2, hh + 3);
    if (!P.cv ? settled || !built : settled && Math.abs(P.cs - Math.min(k, cap(P))) > 1e-4) { buildCache(P); built++; }
    if (crisp(P)) { needBg(P); paintInto(B, P, k, ox, oy); }
    else if (P.cv) { B.imageSmoothingQuality = 'medium'; B.drawImage(P.cv, ox, oy, w, hh); }
    else { B.fillStyle = C.PAPERS[P.paper]?.[1] || '#fff'; B.fillRect(ox, oy, w, hh); paintAll(); }
  }
}
function repaint(P, rc) { // 変わったところだけ、すぐに描き直す
  if (P.cv) paintInto(P.cv.getContext('2d'), P, P.cs, 0, 0, rc);
  if (!vis(P)) return; if (crisp(P)) paintInto(B, P, V.z * dpr, ...org(P), rc); else draw();
}
const toPage = (P, px, py) => [(px - V.x) / V.z - P.x, (py - V.y) / V.z - P.y];
const pageAt = (px, py) => { const x = (px - V.x) / V.z, y = (py - V.y) / V.z; return E.list.find((P) => y >= P.y && y <= P.y + P.h && x >= P.x && x <= P.x + P.w); };

/* いま書いている途中の線・選択わくなどは、上にかさねた別の層に描く */
function drawLive() {
  if (!E) return; L.setTransform(1, 0, 0, 1, 0, 0); L.clearRect(0, 0, live.width, live.height);
  const k = V.z * dpr, on = (P, fn) => { const [ox, oy] = org(P); L.save(); L.setTransform(k, 0, 0, k, ox, oy); fn(); L.restore(); };
  live.style.mixBlendMode = act?.wet && act.wet()?.k === 'marker' && !C.isDark(act.P) ? 'multiply' : '';
  if (act?.wet) { const w = act.wet(); if (w) on(act.P, () => { L.beginPath(); L.rect(0, 0, act.P.w, act.P.h); L.clip(); drawItem(L, w, { dark: C.isDark(act.P), img: C.imageNow }); }); }
  if (act?.loop?.length > 1) on(act.P, () => { L.beginPath(); act.loop.forEach((p, i) => L[i ? 'lineTo' : 'moveTo'](...p)); L.fillStyle = 'rgba(47,91,208,.08)'; L.fill(); L.strokeStyle = '#2f5bd0'; L.lineWidth = 1.5 / V.z; L.setLineDash([6 / V.z, 4 / V.z]); L.stroke(); });
  if (sel) on(sel.P, () => {
    if (sel.P.hide) for (const it of sel.items) drawItem(L, sel.m ? transformItem(it, sel.m) : it, envOf(sel.P));
    const q = handles(); L.strokeStyle = '#2f5bd0'; L.lineWidth = 1.5 / V.z; L.setLineDash([5 / V.z, 4 / V.z]); L.beginPath(); q.box.forEach((p, i) => L[i ? 'lineTo' : 'moveTo'](...p)); L.closePath(); L.stroke(); L.setLineDash([]);
    L.beginPath(); L.moveTo(...q.top); L.lineTo(...q.rot); L.stroke(); L.fillStyle = '#fff';
    for (const p of [q.box[2], q.rot]) { L.beginPath(); L.arc(...p, 7 / V.z, 0, 7); L.fill(); L.stroke(); }
  });
  const er = act?.er || (hover?.er && !act && hover); if (er) { L.setTransform(dpr, 0, 0, dpr, 0, 0); L.beginPath(); L.arc(er.x, er.y, er.r * V.z, 0, 7); L.fillStyle = 'rgba(255,255,255,.5)'; L.strokeStyle = 'rgba(40,50,70,.7)'; L.lineWidth = 1; L.fill(); L.stroke(); }
  if (laser.length) {
    const n = performance.now(); laser = laser.filter((s) => n - s[s.length - 1].t < 900 || s.live);
    for (const s of laser) { L.setTransform(k, 0, 0, k, ...org(s.P)); L.lineCap = 'round'; for (const [c, w] of [['rgba(255,60,60,.28)', 11], ['rgba(255,40,40,.95)', 4.5], ['#fff', 1.4]]) for (let i = 1; i < s.length; i++) { const a = 1 - (n - s[i].t) / 900; if (a <= 0) continue; L.globalAlpha = a; L.strokeStyle = c; L.lineWidth = w / V.z; L.beginPath(); L.moveTo(s[i - 1].x, s[i - 1].y); L.lineTo(s[i].x, s[i].y); L.stroke(); } L.globalAlpha = 1; const p = s[s.length - 1]; if (s.live) { L.fillStyle = '#ff2d2d'; L.beginPath(); L.arc(p.x, p.y, 4 / V.z, 0, 7); L.fill(); } }
    if (laser.length) wetSoon();
  }
}
let lraf = 0; const wetSoon = () => { lraf ||= requestAnimationFrame(() => { lraf = 0; drawLive(); }); };
function place() { // 紙に合わせて動くボタン類
  if (!E) return; addBtn.style.transform = `translate(${W / 2}px,${V.y + E.docH * V.z + 22}px) translateX(-50%)`;
  const i = E.list.indexOf(cur()); pageNo.textContent = `${i + 1} / ${E.list.length}`; markB.classList.toggle('on', !!E.list[i]?.mark);
  if (panelIdx !== i) { panelIdx = i; [...panel.querySelectorAll('.pg')].forEach((e) => e.classList.toggle('on', E.list[i]?.id === e.dataset.id)); }
  if (edit) placeText();
  selMenu.hidden = !sel || !!sel.P.hide; if (sel && !sel.P.hide) {
    const q = handles(), xs = [...q.box, q.rot].map((p) => V.x + (p[0] + sel.P.x) * V.z), ys = [...q.box, q.rot].map((p) => V.y + (p[1] + sel.P.y) * V.z), b = selMenu.getBoundingClientRect();
    let y = Math.min(...ys) - b.height - 14; if (y < 6) y = Math.min(H - b.height - 8, Math.max(...ys) + 14);
    selMenu.style.transform = `translate(${Math.round(clamp((Math.min(...xs) + Math.max(...xs)) / 2 - b.width / 2, 6, Math.max(6, W - b.width - 6)))}px,${Math.round(Math.max(6, y))}px)`;
  }
}

/* ---------- 変更と「元に戻す」 ---------- */
function setItems(P, items) { const a = new Set(P.items), b = new Set(items), ch = [...P.items.filter((i) => !b.has(i)), ...items.filter((i) => !a.has(i))]; P.items = items; touch(P); const u = ch.length ? union(ch.map(bbox)) : null; repaint(P, u && [u[0] - 8, u[1] - 8, u[2] + 8, u[3] + 8]); }
function push(op) { undo.push(op); if (undo.length > 200) undo.shift(); redo = []; syncTop(); }
function commit(P, items) { const b = P.items; setItems(P, items); push({ P, b, a: items }); }
function commitMeta(P, m) { const b = { tpl: P.tpl, paper: P.paper }; Object.assign(P, m); touch(P); evict(P); push({ P, mb: b, ma: m }); paintAll(); }
function commitList(list) { const b = E.list; E.list = list; syncOrder(); layout(); push({ lb: b, la: list }); moved(); renderPanel(); }
function step(from, to) {
  if (!E) return; endText(); cancelAct(); const o = from.pop(); if (!o) return; to.push(o); setSel(null); const back = from === undo;
  if (o.lb) { E.list = back ? o.lb : o.la; syncOrder(); layout(); moved(); renderPanel(); }
  else if (!E.list.includes(o.P)) { /* 消したページの変更 */ }
  else {
    if (!vis(o.P)) goPage(E.list.indexOf(o.P));
    if (o.mb) { Object.assign(o.P, back ? o.mb : o.ma); touch(o.P); evict(o.P); paintAll(); } else setItems(o.P, back ? o.b : o.a);
  }
  syncTop();
}
function syncTop() { uB.disabled = !undo.length; rB.disabled = !redo.length; recB.classList.toggle('rec', !!(rec || voice)); place(); }

/* ---------- ペン・指・マウスの受けつけ ---------- */
const fingerDraws = () => cfg.finger === 'on' || (cfg.finger === 'auto' && !cfg.seenPen);
const pt = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
stage.addEventListener('pointerdown', (e) => {
  if (!E || e.target.closest('button,textarea,.selmenu')) return;
  e.preventDefault(); if (!edit) stage.focus({ preventScroll: true }); closePop(); cancelAnimationFrame(inert); const [x, y] = pt(e), pen = e.pointerType === 'pen', finger = e.pointerType === 'touch';
  if (finger) {
    if (act?.pen) return; // ペンで書いている間の手のひらは無視
    touches.set(e.pointerId, { x, y, sx: x, sy: y }); try { stage.setPointerCapture(e.pointerId); } catch { /* */ }
    if (touches.size >= 2) { cancelAct(); const t = [...touches.values()]; pinch = pinch ? { ...pinch, n: Math.max(pinch.n, touches.size) } : { n: 2, t: performance.now(), mv: 0 }; Object.assign(pinch, mid(t)); return; }
  } else {
    if (pen) { touches.clear(); pinch = null; if (!cfg.seenPen) { cfg.seenPen = true; saveCfg(); if (cfg.finger === 'auto') toast('ペンを見つけました。これからは指で紙を動かせます'); } }
    if (act) cancelAct(); try { stage.setPointerCapture(e.pointerId); } catch { /* */ }
  }
  if (edit) { endText(); if (cfg.tool === 'text') { act = { id: e.pointerId, pen, move() {}, up() {} }; return; } }
  let tool = cfg.tool; if (e.button === 1 || space) tool = 'hand'; else if (pen && (e.button === 5 || e.buttons & 32)) tool = 'eraser'; else if (e.button === 2) return;
  const P = pageAt(x, y);
  if (sel) { const g = grab(x, y, finger ? 22 : 14); if (g) { act = dragSel(g, x, y); act.id = e.pointerId; act.pen = pen; return; } setSel(null); }
  if (finger && !fingerDraws()) tool = 'hand';
  act = !P || tool === 'hand' ? pan(x, y, P) : START[tool](P, x, y, e); act.id = e.pointerId; act.pen = pen; act.x0 = x; act.y0 = y; act.finger = finger; wetSoon();
});
const mid = (t) => ({ cx: (t[0].x + t[1].x) / 2, cy: (t[0].y + t[1].y) / 2, d: Math.hypot(t[0].x - t[1].x, t[0].y - t[1].y) || 1 });
stage.addEventListener('pointermove', (e) => {
  if (!E) return; const [x, y] = pt(e), t = touches.get(e.pointerId);
  if (t) {
    t.x = x; t.y = y;
    if (pinch) {
      if (touches.size < 2) return; const m = mid([...touches.values()]); pinch.mv = Math.max(pinch.mv, Math.hypot(t.x - t.sx, t.y - t.sy));
      if (pinch.mv > 8) { const z = clamp(V.z * (m.d / pinch.d), 0.2, 8), k = z / V.z; V.x = m.cx - (pinch.cx - V.x) * k; V.y = m.cy - (pinch.cy - V.y) * k; V.z = z; moved(); }
      Object.assign(pinch, m); return;
    }
  }
  if (!act) { hover = e.pointerType !== 'touch' && cfg.tool === 'eraser' ? { er: 1, x, y, r: cfg.eraser.ws[cfg.eraser.wi] } : null; if (hover || cfg.tool === 'eraser') wetSoon(); return; }
  if (act.id !== e.pointerId) return;
  const ev = act.multi && e.getCoalescedEvents ? e.getCoalescedEvents() : null; for (const q of ev?.length ? ev : [e]) act.move(...pt(q), q);
});
function end(e) {
  if (!E) return; const had = touches.delete(e.pointerId);
  if (pinch && had) { if (!touches.size) { const p = pinch; pinch = null; if (e.type === 'pointerup' && performance.now() - p.t < 320 && p.mv < 12) p.n === 2 ? step(undo, redo) : p.n === 3 && step(redo, undo); } return; }
  if (!act || act.id !== e.pointerId) return; const a = act;
  if (e.type === 'pointercancel') { cancelAct(); return; }
  act = null; a.up(...pt(e), e); wetSoon();
}
stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
stage.addEventListener('pointerleave', () => { hover = null; wetSoon(); });
function cancelAct() { const a = act; act = null; if (a) { a.cancel?.(); clearTimeout(a.hold); wetSoon(); } }
for (const n of ['touchstart', 'touchmove']) stage.addEventListener(n, (e) => { if (!e.target.closest('button,textarea,.selmenu')) e.preventDefault(); }, { passive: false });
stage.addEventListener('contextmenu', (e) => { if (e.target.tagName !== 'TEXTAREA') e.preventDefault(); }); for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, (e) => E && e.preventDefault());
function zoomAt(z, x = W / 2, y = H / 2) { z = clamp(z, 0.2, 8); const k = z / V.z; V.x = x - (x - V.x) * k; V.y = y - (y - V.y) * k; V.z = z; moved(); }
stage.addEventListener('wheel', (e) => { if (!E) return; e.preventDefault(); const [x, y] = pt(e), u = e.deltaMode ? 24 : 1; if (e.ctrlKey || e.metaKey) zoomAt(V.z * Math.exp(-e.deltaY * u * 0.006), x, y); else { V.x -= (e.shiftKey ? e.deltaY : e.deltaX) * u; V.y -= e.shiftKey ? 0 : e.deltaY * u; moved(); } }, { passive: false });

function pan(x, y, P) {
  let lx = x, ly = y, vx = 0, vy = 0, lt = performance.now(), far = 0;
  return {
    move(a, b) { const n = performance.now(), d = Math.max(1, n - lt); vx = vx * 0.6 + ((a - lx) / d) * 0.4; vy = vy * 0.6 + ((b - ly) / d) * 0.4; V.x += a - lx; V.y += b - ly; lx = a; ly = b; lt = n; far = Math.max(far, Math.hypot(a - x, b - y)); if (far > 5) moved(); },
    up(a, b) {
      if (far < 6) { if (P) tapPage(P, a, b); return; }
      if (performance.now() - lt > 60) return; let t = performance.now();
      const go = () => { const n = performance.now(), d = n - t; t = n; V.x += vx * d; V.y += vy * d; const f = Math.exp(-d / 320); vx *= f; vy *= f; moved(); if (Math.hypot(vx, vy) > 0.02 && E) inert = requestAnimationFrame(go); }; inert = requestAnimationFrame(go);
    },
  };
}
const topAt = (P, px, py, f = () => true, tol = 6) => { const [x, y] = toPage(P, px, py), l = C.ordered(P.items); for (let i = l.length - 1; i >= 0; i--) if (f(l[i]) && hitItem(l[i], x, y, tol / V.z)) return l[i]; };
function tapPage(P, px, py) { // 指や「見るだけ」で軽くさわったとき
  const tp = topAt(P, px, py, (i) => i.t === 'tape'); if (tp) return flipTape(P, tp);
  if (cfg.tool === 'text' && act === null) return tapText(P, px, py);
  if (cfg.tool === 'lasso') { const it = topAt(P, px, py); if (it) return setSel(P, [it]); }
  if (play) { const s = topAt(P, px, py, (i) => i.ts >= play.a.start && i.ts <= play.a.start + play.a.dur * 1000, 12); if (s) seek((s.ts - play.a.start) / 1000); }
}
function flipTape(P, it) { const items = P.items.map((i) => (i === it ? { ...it, open: !it.open } : i)); setItems(P, items); }

/* ---------- 道具ごとの動き ---------- */
const HOLD = 520;
function strokeAct(P, x, y, e, mk, opt = {}) {
  const pts = [], a = { P, multi: true, hold: 0, snap: null }; let sx, sy, ax = x, ay = y; const al = 1 - cfg.smooth * 0.8, ts = Date.now();
  const add = (px, py, ev) => { const [qx, qy] = toPage(P, px, py); if (sx === undefined) { sx = qx; sy = qy; } else { sx += (qx - sx) * al; sy += (qy - sy) * al; } const n = pts.length; if (n && Math.hypot(sx - pts[n - 3], sy - pts[n - 2]) < 0.6 / Math.max(1, V.z)) return; pts.push(Math.round(sx * 100) / 100, Math.round(sy * 100) / 100, ev.pointerType === 'pen' ? Math.max(0.03, Math.round(ev.pressure * 100) / 100) : 0.5); };
  const sim = e.pointerType !== 'pen'; const wait = () => { clearTimeout(a.hold); if (!opt.nohold) a.hold = setTimeout(() => { if (act !== a || pts.length < 9) return; const s = C.recognize(pts); if (s) { a.snap = s; navigator.vibrate?.(12); wetSoon(); } }, HOLD); };
  add(x, y, e); wait();
  const make = () => ({ ...mk(), t: 's', ts, v: sim ? 1 : undefined, p: pts });
  a.wet = () => { const it = make(); return a.snap ? shaped(it, a.snap) : { ...it, p: pts.slice() }; };
  a.move = (px, py, ev) => {
    if (a.snap) { if (a.snap.kind === 'line') { const [qx, qy] = toPage(P, px, py), s = a.snap.pts[0]; a.snap.pts = [s, C.snapAngle(...s, qx, qy, 3)]; wetSoon(); } return; }
    add(px, py, ev); if (Math.hypot(px - ax, py - ay) > 4) { ax = px; ay = py; wait(); } wetSoon();
  };
  a.up = (px, py, ev) => {
    clearTimeout(a.hold); let it;
    if (!a.snap) { const [qx, qy] = toPage(P, px, py), n = pts.length; if (n > 3 && Math.hypot(qx - pts[n - 3], qy - pts[n - 2]) > 0.5) pts.push(qx, qy, pts[n - 1]); if (opt.auto) a.snap = C.recognize(pts); if (opt.auto && !a.snap && n > 6) toast('形がわからなかったので、手がきのままにしました'); }
    it = make(); commit(P, P.items.concat([a.snap ? shaped(it, a.snap) : it]));
  };
  return a;
}
const shaped = (it, s) => ({ ...it, k: it.k === 'marker' ? 'marker' : 'ball', v: undefined, poly: 1, closed: s.closed ? 1 : undefined, fill: s.closed && cfg.tool === 'shape' && cfg.shape.fill ? 1 : undefined, p: flat(s.pts) });
const ink = (c, P) => (c === '#1f2933' && C.isDark(P) ? '#ffffff' : c); // 黒い紙では黒インクを白にする
const penLook = (P) => ({ k: cfg.pen.k, c: ink(cfg.pen.c, P), w: cfg.pen.ws[cfg.pen.wi], dash: cfg.pen.dash && cfg.pen.k === 'ball' ? 1 : undefined });
function twoPoint(P, x, y, make) { // 始点と終点で決まるもの
  const s = toPage(P, x, y), a = { P }; let q = null; a.wet = () => (q ? make(...s, ...q) : null);
  a.move = (px, py) => { q = toPage(P, px, py); wetSoon(); }; a.up = (px, py) => { q = toPage(P, px, py); if (Math.hypot(q[0] - s[0], q[1] - s[1]) * V.z < 6) return a.tap?.(); commit(P, P.items.concat([make(...s, ...q)])); }; return a;
}
const START = {
  pen: (P, x, y, e) => strokeAct(P, x, y, e, () => penLook(P)),
  marker(P, x, y, e) {
    const m = cfg.marker, look = { t: 's', k: 'marker', c: m.c, w: m.ws[m.wi] };
    return m.straight ? twoPoint(P, x, y, (a, b, c, d) => ({ ...look, ts: Date.now(), poly: 1, p: flat([[a, b], C.snapAngle(a, b, c, d, 6)]) })) : strokeAct(P, x, y, e, () => look);
  },
  shape(P, x, y, e) {
    const k = cfg.shape.kind, look = () => ({ ...penLook(P), k: 'ball' }); if (k === 'auto') return strokeAct(P, x, y, e, look, { auto: true });
    const S = { line: (a, b, c, d) => ({ pts: [[a, b], C.snapAngle(a, b, c, d)] }), arrow: (a, b, c, d) => ({ pts: C.arrowPts(a, b, ...C.snapAngle(a, b, c, d), cfg.pen.ws[cfg.pen.wi]) }), rect: (a, b, c, d) => ({ closed: 1, pts: [[a, b], [c, b], [c, d], [a, d]] }), ellipse: (a, b, c, d) => ({ closed: 1, pts: C.ellipsePts((a + c) / 2, (b + d) / 2, Math.abs(c - a) / 2, Math.abs(d - b) / 2) }), tri: (a, b, c, d) => ({ closed: 1, pts: [[(a + c) / 2, b], [c, d], [a, d]] }) }[k];
    return twoPoint(P, x, y, (...q) => shaped({ ...look(), t: 's', ts: Date.now() }, S(...q)));
  },
  tape(P, x, y) {
    const t = cfg.tape, w = t.ws[t.wi], a = twoPoint(P, x, y, (x0, y0, x1, y1) => { [x1, y1] = C.snapAngle(x0, y0, x1, y1, 7); const l = Math.max(4, Math.hypot(x1 - x0, y1 - y0)); return { t: 'tape', c: t.c, w: l, h: w, x: (x0 + x1) / 2 - l / 2, y: (y0 + y1) / 2 - w / 2, r: Math.atan2(y1 - y0, x1 - x0) }; });
    a.tap = () => { const it = topAt(P, x, y, (i) => i.t === 'tape'); if (it) flipTape(P, it); }; return a;
  },
  eraser(P, x, y) {
    const o = cfg.eraser, r = o.ws[o.wi], b = P.items; let [lx, ly] = toPage(P, x, y); const a = { P, multi: false, er: { x, y, r } };
    const rub = (qx, qy) => {
      let ch = false; const out = [], bs = [];
      for (const it of P.items) {
        if ((o.only && it.k !== 'marker') || it.t === 'img' || (it.t === 'text')) { out.push(it); continue; }
        if (it.t === 'tape') { if (hitItem(it, qx, qy, r * 0.5)) { ch = true; bs.push(bbox(it)); } else out.push(it); continue; }
        const q = C.eraseStroke(it, lx, ly, qx, qy, r); if (!q) out.push(it); else { ch = true; bs.push(bbox(it)); if (o.mode === 'part') out.push(...q); }
      }
      lx = qx; ly = qy; if (ch) { P.items = out; repaint(P, union(bs)); }
    };
    rub(lx, ly); a.move = (px, py) => { a.er.x = px; a.er.y = py; rub(...toPage(P, px, py)); wetSoon(); };
    a.up = () => { if (P.items !== b) { touch(P); push({ P, b, a: P.items }); } }; a.cancel = () => { if (P.items !== b) setItems(P, b); }; return a;
  },
  lasso(P, x, y) {
    const a = { P, loop: [toPage(P, x, y)] }; a.move = (px, py) => { a.loop.push(toPage(P, px, py)); wetSoon(); };
    a.up = (px, py) => {
      if (Math.hypot(px - x, py - y) < 6 && a.loop.length < 12) { const it = topAt(P, px, py, undefined, 10); if (it) setSel(P, [it]); else if (clip) pasteTip(P, px, py); return; }
      const got = P.items.filter((it) => { if (it.t !== 's') return C.inPoly(it.x + it.w / 2, it.y + it.h / 2, a.loop); let n = 0, m = 0; for (let i = 0; i < it.p.length; i += 3) { m++; if (C.inPoly(it.p[i], it.p[i + 1], a.loop)) n++; } return n >= m / 2; });
      if (got.length) setSel(P, got);
    }; return a;
  },
  text(P, x, y) {
    const it = topAt(P, x, y, (i) => i.t === 'text'); if (!it) return { P, move() {}, up: (px, py) => tapText(P, px, py) };
    setSel(P, [it]); const d = dragSel('move', x, y), up = d.up; let far = 0, mv = d.move; d.move = (a, b, e) => { far = Math.max(far, Math.hypot(a - x, b - y)); if (far > 5) mv(a, b, e); }; d.up = (a, b, e) => { if (far > 5) up(a, b, e); else { d.cancel(); setSel(null); startText(P, it); } }; return d;
  },
  laser(P, x, y) {
    const s = []; s.P = P; s.live = true; const add = (a, b) => { const [qx, qy] = toPage(P, a, b); s.push({ x: qx, y: qy, t: performance.now() }); }; add(x, y); laser.push(s);
    const a = { P, multi: true, move(p, q) { add(p, q); wetSoon(); }, up() { s.live = false; wetSoon(); } }; a.cancel = a.up; return a;
  },
};

/* ---------- 選択したものを動かす ---------- */
function setSel(P, items) {
  if (sel?.P.hide) { const o = sel.P; o.hide = null; repaint(o); }
  sel = P && items?.length ? { P, items, b: union(items.map(bbox)), m: null } : null; if (sel) buildSelMenu(); if (E) { place(); wetSoon(); }
}
function handles() {
  const [x0, y0, x1, y1] = sel.b, m = sel.m, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, up = 26 / V.z / (m?.s || 1); let q = [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [cx, y0], [cx, y0 - up]];
  if (m) { const c = Math.cos(m.rot) * m.s, s = Math.sin(m.rot) * m.s; q = q.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s + m.dx, cy + (x - cx) * s + (y - cy) * c + m.dy]); }
  return { box: q.slice(0, 4), top: q[4], rot: q[5] };
}
function grab(px, py, tol) {
  const q = handles(), [x, y] = toPage(sel.P, px, py), t = tol / V.z, near = (p) => Math.hypot(p[0] - x, p[1] - y) < t * 1.2; if (near(q.rot)) return 'rot'; if (near(q.box[2])) return 'size';
  const b = sel.b; return x > b[0] - 4 / V.z && x < b[2] + 4 / V.z && y > b[1] - 4 / V.z && y < b[3] + 4 / V.z ? 'move' : null;
}
function dragSel(how, x, y) {
  const { P, b } = sel, s = toPage(P, x, y), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, set = new Set(sel.items); let on = false; const S = sel;
  const a = { P };
  a.move = (px, py) => {
    if (!on) { if (Math.hypot(px - x, py - y) < 3) return; on = true; P.hide = set; S.m = { s: 1, rot: 0, dx: 0, dy: 0, cx, cy }; repaint(P, [b[0] - 8, b[1] - 8, b[2] + 8, b[3] + 8]); selMenu.hidden = true; }
    const q = toPage(P, px, py);
    if (how === 'move') { S.m.dx = q[0] - s[0]; S.m.dy = q[1] - s[1]; }
    else if (how === 'size') S.m.s = clamp(Math.hypot(q[0] - cx, q[1] - cy) / Math.hypot(s[0] - cx, s[1] - cy), 0.05, 20);
    else { let r = Math.atan2(q[1] - cy, q[0] - cx) - Math.atan2(s[1] - cy, s[0] - cx); const k = Math.round(r / (Math.PI / 4)) * (Math.PI / 4); if (Math.abs(r - k) < 0.06) r = k; S.m.rot = r; }
    wetSoon();
  };
  a.up = (px, py) => {
    if (!on) { const it = S.items[0]; if (S.items.length === 1 && it.t === 'text' && how === 'move') { setSel(null); startText(P, it); } else place(); return; }
    // 別のページの上で離したら、そのページへ移す
    const T = how === 'move' ? pageAt(px, py) : null, m = S.m; P.hide = null;
    if (T && T !== P) {
      const mm = { ...m, dx: m.dx + P.x - T.x, dy: m.dy + P.y - T.y }, moved2 = S.items.map((i) => transformItem(i, mm)); sel = null;
      const b1 = P.items, b2 = T.items; setItems(P, P.items.filter((i) => !set.has(i))); setItems(T, T.items.concat(moved2)); push({ P, b: b1, a: P.items }); push({ P: T, b: b2, a: T.items }); setSel(T, moved2); return;
    }
    replaceSel((i) => transformItem(i, m));
  };
  a.cancel = () => { P.hide = null; S.m = null; if (on) repaint(P, [b[0] - 8, b[1] - 8, b[2] + 8, b[3] + 8]); place(); };
  return a;
}
function replaceSel(fn) { const { P, items } = sel, m = new Map(items.map((i) => [i, fn(i)])); sel = null; commit(P, P.items.map((i) => m.get(i) || i)); setSel(P, items.map((i) => m.get(i))); }
function removeSel() { const { P, items } = sel, s = new Set(items); setSel(null); commit(P, P.items.filter((i) => !s.has(i))); }
const copySel = () => { clip = { items: sel.items, nb: E.book.id }; };
function buildSelMenu() {
  const { P, items } = sel, b = (l, fn, c) => h('button' + (c ? '.' + c : ''), { type: 'button', onclick: run(fn) }, l), one = items.length === 1 && items[0];
  selMenu.replaceChildren(...[
    one && one.t === 'text' && b('編集', () => { setSel(null); startText(P, one); }),
    items.some((i) => i.t !== 'img') && b('色', (e) => pop(e.currentTarget, swatches(PALETTE, null, (c) => { closePop(); replaceSel((i) => (i.t === 'img' ? i : { ...i, c })); }))),
    b('複製', () => { const n = items.map((i) => transformItem(i, { dx: 14, dy: 14 })); setSel(null); commit(P, P.items.concat(n)); setSel(P, n); }),
    b('コピー', () => { copySel(); setSel(null); toast('コピーしました。「選択」の道具で紙を軽くさわると貼れます'); }),
    b('削除', removeSel, 'danger'),
    b('…', (e) => pop(e.currentTarget, menu([
      { label: '切り取り', fn: () => { copySel(); removeSel(); } },
      { label: '太さを太く', fn: () => replaceSel((i) => (i.t === 's' ? { ...i, w: i.w * 1.35 } : i)) }, { label: '太さを細く', fn: () => replaceSel((i) => (i.t === 's' ? { ...i, w: i.w / 1.35 } : i)) }, '-',
      { label: 'いちばん前へ', fn: () => order(1) }, { label: 'いちばん後ろへ', fn: () => order(0) }, '-',
      !items.some((i) => i.t === 'img') && { label: 'マイパーツに登録', icon: 'star', fn: run(async () => { const o = sel.b, l = (await db.get('kv', 'parts'))?.v || []; l.unshift({ id: uid(), items: sel.items.map((i) => ({ ...transformItem(i, { dx: -o[0], dy: -o[1] }), ts: undefined })), w: o[2] - o[0], h: o[3] - o[1] }); await db.put('kv', { id: 'parts', v: l.slice(0, 60) }); toast('登録しました。「＋」からいつでも貼れます'); }) },
    ]))),
  ].filter(Boolean));
}
function order(front) { const { P, items } = sel, s = new Set(items), r = P.items.filter((i) => !s.has(i)), k = P.items.filter((i) => s.has(i)); setSel(null); commit(P, front ? r.concat(k) : k.concat(r)); repaint(P, union(k.map(bbox))); setSel(P, k); }
function pasteTip(P, px, py) { const a = h('span', { style: `position:absolute;left:${px}px;top:${py}px` }); ov.append(a); pop(a, menu([{ label: 'ここに貼る', fn: run(() => paste(P, toPage(P, px, py))) }])); a.remove(); }
async function paste(P = cur(), at) {
  if (!clip) return; let items = clip.items;
  if (clip.nb !== E.book.id) { const m = new Map(); for (const i of items) if (i.blob && !m.has(i.blob)) { const b = await db.get('blobs', i.blob); if (b) { const id = uid(); await db.put('blobs', { ...b, id, nb: E.book.id }); m.set(i.blob, id); } } items = items.filter((i) => !i.blob || m.has(i.blob)).map((i) => (i.blob ? { ...i, blob: m.get(i.blob) } : i)); }
  put(P, items, at);
}
function put(P, items, at) { // まとめて貼って、すぐ動かせるように選んでおく
  if (!items.length) return; const b = union(items.map(bbox)), c = at || center(P), n = items.map((i) => ({ ...transformItem(i, { dx: c[0] - (b[0] + b[2]) / 2, dy: c[1] - (b[1] + b[3]) / 2 }), ts: undefined })); setTool('lasso'); commit(P, P.items.concat(n)); setSel(P, n);
}
const center = (P) => { const [x, y] = toPage(P, W / 2, H / 2); return [clamp(x, P.w * 0.15, P.w * 0.85), clamp(y, P.h * 0.12, P.h * 0.88)]; };

/* ---------- 文字 ---------- */
function tapText(P, px, py, bg) { const it = topAt(P, px, py, (i) => i.t === 'text'); if (it) return startText(P, it); const [x, y] = toPage(P, px, py), t = cfg.text; startText(P, { t: 'text', text: '', x: clamp(x - 6, 0, P.w - 60), y: y - t.size * 0.8, w: Math.max(80, Math.min(260, P.w - x - 10)), h: 0, size: t.size, c: bg ? t.c : ink(t.c, P), b: t.b, r: 0, bg }, true); }
function startText(P, it, isNew) {
  endText(); const ta = h('textarea.ta', { value: it.text, spellcheck: false, 'aria-label': '文字を入力' }), grip = h('span.grip', { title: '幅を変える' }); edit = { P, it, ta, grip, isNew, now: { ...it } };
  if (!isNew) { P.hide = new Set([it]); repaint(P, bbox(it)); }
  ta.addEventListener('input', () => { edit.now.text = ta.value; placeText(); }); ta.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') endText(); });
  grip.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); grip.setPointerCapture(e.pointerId); const x0 = e.clientX, w0 = edit.now.w; grip.onpointermove = (m) => { if (edit) { edit.now.w = Math.max(40, w0 + (m.clientX - x0) / V.z); placeText(); } }; grip.onpointerup = () => { grip.onpointermove = null; ta.focus(); }; });
  ov.append(ta, grip); placeText(); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); syncOpts(); setTimeout(keepText, 350);
}
function keepText() { const vv = window.visualViewport; if (!edit || !vv) return; const b = edit.ta.getBoundingClientRect().bottom, lim = vv.offsetTop + vv.height - 24; if (b > lim) { V.y -= b - lim; const y = V.y; moved(); V.y = y; place(); draw(); } }
window.visualViewport?.addEventListener('resize', () => edit && setTimeout(keepText, 60));
function placeText() {
  const { P, ta, grip, now } = edit, z = V.z, t = C.withTextHeight(now); now.h = t.h; const x = V.x + (P.x + now.x) * z, y = V.y + (P.y + now.y) * z;
  ta.style.cssText = `left:${x}px;top:${y}px;width:${now.w * z}px;height:${t.h * z + 2}px;font:${now.b ? 700 : 400} ${now.size * z}px/${C.TLH} ${C.FONT};padding:${C.TPAD * z}px;color:${now.c};background:${now.bg || (C.isDark(P) ? 'rgba(40,46,54,.9)' : 'rgba(255,255,255,.85)')};transform:rotate(${now.r || 0}rad)`;
  grip.style.transform = `translate(${x + now.w * z - 8}px,${y + (t.h * z) / 2 - 14}px)`;
}
function endText() {
  if (!edit) return; const { P, it, ta, grip, isNew, now } = edit; edit = null; ta.remove(); grip.remove(); P.hide = null; if (!E) return;
  const has = now.text.trim(), n = C.withTextHeight({ ...now, text: now.text.replace(/\s+$/, '') });
  if (isNew) { if (has || now.bg) commit(P, P.items.concat([n])); }
  else if (!has && !now.bg) commit(P, P.items.filter((i) => i !== it));
  else if (['text', 'w', 'size', 'c', 'b', 'bg'].some((k) => n[k] !== it[k])) commit(P, P.items.map((i) => (i === it ? n : i))); else repaint(P, bbox(it));
  syncOpts(); stage.focus({ preventScroll: true });
}

/* ---------- 道具バー ---------- */
function buildTools() {
  toolRow.replaceChildren(...TOOLS.map(([k, l]) => { const b = btn(k, l, () => setTool(k)); b.dataset.k = k; return b; }), h('i.vr'), btn('add', '写真・付せん・スタンプ', (e) => addMenu(e.currentTarget)));
  setTool(cfg.tool in START || cfg.tool === 'hand' ? cfg.tool : 'pen');
}
function setTool(k) { endText(); if (k !== 'lasso') setSel(null); cfg.tool = k; saveCfg(); hover = null; [...toolRow.children].forEach((b) => b.dataset?.k && b.setAttribute('aria-pressed', b.dataset.k === k)); stage.dataset.tool = k; syncOpts(); wetSoon(); }
const swatches = (cols, val, fn) => h('div.sws', {}, cols.map((c) => h('button.sw', { type: 'button', title: c, 'aria-label': '色 ' + c, 'aria-pressed': String(c === val), style: `--c:${c}`, onclick: () => fn(c) })));
function colorRow(o, apply) {
  return h('div.sws', {}, o.cols.map((c, i) => h('button.sw', { type: 'button', 'aria-label': '色 ' + c, title: c === o.c ? 'もう一度おすと色を変えられます' : c, 'aria-pressed': String(c === o.c), style: `--c:${c}`, onclick: (e) => { if (c !== o.c) { o.c = c; apply(); return; } colorPop(e.currentTarget, c, (n) => { o.cols[i] = o.c = n; apply(); }); } })));
}
function colorPop(a, c, fn) { const i = h('input', { type: 'color', value: c, 'aria-label': '自由に選ぶ', onchange: () => { closePop(); fn(i.value); } }); pop(a, h('div.cpop', {}, h('b', {}, 'この色を変える'), swatches(PALETTE, c, (n) => { closePop(); fn(n); }), h('label.free', {}, i, '自由に選ぶ'))); }
function widths(o, min, max, st) {
  return h('div.wds', {}, o.ws.map((w, i) => h('button.wd', { type: 'button', 'aria-label': `太さ ${w}`, title: i === o.wi ? 'もう一度おすと太さを変えられます' : `太さ ${w}`, 'aria-pressed': String(i === o.wi), onclick: (e) => {
    if (i !== o.wi) { o.wi = i; saveCfg(); syncOpts(); return; } const n = h('output', {}, w + ''), dot = e.currentTarget.firstChild;
    pop(e.currentTarget, h('div.cpop', {}, h('b', {}, '太さ ', n), h('input', { type: 'range', min, max, step: st, value: w, 'aria-label': '太さ', oninput: (v) => { o.ws[i] = +v.target.value; n.textContent = o.ws[i]; dot.style.setProperty('--d', dotD(o.ws[i], max)); saveCfg(); } })));
  } }, h('i', { style: `--d:${dotD(w, max)}` }))));
}
const dotD = (w, max) => Math.round(4 + 16 * Math.sqrt(w / max)) + 'px';
const toggle = (l, v, fn) => h('button.tg', { type: 'button', 'aria-pressed': String(!!v), onclick: () => { fn(); saveCfg(); syncOpts(); } }, l);
function syncOpts() {
  const t = cfg.tool, p = cfg.pen, m = cfg.marker, e = cfg.eraser, ap = () => { saveCfg(); syncOpts(); }; let r = [];
  const hint = (s) => h('span.hint', {}, s);
  if (t === 'pen') r = [seg([['ball', 'ボールペン'], ['fountain', '万年筆'], ['brush', '筆']], p.k, (v) => { p.k = v; ap(); }), widths(p, 0.4, 12, 0.2), colorRow(p, ap), p.k === 'ball' && toggle('点線', p.dash, () => (p.dash = !p.dash))];
  else if (t === 'marker') r = [widths(m, 4, 40, 1), colorRow(m, ap), toggle('まっすぐ', m.straight, () => (m.straight = !m.straight))];
  else if (t === 'eraser') r = [seg([['part', 'こすった所だけ'], ['line', '線ごと']], e.mode, (v) => { e.mode = v; saveCfg(); }), widths(e, 2, 50, 1), toggle('マーカーだけ', e.only, () => (e.only = !e.only)), h('button.tg', { type: 'button', onclick: run(async () => { const P = cur(); if (P.items.length && await confirmBox('ページの書きこみを消しますか？', 'このページに書いたもの・貼ったものを全部消します（「元に戻す」で戻せます）。', '全部消す')) commit(P, []); }) }, 'ページを全部消す')];
  else if (t === 'shape') r = [h('button.tg', { type: 'button', onclick: (x) => pop(x.currentTarget, menu(SHAPES.map(([k, l]) => ({ label: l, on: cfg.shape.kind === k, fn: () => { cfg.shape.kind = k; ap(); } })))) }, SHAPES.find((s) => s[0] === cfg.shape.kind)[1] + ' ▾'), widths(p, 0.4, 12, 0.2), colorRow(p, ap), toggle('ぬる', cfg.shape.fill, () => (cfg.shape.fill = !cfg.shape.fill))];
  else if (t === 'tape') r = [widths(cfg.tape, 8, 60, 1), swatches(['#f2a65a', '#e87a90', '#6fb3e0', '#7fc48a', '#7c8794'], cfg.tape.c, (c) => { cfg.tape.c = c; ap(); }), hint('なぞって隠す・さわるとめくれる'), h('button.tg', { type: 'button', onclick: () => { const l = E.list.flatMap((P) => P.items).filter((i) => i.t === 'tape'), o = !l.some((i) => i.open); if (!l.length) return toast('まだテープがありません'); E.list.forEach((P) => P.items.some((i) => i.t === 'tape') && setItems(P, P.items.map((i) => (i.t === 'tape' ? { ...i, open: o } : i)))); } }, '全部めくる／戻す')];
  else if (t === 'text') {
    const o = edit ? edit.now : cfg.text, set = (k, v) => { cfg.text[k] = v; if (edit) { edit.now[k] = v; placeText(); edit.ta.focus(); } ap(); };
    r = [h('div.stp', {}, h('button', { type: 'button', 'aria-label': '小さく', onclick: () => set('size', Math.max(6, Math.round(o.size) - 2)) }, 'A−'), h('span', {}, Math.round(o.size) + ''), h('button', { type: 'button', 'aria-label': '大きく', onclick: () => set('size', Math.min(120, Math.round(o.size) + 2)) }, 'A＋')), toggle('太字', o.b, () => set('b', !o.b)), swatches(PALETTE.slice(0, 12), o.c, (c) => set('c', c)), !edit && hint('紙をさわると入力')];
  } else if (t === 'lasso') r = [hint('囲むか、さわって選ぶ'), h('button.tg', { type: 'button', onclick: () => { const P = cur(); P.items.length ? setSel(P, P.items) : toast('このページにはまだ何もありません'); } }, 'ページ全部'), clip && h('button.tg', { type: 'button', onclick: run(() => paste()) }, '貼る')];
  else if (t === 'laser') r = [hint('書いた線がすぐ消えます。説明や発表に')];
  else r = [hint('書きこまずに読めます。暗記テープはさわるとめくれます')];
  opts.replaceChildren(...r.filter(Boolean));
}
opts.addEventListener('pointerdown', (e) => { if (edit && e.target.closest('button')) e.preventDefault(); });

/* ---------- 追加メニュー（写真・付せん・スタンプ・パーツ） ---------- */
async function addMenu(a) {
  const parts = (await db.get('kv', 'parts'))?.v || [];
  const st = (l, fn) => h('button', { type: 'button', 'aria-label': 'スタンプ ' + l, onclick: () => { closePop(); fn(); } }, l);
  const tx = (l, size, c, o) => () => { const t = C.withTextHeight({ t: 'text', text: l, x: 0, y: 0, w: size * ([...l].length + 0.6) + 14, h: 0, size, c, b: true, r: 0, ...o }); put(cur(), [t]); };
  pop(a, h('div.addm', {},
    menu([{ icon: 'img', label: '写真・画像をえらぶ', fn: run(async () => insertImages(await pick('image/*', true))) }]),
    h('b', {}, '付せん'), h('div.notes', {}, NOTES.map((c) => h('button', { type: 'button', 'aria-label': '付せん', style: `background:${c}`, onclick: () => { closePop(); const P = cur(), [x, y] = center(P); setTool('text'); startText(P, { t: 'text', text: '', x: x - 75, y: y - 50, w: 150, h: 100, minH: 100, size: 14, c: '#1f2933', b: false, r: 0, bg: c }, true); } }))),
    h('b', {}, 'スタンプ'), h('div.stamps', {}, h('button.hana', { type: 'button', onclick: () => { closePop(); put(cur(), C.hanamaru(0, 0, 46)); } }, '花丸'), ...['⭐️', '👍', '❗️', '❓', '✅', '💮', '📌', '❤️'].map((s) => st(s, tx(s, 34, '#1f2933'))), ...['済', '見ました', 'よくできました', '重要'].map((s) => st(s, tx(s, 20, '#e03131')))),
    parts.length ? [h('b', {}, 'マイパーツ'), h('div.parts', {}, parts.map((p) => { const c = h('canvas', { width: 112, height: 112 }), x = c.getContext('2d'), k = Math.min(100 / p.w, 100 / p.h, 3); x.translate(56 - (p.w * k) / 2, 56 - (p.h * k) / 2); x.scale(k, k); p.items.forEach((i) => drawItem(x, i, { img: () => null })); return h('div', {}, h('button', { type: 'button', 'aria-label': 'パーツを貼る', onclick: () => { closePop(); put(cur(), p.items); } }, c), h('button.x', { type: 'button', 'aria-label': 'パーツを消す', onclick: run(async (e) => { const el = e.currentTarget.parentNode; await db.put('kv', { id: 'parts', v: ((await db.get('kv', 'parts'))?.v || []).filter((q) => q.id !== p.id) }); el.remove(); }) }, '×')); }))] : h('p.hint', {}, '「選択」で囲んで「…」からマイパーツに登録できます')));
}
async function insertImages(files) {
  const P = cur(), items = []; for (const [n, f] of files.entries()) { const s = await C.shrinkImage(f), k = Math.min((P.w * 0.6) / s.w, (P.h * 0.5) / s.h, 1.2), blob = await C.putBlob(E.book.id, s.blob); await C.loadImage(blob); items.push({ t: 'img', blob, x: n * 18, y: n * 18, w: s.w * k, h: s.h * k, r: 0 }); }
  put(P, items);
}
addEventListener('paste', run(async (e) => { if (!E || edit || document.querySelector('dialog[open]')) return; const f = [...(e.clipboardData?.files || [])].filter((x) => x.type.startsWith('image/')); if (f.length) return insertImages(f); if (clip) return paste(); const t = e.clipboardData?.getData('text'); if (t) put(cur(), [C.withTextHeight({ t: 'text', text: t.slice(0, 5000), x: 0, y: 0, w: 320, h: 0, size: cfg.text.size, c: cfg.text.c, b: false, r: 0 })]); }));
stage.addEventListener('dragover', (e) => e.preventDefault()); stage.addEventListener('drop', run(async (e) => { e.preventDefault(); e.stopPropagation(); const f = [...e.dataTransfer.files]; if (f.length && f.every((x) => x.type.startsWith('image/'))) await insertImages(f); else if (f.length) await insertFiles(f, E.list.indexOf(cur()) + 1); }));

/* ---------- ページ ---------- */
function addPage(at, tpl) { const o = E.list[Math.max(0, at - 1)], p = { ...C.newPage(E.book.id), w: o.w, h: o.h, tpl: tpl || (o.bg ? 'blank' : o.tpl), paper: o.bg ? 'white' : o.paper }; insertPages([p], at); }
function insertPages(ps, at) { endText(); ps.forEach(touch); commitList([...E.list.slice(0, at), ...ps, ...E.list.slice(at)]); goPage(at); }
async function insertFiles(files, at) { if (!files.length) return; const b = busy('読みこみ中…'); let ps; try { ps = await filesToPages(E.book.id, files, b.set); } finally { b.end(); } insertPages(ps, at); toast(`${ps.length}ページ追加しました`); }
function delPage(P) { if (E.list.length < 2) return toast('最後の1ページは削除できません'); endText(); setSel(null); evict(P); commitList(E.list.filter((q) => q !== P)); toast('ページを削除しました', ['元に戻す', () => step(undo, redo)]); }
function movePage(P, to) { const l = E.list.filter((q) => q !== P); l.splice(clamp(to, 0, l.length), 0, P); commitList(l); }
const pageMenu = (P) => { const i = E.list.indexOf(P); return menu([
  { label: 'この後に白いページを追加', icon: 'add', fn: () => addPage(i + 1) }, { label: 'この後にPDF・写真を追加', icon: 'file', fn: run(async () => insertFiles(await pick('application/pdf,image/*', true), i + 1)) },
  { label: 'ページを複製', icon: 'pages', fn: () => insertPages([{ ...C.pageRec(P), id: uid(), mark: false }], i + 1) }, !P.bg && { label: '用紙を変える', icon: 'note', fn: run(() => paperBox(P)) }, '-',
  i > 0 && { label: '前へ移動', fn: () => movePage(P, i - 1) }, i < E.list.length - 1 && { label: '後ろへ移動', fn: () => movePage(P, i + 1) },
  { label: '番号を決めて移動', fn: run(async () => { const n = parseInt(await promptBox(`何ページ目に移動しますか？（1〜${E.list.length}）`, String(i + 1), '移動') || '', 10); if (n) movePage(P, n - 1); }) }, '-',
  { label: 'ページを削除', icon: 'trash', danger: true, fn: () => delPage(P) }]); };
export function paperPicker(v, size = 'a4', onpick) {
  const [, w, ht] = C.SIZES[size] || C.SIZES.a4, g = h('div.tpls'), draw1 = () => { g.replaceChildren(...Object.entries(C.TEMPLATES).map(([k, l]) => { const s = 0.17, c = h('canvas', { width: w * s * 2, height: ht * s * 2 }), x = c.getContext('2d'); x.scale(s * 2, s * 2); C.drawPaper(x, { w, h: ht, tpl: 'blank', paper: v.paper }); for (const o of C.templatePaths(k, w, ht, v.paper)) { x.strokeStyle = o.stroke; x.lineWidth = o.w * 3.2; x.lineCap = o.cap || 'butt'; x.stroke(new Path2D(o.d)); } return h('button', { type: 'button', 'aria-pressed': String(v.tpl === k), onclick: () => { v.tpl = k; draw1(); onpick?.(); } }, c, h('span', {}, l)); })); };
  draw1(); return h('div', {}, h('div.papers', {}, Object.entries(C.PAPERS).map(([k, [l, c]]) => h('button.sw', { type: 'button', title: l, 'aria-label': `紙の色 ${l}`, 'aria-pressed': String(v.paper === k), style: `--c:${c}`, onclick: (e) => { v.paper = k; [...e.currentTarget.parentNode.children].forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); draw1(); } }))), g);
}
async function paperBox(P) {
  const v = { tpl: P.tpl, paper: P.paper }, all = h('input', { type: 'checkbox' });
  if (!(await dialog('用紙を変える', h('div', {}, paperPicker(v), h('label.chk', {}, all, 'これから足すページの初めの用紙にもする')), { wide: true, ok: '変える' }))) return; commitMeta(P, v); if (all.checked) { Object.assign(E.book, v); touch(null); }
}
async function jumpBox() { const n = parseInt(await promptBox(`何ページへ移動しますか？（1〜${E.list.length}）`, String(E.list.indexOf(cur()) + 1), '移動') || '', 10); if (n) goPage(clamp(n, 1, E.list.length) - 1); }
async function rename() { const t = await promptBox('ノートの名前', E.book.title); if (t) { E.book.title = titleB.textContent = t; touch(null); } }
let panelIdx = -1, only = false, io;
function togglePanel() { panel.hidden = !panel.hidden; root.classList.toggle('withpanel', !panel.hidden); renderPanel(); }
function renderPanel() {
  if (!E || panel.hidden) return; io?.disconnect(); const top = panel.querySelector('.pgs')?.scrollTop || 0, ed = E;
  io = new IntersectionObserver((es) => es.forEach(async (x) => { if (!x.isIntersecting) return; const P = E?.list.find((p) => p.id === x.target.dataset.id), box = x.target.querySelector('.th'); if (!P) return; if (!P.th) P.th = await C.pageCanvas(P, 220 / P.w).catch(() => null); if (E === ed && P.th && box.firstChild !== P.th) box.replaceChildren(P.th); }), { root: panel, rootMargin: '200px' });
  const c = cur(), l = E.list.map((P, i) => [P, i]).filter(([P]) => !only || P.mark);
  panel.replaceChildren(h('div.phead', {}, seg([['all', 'すべて'], ['mark', 'しおり']], only ? 'mark' : 'all', (v) => { only = v === 'mark'; renderPanel(); }), btn('close', 'とじる', togglePanel)),
    h('div.pgs', {}, l.length ? l.map(([P, i]) => { const e = h('div.pg' + (P === c ? '.on' : ''), {}, h('button.th', { type: 'button', 'aria-label': `${i + 1}ページへ`, style: `aspect-ratio:${P.w}/${P.h}`, onclick: () => { goPage(i); if (innerWidth < 700) togglePanel(); } }), h('div.pf', {}, h('span', {}, P.mark ? icon('mark') : '', `${i + 1}`), btn('more', `${i + 1}ページのメニュー`, (ev) => pop(ev.currentTarget, pageMenu(P))))); e.dataset.id = P.id; io.observe(e); return e; }) : h('p.hint', {}, 'しおりをつけたページがここに並びます')));
  panel.querySelector('.pgs').scrollTop = top;
}

/* ---------- 上のメニュー ---------- */
const shareMenu = (a) => pop(a, menu([
  { icon: 'file', label: '全ページをPDFに', fn: run(() => exportPdf(E.list, E.book.title)) }, { icon: 'file', label: 'このページだけPDFに', fn: run(() => exportPdf([cur()], `${E.book.title} p${E.list.indexOf(cur()) + 1}`)) }, { icon: 'img', label: 'このページを画像に', fn: run(() => exportPng(cur(), `${E.book.title} p${E.list.indexOf(cur()) + 1}`)) }, '-',
  { icon: 'book', label: '控えのファイルを作る', fn: run(async () => { await save(); await backup([E.book], E.book.title); }) }]));
const moreMenu = (a) => pop(a, menu([
  { icon: 'add', label: 'この後にページを追加', fn: () => addPage(E.list.indexOf(cur()) + 1) }, { icon: 'file', label: 'この後にPDF・写真を追加', fn: run(async () => { const i = E.list.indexOf(cur()) + 1; await insertFiles(await pick('application/pdf,image/*', true), i); }) },
  !cur().bg && { icon: 'note', label: 'このページの用紙を変える', fn: run(() => paperBox(cur())) }, { icon: 'trash', label: 'このページを削除', danger: true, fn: () => delPage(cur()) }, '-',
  E.book.audios.length && { icon: 'play', label: `録音を聞く（${E.book.audios.length}件）`, fn: () => recMenu(a) },
  { icon: 'search', label: '画面の幅に合わせる', fn: () => { const i = E.list.indexOf(cur()); V.z = fitZ(); goPage(i); } }, document.fullscreenEnabled && { icon: 'laser', label: document.fullscreenElement ? '全画面をやめる' : '全画面にする', fn: run(() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())) }, { icon: 'gear', label: '書きごこちの設定', fn: run(settings) }]));
export async function settings() {
  const sm = h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: cfg.smooth, 'aria-label': '手ぶれ補正', oninput: () => { cfg.smooth = +sm.value; saveCfg(); } });
  await dialog('設定', h('div.sets', {}, h('b', {}, '指で書く'), seg([['auto', '自動'], ['on', '指でも書く'], ['off', '指は動かすだけ']], cfg.finger, (v) => { cfg.finger = v; saveCfg(); }), h('p.hint', {}, '「自動」は、ペンを一度使うと指が「紙を動かす」専用になります。'), h('b', {}, '手ぶれ補正'), h('div.rng', {}, h('span', {}, '弱い'), sm, h('span', {}, '強い')),
    h('b', {}, 'マイクのボタンをおしたとき'), seg([['text', '文字にする'], ['both', '文字＋録音'], ['audio', '録音だけ']], voiceMode(), (v) => { cfg.voice = v; saveCfg(); }), h('p.hint', {}, 'iPad・iPhone・Androidでは、「文字＋録音」にすると文字にならないことがあります。そのときは「文字にする」を選んでください。'),
    h('b', {}, '覚えておくと便利'), h('ul', {}, ...['書いた線の終わりで、離さずに少し止まると、直線・丸・四角などにきれいに整います', '2本指で軽くたたくと「元に戻す」、3本指で「やり直す」', '2本指でつまむと拡大・縮小', '色や太さは、選んでいるものをもう一度おすと変えられます'].map((t) => h('li', {}, t)))), { ok: 'とじる', cancel: null });
}

/* ---------- 音声入力（話した言葉をその場で文字にする） ---------- */
const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition, DRAFT = 'sarasara-voice';
const mobile = /Android|iPad|iPhone/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
const voiceMode = () => (cfg.voice === 'auto' ? (mobile ? 'text' : 'both') : cfg.voice); // スマホ類はマイクを同時に2つ使えないことがある
const period = (t) => (t && !/[。、．，.!?！？\s]$/.test(t) ? t + '。' : t);
async function startVoice() {
  if (voice || rec) return; endText(); stopPlay(); const mode = voiceMode(); if (mode === 'audio') return startRec();
  if (!SR()) return typeVoice('このブラウザは、自動の文字起こしに対応していません。');
  if (!cfg.voiceOk) {
    if (!(await dialog('話した言葉を文字にします', h('div', {}, h('p', {}, 'マイクのボタンをおして話すと、その場で文字になります。もう一度おすと、ノートに文字が入ります。'), h('p', {}, '文字にするために、声がブラウザの会社（GoogleやAppleなど）へ送られることがあります。児童の名前や個人情報を話すときは気をつけてください。')), { ok: 'はじめる' }))) return;
    cfg.voiceOk = true; saveCfg(); if (!E || voice) return;
  }
  voice = { base: '', fin: '', mid: '', start: Date.now(), quick: 0, bk: E.book.id }; drawVoice(); listen(voice); if (!voice) return;
  const v = voice; v.iv = setInterval(() => { if (!rec) recB.dataset.t = mmss((Date.now() - v.start) / 1000); }, 500); recB.dataset.t = '0:00'; syncTop();
  if (mode === 'both') await startRec().catch(() => toast('録音はできませんが、文字起こしは続けます'));
  if (voice !== v) stopRec();
}
function listen(v) {
  const sr = new (SR())(); let t0 = Date.now(), bad = ''; v.sr = sr; sr.lang = 'ja-JP'; sr.interimResults = true; sr.continuous = !/Android/.test(navigator.userAgent); // Androidは続けて聞くと同じ言葉が重なる
  sr.onresult = (e) => { if (v.sr !== sr) return; let f = '', m = ''; for (const x of e.results) { const t = x[0].transcript.trim(); if (x.isFinal) f += period(t); else m += t; } v.fin = f; v.mid = m; v.quick = 0; if (voice === v) { drawVoice(); keepDraft(v); } };
  sr.onerror = (e) => { bad = e.error; };
  sr.onend = () => {
    v.base += v.fin + v.mid; v.fin = v.mid = ''; v.sr = null; if (v.ending) return v.ending(); if (voice !== v) return;
    if (['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(bad)) return typeVoice(bad === 'audio-capture' ? 'マイクが見つかりませんでした。' : '自動の文字起こしを使えませんでした。マイクの許可を確かめてください（ホーム画面のアプリでは使えないことがあります）。');
    v.quick = Date.now() - t0 < 700 || bad === 'network' ? v.quick + 1 : 0;
    if (v.quick > 4) return typeVoice(bad === 'network' ? '電波が届かず、文字にできませんでした。' : '文字起こしが止まってしまいました。');
    drawVoice(); setTimeout(() => voice === v && !v.sr && !v.ending && !v.typing && listen(v), 150 + v.quick * 500); // 黙っていると自動で止まるので、つなぎ直す
  };
  try { sr.start(); } catch { v.sr = null; typeVoice('自動の文字起こしを始められませんでした。'); }
}
const voiceText = (v) => (v.typing ? v.ta.value : v.base + v.fin + v.mid).trim();
const keepDraft = (v) => { try { localStorage.setItem(DRAFT, JSON.stringify({ b: v.bk, t: voiceText(v) })); } catch { /* 控えなしでも続ける */ } };
function vButtons(v) {
  return h('div.vbtn', {}, h('button.tg', { type: 'button', onclick: run(async () => { const t = voiceText(v); if (!t) return toast('まだ文字がありません'); await navigator.clipboard.writeText(t); toast('コピーしました'); }) }, 'コピー'),
    h('button.tg', { type: 'button', onclick: run(async () => { if (voiceText(v) && !(await confirmBox('文字を捨てますか？', '文字にした内容は、ノートに入らずに消えます。', '捨てる'))) return; if (voice === v) endVoice(); }) }, 'やめる'),
    h('button.main', { type: 'button', onclick: run(() => finishVoice()) }, 'ノートに入れる'));
}
function drawVoice() {
  const v = voice; if (!v || v.typing) return;
  if (!v.live) { v.live = h('div.vlive', { 'aria-live': 'off' }); vpanel.replaceChildren(h('div.vhead', {}, h('i.dot'), v.st = h('span', { role: 'status' })), v.live, vButtons(v)); vpanel.hidden = false; }
  v.st.textContent = v.ending ? '仕上げています…' : '聞いています。書きながらでも使えます'; const t = v.base + v.fin;
  v.live.replaceChildren(t || v.mid ? t : h('span.hint', {}, '話しかけてください'), h('em', {}, v.mid)); v.live.scrollTop = 1e6;
}
function typeVoice(why) { // 自動でできない端末：キーボードの音声入力で代わりをする
  const v = voice || (voice = { base: '', fin: '', mid: '', start: Date.now(), bk: E.book.id }), t = voiceText(v); v.typing = true; clearInterval(v.iv); if (!rec) recB.removeAttribute('data-t');
  const sr = v.sr; v.sr = null; if (sr) { sr.onend = sr.onresult = sr.onerror = null; try { sr.abort(); } catch { /* 止まっている */ } }
  v.ta = h('textarea', { value: t, rows: 3, 'aria-label': '音声入力の文字', placeholder: 'ここをさわって、キーボードのマイクで話す', oninput: () => keepDraft(v) });
  vpanel.replaceChildren(h('p.hint', {}, why + 'かわりに、下のらんをさわり、キーボードのマイクのボタンをおして話してください。'), v.ta, vButtons(v)); vpanel.hidden = false; syncTop(); v.ta.focus();
}
function endVoice() { const v = voice; if (!v) return; voice = null; clearInterval(v.iv); const sr = v.sr; if (sr) { sr.onend = sr.onresult = sr.onerror = null; try { sr.abort(); } catch { /* 止まっている */ } } vpanel.hidden = true; vpanel.replaceChildren(); recB.removeAttribute('data-t'); localStorage.removeItem(DRAFT); if (rec) stopRec(); syncTop(); }
async function finishVoice() {
  const v = voice; if (!v || v.ending) return;
  if (v.sr) { await new Promise((ok) => { v.ending = ok; drawVoice(); setTimeout(ok, 1500); try { v.sr.stop(); } catch { ok(); } }); if (voice !== v) return; } // 最後の言葉が確定するまで少し待つ
  if (!voiceText(v)) toast('言葉を聞き取れませんでした'); flushVoice();
}
function flushVoice() { const v = voice; if (!v) return; const t = voiceText(v); if (t) placeSpeech(t); endVoice(); }
function rescueVoice() { let d; try { d = JSON.parse(localStorage.getItem(DRAFT)); } catch { /* なし */ } if (d?.t && d.b === E.book.id) { localStorage.removeItem(DRAFT); placeSpeech(d.t); toast('前回とちゅうだった文字起こしを、ノートに入れました'); } }
function placeSpeech(text) { // 書いたものの下に入れる。入りきらない分は次のページへ
  endText(); setSel(null); const P = cur(), size = 14, lh = size * C.TLH, pad = C.TPAD * 2, at = E.list.indexOf(P);
  const mk = (t, q, y) => C.withTextHeight({ t: 'text', text: t, x: 32, y, w: q.w - 64, h: 0, size, c: ink('#1f2933', q), b: false, r: 0 });
  if (P.bg) { const w = Math.min(280, P.w - 40), c = center(P), n = C.withTextHeight({ t: 'text', text, x: 0, y: 0, w, h: 0, size: 12, c: '#1f2933', b: false, r: 0, bg: NOTES[0] }); if (n.h < P.h * 0.4) { n.x = clamp(c[0] - w / 2, 8, P.w - w - 8); n.y = clamp(c[1] - n.h / 2, 8, P.h - n.h - 8); commit(P, P.items.concat([n])); setSel(P, [n]); return; } } // PDFの上には付せんで
  const take = (t, q, y) => { const room = Math.floor((q.h - 28 - y - pad) / lh); if (room < 1) return ['', t]; const ls = C.textLines(mk(t, q, y)); if (ls.length <= room) return [t, '']; let i = 0; for (const l of ls.slice(0, room)) { i += l.length; if (t[i] === '\n') i++; } return [t.slice(0, i), t.slice(i)]; };
  let y = P.items.length ? Math.max(...P.items.map((i) => bbox(i)[3])) + 12 : 52, a = '', left = text, first = null; if (!P.bg) [a, left] = take(text, P, Math.max(52, y));
  if (a.trim()) { first = mk(a.trimEnd(), P, Math.max(52, y)); commit(P, P.items.concat([first])); }
  const ps = []; while (left.trim()) { const q = { ...C.newPage(E.book.id), w: P.w, h: P.h, tpl: P.bg ? 'blank' : P.tpl, paper: P.bg ? 'white' : P.paper }; const [b, rest] = take(left, q, 52); if (!b) break; q.items = [mk(b.trimEnd(), q, 52)]; ps.push(q); left = rest; }
  if (ps.length) insertPages(ps, at + 1); const T = first ? P : ps[0], it = first || ps[0]?.items[0]; if (!T) return;
  if (first && ps.length) goPage(at); const sy = V.y + (T.y + it.y) * V.z; if (sy < 0 || sy + Math.min(it.h * V.z, H * 0.5) > H) { V.y -= sy - H * 0.25; moved(); } setSel(T, [it]);
}

/* ---------- 録音 ---------- */
const recMenu = (a) => pop(a, menu(E.book.audios.map((x, i) => ({ icon: 'play', label: `${x.name || '録音 ' + (i + 1)}（${mmss(x.dur)}）`, fn: run(() => startPlay(x)) }))));
async function startRec() {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('この端末では録音できません'); stopPlay(); let s;
  try { s = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { throw new Error('マイクを使えませんでした。設定でマイクを許可してください'); }
  if (!E) return s.getTracks().forEach((t) => t.stop());
  const m = new MediaRecorder(s), ch = [], r = { m, s, start: Date.now(), bk: E.book }; m.ondataavailable = (e) => e.data.size && ch.push(e.data);
  r.done = new Promise((ok) => (m.onstop = async () => { clearInterval(r.iv); s.getTracks().forEach((t) => t.stop()); rec = null; try { const id = uid(); if (ch.length) { await C.putBlob(r.bk.id, new Blob(ch, { type: m.mimeType || 'audio/mp4' }), id); r.bk.audios.push({ id, blob: id, start: r.start, dur: (Date.now() - r.start) / 1000 }); bookDirty = true; await db.put('books', r.bk); toast('録音を保存しました。右上の「…」から聞けます'); } } catch { toast('録音を保存できませんでした'); } recB.removeAttribute('data-t'); if (E) syncTop(); ok(); }));
  s.getAudioTracks()[0].onended = () => m.state !== 'inactive' && m.stop();
  m.start(2000); rec = r; r.iv = setInterval(() => (recB.dataset.t = mmss((Date.now() - r.start) / 1000)), 500); recB.dataset.t = '0:00'; syncTop(); if (!voice) toast('録音中です。もう一度マイクをおすと止まります');
}
function stopRec() { const r = rec; if (!r) return; if (r.m.state !== 'inactive') r.m.stop(); return r.done; }
async function startPlay(a) {
  stopPlay(); const b = await db.get('blobs', a.blob); if (!b || !E) return toast('録音が見つかりません'); const el = new Audio(URL.createObjectURL(new Blob([b.buf], { type: b.type }))); play = { a, el, now: a.start };
  const pB = btn('pause', '再生・一時停止', () => (el.paused ? el.play() : el.pause())), rg = h('input', { type: 'range', min: 0, max: a.dur, step: 0.1, value: 0, 'aria-label': '再生位置', oninput: () => seek(+rg.value) }), tm = h('span.tm'), sp = h('button.tg', { type: 'button', title: '速さ', onclick: () => { el.playbackRate = { 1: 1.5, 1.5: 2, 2: 0.75, 0.75: 1 }[el.playbackRate] || 1; sp.textContent = `${el.playbackRate}倍`; } }, '1倍');
  play.ui = () => { rg.value = el.currentTime; tm.textContent = `${mmss(el.currentTime)} / ${mmss(a.dur)}`; pB.replaceChildren(icon(el.paused ? 'play' : 'pause')); };
  player.replaceChildren(pB, rg, tm, sp, btn('trash', 'この録音を削除', run(async () => { el.pause(); if (!(await confirmBox('録音を削除しますか？', '書いた文字は残ります。録音は元に戻せません。', '削除'))) return; stopPlay(); E.book.audios = E.book.audios.filter((x) => x !== a); await db.delMany('blobs', [a.blob]); touch(null); })), btn('close', 'とじる', stopPlay)); player.hidden = false;
  el.onplay = el.onpause = play.ui; el.onended = () => play && sync(a.dur); play.iv = setInterval(() => { if (!el.paused) sync(el.currentTime); }, 120); E.list.forEach((P) => P.cv && repaint(P)); play.ui(); await el.play().catch(() => toast('▶ をおすと再生します'));
}
function sync(t) { const o = play.now, n = play.a.start + t * 1000; play.now = n; play.ui(); for (const P of E.list) { if (!P.cv) continue; const ch = P.items.filter((i) => dimmed(i, o) !== dimmed(i, n)); if (ch.length) repaint(P, union(ch.map(bbox))); } }
function seek(t) { if (!play) return; play.el.currentTime = t; sync(t); }
function stopPlay() { if (!play) return; clearInterval(play.iv); play.el.pause(); URL.revokeObjectURL(play.el.src); play = null; player.hidden = true; if (E) E.list.forEach((P) => P.cv && repaint(P)); }

/* ---------- キーボード ---------- */
addEventListener('keydown', (e) => {
  if (!E || edit || document.querySelector('dialog[open]') || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), no = () => e.preventDefault();
  if (c && k === 'z') { no(); e.shiftKey ? step(redo, undo) : step(undo, redo); } else if (c && k === 'y') { no(); step(redo, undo); }
  else if (c && k === 'c' && sel) { no(); copySel(); toast('コピーしました'); } else if (c && k === 'x' && sel) { no(); copySel(); removeSel(); } else if (c && k === 'd' && sel) { no(); selMenu.querySelectorAll('button').forEach((b) => b.textContent === '複製' && b.click()); } else if (c && k === 'a') { no(); setTool('lasso'); const P = cur(); P.items.length && setSel(P, P.items); }
  else if (c && (k === '=' || k === '+' || k === ';')) { no(); zoomAt(V.z * 1.2); } else if (c && k === '-') { no(); zoomAt(V.z / 1.2); } else if (c) return;
  else if ((k === 'delete' || k === 'backspace') && sel) { no(); removeSel(); } else if (k === 'escape') { setSel(null); closePop(); } else if (k === ' ' && e.target.tagName !== 'BUTTON') { no(); space = true; }
  else if (k === 'pagedown' || k === 'arrowright') { no(); goPage(Math.min(E.list.length - 1, E.list.indexOf(cur()) + 1)); } else if (k === 'pageup' || k === 'arrowleft') { no(); goPage(Math.max(0, E.list.indexOf(cur()) - 1)); }
  else if (k === 'arrowdown' || k === 'arrowup') { no(); V.y += k === 'arrowup' ? 80 : -80; moved(); }
  else { const t = { p: 'pen', h: 'marker', e: 'eraser', s: 'shape', l: 'lasso', t: 'text', m: 'tape', r: 'laser', v: 'hand' }[k]; if (t) { no(); setTool(t); } }
});
addEventListener('keyup', (e) => { if (e.key === ' ') space = false; }); addEventListener('blur', () => (space = false));
