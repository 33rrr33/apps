/* 体育ボード：操作・保存・見せるモード */
'use strict';
const $ = id => document.getElementById(id);
const board = $('board'), gBg = $('bg'), gIt = $('items'), gOv = $('over');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---- 保存場所（この端末のブラウザの中） ---- */
const KEY = 'pe-board/boards', DRAFT = 'pe-board/draft', PIC = 'pe-board/img/';
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const boards = () => { const a = get(KEY, []); return Array.isArray(a) ? a.map(clean).filter(Boolean) : []; };

/* 読みこんだデータを確かめて、正しい形だけ残す */
const num = (v, d, a, b) => Number.isFinite(v) ? clamp(v, a, b) : d;
function clean(b) {
  if (!b || typeof b !== 'object' || !Array.isArray(b.items)) return null;
  for (const o of b.items) if (o && /^x_[A-Za-z0-9_-]+$/.test(o.k) && !Object.hasOwn(D, o.k)) lostItem(o.k);
  const items = b.items.slice(0, 600).filter(o => o && Object.hasOwn(D, o.k)).map(o => {
    const r = mk(o.k, num(o.x, 800, 0, W), num(o.y, 500, 0, H));
    r.r = num(o.r, 0, -3600, 3600); r.s = num(o.s, 1, .1, 12); r.f = o.f === -1 ? -1 : 1;
    if (r.c && Object.hasOwn(COL, o.c)) r.c = o.c;
    if (r.w) r.w = num(o.w, r.w, 40, 3000);
    if (r.h) r.h = num(o.h, r.h, 30, 3000);
    if (r.t !== undefined && typeof o.t === 'string') r.t = o.t.slice(0, 200);
    if (o.lock) r.lock = 1;
    if (o.k === 'photo') r.src = String(o.src || '').replace(/[^a-z0-9]/g, '');
    return r;
  });
  return { id:String(b.id || uid()).replace(/[^a-z0-9]/g, ''), name:String(b.name || '名前なし').slice(0, 60), bg:Object.hasOwn(BG, b.bg) ? b.bg : 'yard', items, at:num(b.at, 0, 0, 9e15) };
}
function loadPics() {
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PIC)) { const v = get(k, ''); if (okPic(v)) IMG[k.slice(PIC.length)] = v; } } } catch {}
}
const okPic = v => typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v);

/* ---- いまのボード ---- */
let st, sel = -1, undo = [], redo = [], last = '';
const cur = () => st.items[sel];
const content = b => JSON.stringify([b.bg, b.items]);
const isSaved = () => { const b = st.id && boards().find(x => x.id === st.id); return !!b && content(b) === content(clean(st)); };

function commit() {                        // 変化があれば「戻す」に記録し、下書きを残す
  const s = JSON.stringify(st);
  if (s === last) return;
  if (last) { undo.push(last); if (undo.length > 80) undo.shift(); }
  redo = []; last = s; put(DRAFT, st); head();
}
function travel(from, to) {
  if (!from.length) return;
  to.push(last); last = from.pop(); st = JSON.parse(last); sel = -1; put(DRAFT, st); draw(); hideToast();
}
function openBoard(b, id, name) { st = { id, name, bg:b.bg, items:clone(b.items) }; sel = -1; commit(); draw(); }

/* ---- 画面に描く ---- */
let bgNow = '';
function draw() {
  if (bgNow !== st.bg) { gBg.innerHTML = BG[st.bg][1](); bgNow = st.bg; }
  if (palFor !== st.bg) palette();
  gIt.innerHTML = st.items.map((o, i) => `<g class="it" data-i="${i}" transform="${tf(o)}">${inner(o)}</g>`).join('');
  st.items.forEach((o, i) => pad(i)); over(); head();
}
const boxes = new Map();
function bbox(o, el) {                     // 素材の大きさ（反転・回転・拡大の前）
  const k = [o.k, o.w, o.h, o.t].join('|');
  if (!boxes.has(k)) { const b = el.getBBox(); if (!b.width && !b.height) return { x:-20, y:-20, w:40, h:40 }; if (boxes.size > 800) boxes.clear(); boxes.set(k, { x:b.x - 3, y:b.y - 3, w:b.width + 6, h:b.height + 6 }); }
  return boxes.get(k);
}
function pad(i) {                          // 指でつかみやすいように、見えない当たり判定を足す
  const o = st.items[i], el = gIt.children[i], b = bbox(o, el);
  if (D[o.k].hollow) return;
  const m = 74 / o.s, x = Math.max(0, m - b.w) / 2, y = Math.max(0, m - b.h) / 2;
  el.insertAdjacentHTML('afterbegin', `<rect x="${b.x - x}" y="${b.y - y}" width="${b.w + 2 * x}" height="${b.h + 2 * y}" fill="transparent"/>`);
}
function redrawOne() {
  const o = cur(), el = gIt.children[sel];
  el.setAttribute('transform', tf(o)); el.innerHTML = inner(o); pad(sel); over();
}
const px = () => W / (board.getBoundingClientRect().width || W);   // 画面1px がボードでいくつか
const local = (o, x, y) => { const a = o.r * Math.PI / 180; return [o.x + (x * Math.cos(a) - y * Math.sin(a)) * o.s, o.y + (x * Math.sin(a) + y * Math.cos(a)) * o.s]; };
function selBox(o) { const b = bbox(o, gIt.children[sel]); return { x:o.f < 0 ? -(b.x + b.w) : b.x, y:b.y, w:b.w, h:b.h }; }
function over() {
  const o = cur();
  if (!o || (document.body.classList.contains('show'))) { gOv.innerHTML = ''; return; }
  const k = px(), b = selBox(o), g = 6 * k / o.s;
  const q = [[b.x - g, b.y - g], [b.x + b.w + g, b.y - g], [b.x + b.w + g, b.y + b.h + g], [b.x - g, b.y + b.h + g]].map(p => local(o, ...p));
  let s = `<polygon points="${q.map(p => p.map(v => v.toFixed(1)).join()).join(' ')}" fill="none" stroke="#fff" stroke-width="${5 * k}" pointer-events="none"/><polygon points="${q.map(p => p.map(v => v.toFixed(1)).join()).join(' ')}" fill="none" stroke="${o.lock ? '#7a8894' : '#f5811f'}" stroke-width="${2.5 * k}" stroke-dasharray="${8 * k} ${5 * k}" pointer-events="none"/>`;
  if (!o.lock) {
    const c = local(o, b.x + b.w / 2, b.y + b.h / 2);
    const hd = (n, p, ico) => {            // つまみ。小さい道具でも、道具そのものをつかめるように離して置く
      const d = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1, m = Math.max(1, 52 * k / d);
      const x = clamp(c[0] + (p[0] - c[0]) * m, 20 * k, W - 20 * k), y = clamp(c[1] + (p[1] - c[1]) * m, 20 * k, H - 20 * k);
      s += `<g data-h="${n}" transform="translate(${x} ${y}) scale(${k})" style="cursor:pointer"><circle r="28" fill="transparent"/><circle r="19" fill="#f5811f" stroke="#fff" stroke-width="3"/><path d="${ico}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    };
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    let top = local(o, cx, b.y - g - 34 * k / o.s);
    if (top[1] < 15 * k || top[1] > H - 15 * k || top[0] < 15 * k || top[0] > W - 15 * k) top = local(o, cx, b.y + b.h + g + 34 * k / o.s);
    hd('rot', top, 'M7 -3A8 8 0 1 0 7 4M8 -8V-2H2');
    const tall = b.h * o.s / k > 110, wide = b.w * o.s / k > 110, st1 = o.w && o.k !== 'photo';
    if (!st1 || o.h || tall) hd('size', q[2], 'M-7 -7L7 7M-7 -1V-7H-1M7 1V7H1');
    if (st1 && (!o.h || tall)) hd('w', local(o, b.x + b.w + g, cy), 'M-8 0H8M-4 -4L-8 0L-4 4M4 -4L8 0L4 4');
    if (st1 && o.h && wide && tall) hd('h', local(o, cx, b.y + b.h + g), 'M0 -8V8M-4 -4L0 -8L4 -4M-4 4L0 8L4 4');
  }
  gOv.innerHTML = s;
}
function fit() {                           // ボードを置き場いっぱいに広げる
  const s = $('stage'), c = getComputedStyle(s), w = s.clientWidth - 2 * parseFloat(c.paddingLeft), h = s.clientHeight - 2 * parseFloat(c.paddingTop);
  const z = Math.max(80, Math.min(w, h * W / H));
  board.style.width = z + 'px'; board.style.height = z * H / W + 'px'; over();
}
new ResizeObserver(fit).observe($('stage'));

function head() {
  $('name').innerHTML = `${esc(st.name || '体育ボード')}<small>${st.id && isSaved() ? '保存ずみ' : 'まだ保存していません'}</small>`;
  $('bUndo').disabled = !undo.length;
}

/* ---- 下のボタン（えらんだ素材に使うもの。ふだんは少しだけ見せる） ---- */
let bar = '';
const btn = (a, t, c = '') => `<button data-a="${a}"${c && ` class="${c}"`}>${t}</button>`;
function tools() {
  const o = cur(), t = $('tools');
  if (!o) { t.innerHTML = '<span class="hint">道具を引っぱって、ボードに置きます。一覧に戻すと消えます。</span>'; return; }
  const d = D[o.k], col = o.c && !d.pic;
  if (o.lock) { t.innerHTML = btn('lock', '🔒 固定をはずす') + '<span class="hint">固定中です。動きません。</span>'; return; }
  if (bar === 'color' && col) {
    t.innerHTML = `<span class="sw" role="group" aria-label="色">${Object.keys(COL).map(c => `<button data-c="${c}" style="background:${COL[c]}" aria-label="${COLN[c]}" aria-pressed="${o.c === c}"></button>`).join('')}</span>` + btn('main', '戻る'); return;
  }
  if (bar === 'more') { t.innerHTML = btn('main', '戻る') + btn('rl', '⟲ 回す') + btn('rr', '⟳ 回す') + btn('small', '小さく') + btn('big', '大きく') + btn('front', '前に出す') + btn('back', '後ろへ') + btn('lock', '固定') + (d.parts ? btn('split', 'ばらす') : ''); return; }
  t.innerHTML = (d.ask && !d.pic ? btn('text', '文字を変える', 'main') : '') + (col ? btn('color', `<i style="background:${COL[o.c]}"></i>色`) : '') + btn('copy', 'ふやす') + btn('flip', '反対向き') + btn('more', 'ほか') + btn('del', '消す', 'del');
}
function select(i) { sel = i; bar = ''; over(); tools(); }
$('tools').addEventListener('click', e => {
  const b = e.target.closest('button'), o = cur(); if (!b || !o) return;
  if (b.dataset.c) { o.c = b.dataset.c; bar = ''; redrawOne(); tools(); commit(); return; }
  act(b.dataset.a);
});
function act(a) {
  if (a === 'color' || a === 'more' || a === 'main') { bar = a; return tools(); }
  const o = cur(); if (!o || (o.lock && a !== 'lock')) return;
  if (a === 'text') return editText();
  if (a === 'rl' || a === 'rr') o.r = (Math.round(o.r / 15) * 15 + (a === 'rr' ? 15 : -15)) % 360;
  if (a === 'big' || a === 'small') o.s = clamp(o.s * (a === 'big' ? 1.15 : 1 / 1.15), .2, 8);
  if (a === 'flip') o.f *= -1;
  if (a === 'lock') o.lock ? delete o.lock : o.lock = 1;
  if (a === 'copy') { const c = clone(o); c.x = clamp(o.x + 50, 0, W); c.y = clamp(o.y + 50, 0, H); st.items.splice(++sel, 0, c); }
  if (a === 'front' && sel < st.items.length - 1) { st.items.splice(sel, 1); st.items.push(o); sel = st.items.length - 1; }
  if (a === 'back' && sel > 0) { st.items.splice(sel, 1); st.items.unshift(o); sel = 0; }
  if (a === 'del') { st.items.splice(sel, 1); sel = -1; bar = ''; }
  if (a === 'split') {
    const parts = D[o.k].parts.map(p => { const c = mk(...clone(p)), [x, y] = local(o, o.f * c.x, c.y); return Object.assign(c, { x:clamp(x, 0, W), y:clamp(y, 0, H), r:o.r + o.f * c.r, s:o.s * c.s, f:o.f * c.f }); });
    st.items.splice(sel, 1, ...parts); sel = -1;
  }
  commit(); draw(); tools();
}

/* ---- 素材を足す ---- */
let drop = 0;
function addItem(o) {
  // マットやラインなど床にあるものは、人や道具の下に入れる
  let at = st.items.length;
  if (D[o.k].flat) { at = 0; st.items.forEach((x, i) => { if (D[x.k].flat) at = i + 1; }); }
  st.items.splice(at, 0, o); sel = at; commit(); draw(); tools();
}
function place() { const n = drop++ % 8; return [W / 2 - 140 + (n % 4) * 95, H / 2 - 50 + (n >> 2) * 110]; }
let tab = 'tool', cat = '', palFor = '';
const TABS = [['tool', '道具'], ['people', '人'], ['mark', 'しるし'], ['text', '文字']];
function palette(keep) {
  const cs = catsOf(st.bg).filter(c => !COMMON.includes(c)), rest = CATS.map(c => c[0]).filter(c => !COMMON.includes(c) && !cs.includes(c));
  if (palFor !== st.bg || !cat) cat = cs[0];
  palFor = st.bg;
  $('cats').innerHTML = TABS.map(([k, n]) => `<button role="tab" data-k="${k}" aria-selected="${k === tab}">${n}</button>`).join('');
  const op = k => `<option value="${k}"${k === cat ? ' selected' : ''}>${k === 'all' ? 'すべての道具' : CATS.find(c => c[0] === k)[1]}</option>`;
  $('kind').innerHTML = cs.map(op).join('') + (rest.length ? `<optgroup label="ほかの運動">${rest.map(op).join('')}</optgroup>` : '') + op('all'); $('kind').hidden = tab !== 'tool' && tab !== 'people';
  const l = $('list'), y = l.scrollTop, x = l.scrollLeft, now = tab === 'tool' ? cat : tab;
  const ks = now === 'all' ? itemsOf('all').filter(k => !COMMON.includes(D[k].cat)) : tab === 'people' ? peopleOf(cat, st.bg) : itemsOf(now);
  l.innerHTML = ks.map(k => `<button data-k="${k}" aria-label="${esc(D[k].n)}"${D[k].parts || D[k].w > 400 ? ' class="wide"' : ''}><svg><g>${inner(mk(k, 0, 0))}</g></svg></button>`).join('') +
    (now === 'text' ? PHRASES.map(([t, c]) => `<button class="word wide" data-t="${t}" data-c="${c}" style="background:${COL[c]};color:${inkOn(c)};border-color:#26384a">${t}</button>`).join('') : '');
  l.querySelectorAll('svg').forEach(s => { const b = s.firstChild.getBBox(); s.setAttribute('viewBox', [b.x - 8, b.y - 8, b.width + 16, b.height + 16].join(' ')); });
  l.scrollTop = keep ? y : 0; l.scrollLeft = keep ? x : 0;
}
$('cats').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.k; palette(); } });
$('kind').onchange = () => { cat = $('kind').value; palette(); };
function fromTile(b, x, y) {
  if (b.dataset.t) return addItem(mk('label', x, y, { t:b.dataset.t, c:b.dataset.c }));
  addItem(mk(b.dataset.k, x, y)); if (D[b.dataset.k].long) editText();
}
/* 一覧からボードへ引っぱって置く（軽くタップしても、まん中に置ける） */
let pull = null, pulled = false;
const inBox = (r, x, y) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
$('list').addEventListener('pointerdown', e => { const b = e.target.closest('button'); pulled = false; if (b && e.button === 0 && !pull) pull = { b, id:e.pointerId, x:e.clientX, y:e.clientY }; });
addEventListener('pointermove', e => {
  if (!pull || e.pointerId !== pull.id) return;
  const dx = e.clientX - pull.x, dy = e.clientY - pull.y;
  if (!pull.g) {
    if (Math.hypot(dx, dy) < 10) return;
    const s = pull.b.querySelector('svg'), z = document.createElement('div'); z.id = 'ghost';
    if (s) { const v = s.viewBox.baseVal; z.innerHTML = s.outerHTML; z.style.width = v.width / px() + 'px'; z.style.height = v.height / px() + 'px'; }
    else { z.className = 'word'; z.textContent = pull.b.textContent; z.style.cssText = pull.b.style.cssText; }
    document.body.append(z); pull.g = z;
  }
  pull.g.style.left = e.clientX + 'px'; pull.g.style.top = e.clientY + 'px';
});
function endPull(e, ok) {
  if (!pull || e.pointerId !== pull.id) return;
  const p = pull; pull = null; if (!p.g) return;
  p.g.remove(); pulled = true; setTimeout(() => { pulled = false; }, 50);
  if (ok && inBox(board.getBoundingClientRect(), e.clientX, e.clientY)) fromTile(p.b, ...at(e));
}
addEventListener('pointerup', e => endPull(e, true)); addEventListener('pointercancel', e => endPull(e, false));
$('list').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || pulled) return;
  const k = b.dataset.k, big = k && (D[k].hollow || k === 'lanes' || D[k].parts);
  fromTile(b, ...(big ? [W / 2, H / 2 + 40] : place()));
});

/* ---- 指・マウスの操作 ---- */
const fingers = new Map(); let g = null;
const at = e => { const r = board.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
const snap = r => { const n = Math.round(r / 45) * 45; return Math.abs(r - n) < 4 ? n : r; };
const canMove = () => !document.body.classList.contains('show') || document.body.classList.contains('move');
board.addEventListener('pointerdown', e => {
  if (e.button > 0 || !canMove()) return;
  e.preventDefault(); if (document.activeElement) document.activeElement.blur();
  const p = at(e); fingers.set(e.pointerId, p);
  try { board.setPointerCapture(e.pointerId); } catch {}
  if (fingers.size === 2 && cur() && !cur().lock) {
    const [a, b] = [...fingers.values()], o = cur();
    g = { m:'pinch', o:clone(o), d:Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, a:Math.atan2(b[1] - a[1], b[0] - a[0]), c:[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
    return;
  }
  if (fingers.size > 1) return;
  const h = e.target.closest('[data-h]'), it = e.target.closest('.it');
  if (h) { g = { m:h.dataset.h, o:clone(cur()), p, id:e.pointerId }; return; }
  const i = it ? +it.dataset.i : -1;
  if (i !== sel) select(i);
  g = i >= 0 && !cur().lock ? { m:'move', o:clone(cur()), p, id:e.pointerId } : null;
});
board.addEventListener('pointermove', e => {
  if (!fingers.has(e.pointerId)) return;
  const p = at(e); fingers.set(e.pointerId, p);
  const o = cur(); if (!g || !o) return;
  const s = g.o, el = gIt.children[sel];
  if (g.m === 'pinch') {
    if (fingers.size < 2) return;
    const [a, b] = [...fingers.values()];
    o.s = clamp(s.s * Math.hypot(b[0] - a[0], b[1] - a[1]) / g.d, .2, 8);
    o.r = snap(s.r + (Math.atan2(b[1] - a[1], b[0] - a[0]) - g.a) * 180 / Math.PI);
    o.x = clamp(s.x + (a[0] + b[0]) / 2 - g.c[0], 0, W); o.y = clamp(s.y + (a[1] + b[1]) / 2 - g.c[1], 0, H);
  } else if (e.pointerId !== g.id) return;
  else if (g.m === 'move') {
    if (!g.go && Math.hypot(p[0] - g.p[0], p[1] - g.p[1]) < 5 * px()) return;
    g.go = 1; g.out = !document.body.classList.contains('show') && inBox($('pal').getBoundingClientRect(), e.clientX, e.clientY); $('pal').classList.toggle('trash', g.out);
    o.x = clamp(s.x + p[0] - g.p[0], 0, W); o.y = clamp(s.y + p[1] - g.p[1], 0, H);
  } else if (g.m === 'rot') o.r = snap(s.r + (Math.atan2(p[1] - s.y, p[0] - s.x) - Math.atan2(g.p[1] - s.y, g.p[0] - s.x)) * 180 / Math.PI);
  else if (g.m === 'size') o.s = clamp(s.s * Math.hypot(p[0] - s.x, p[1] - s.y) / Math.max(10, Math.hypot(g.p[0] - s.x, g.p[1] - s.y)), .2, 8);
  else {                                   // 横・たてだけのばす（反対がわは動かさない）
    const a = s.r * Math.PI / 180, dx = p[0] - g.p[0], dy = p[1] - g.p[1];
    const v = (g.m === 'w' ? dx * Math.cos(a) + dy * Math.sin(a) : -dx * Math.sin(a) + dy * Math.cos(a)) / s.s;
    const n = clamp(s[g.m] + v, 50, 2400), half = (n - s[g.m]) / 2; o[g.m] = n;
    const q = local(s, g.m === 'w' ? half : 0, g.m === 'h' ? half : 0); o.x = clamp(q[0], 0, W); o.y = clamp(q[1], 0, H);
    return redrawOne();
  }
  el.setAttribute('transform', tf(o)); over();
});
function up(e) {
  if (!fingers.delete(e.pointerId)) return;
  if (!g) return;
  if (g.m === 'pinch' ? fingers.size < 2 : e.pointerId === g.id) { const resized = g.m !== 'move', out = g.out && e.type === 'pointerup'; g = null; $('pal').classList.remove('trash');
    if (out) { act('del'); return; } for (const o of st.items) { o.x = +o.x.toFixed(1); o.y = +o.y.toFixed(1); } if (resized && cur()) redrawOne(); commit(); }
}
board.addEventListener('pointerup', up); board.addEventListener('pointercancel', up);
$('stage').addEventListener('pointerdown', e => { if (e.target === $('stage') && sel >= 0) select(-1); });
board.addEventListener('dblclick', () => { const o = cur(); if (o && !o.lock && D[o.k].ask && !D[o.k].pic && !document.body.classList.contains('show')) editText(); });
document.addEventListener('gesturestart', e => e.preventDefault());

document.addEventListener('keydown', e => {
  if ($('dlg').open || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key === 'Escape') return document.body.classList.contains('show') ? show(false) : select(-1);
  if (document.body.classList.contains('show')) return;
  const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (c && k === 'z') { e.preventDefault(); return e.shiftKey ? goRedo() : goUndo(); }
  if (c && k === 'y') { e.preventDefault(); return goRedo(); }
  if (c && k === 's') { e.preventDefault(); return save(); }
  const o = cur(); if (!o) return;
  if (c && k === 'd') { e.preventDefault(); return act('copy'); }
  if (k === 'delete' || k === 'backspace') { e.preventDefault(); return act('del'); }
  const m = { arrowleft:[-1, 0], arrowright:[1, 0], arrowup:[0, -1], arrowdown:[0, 1] }[k];
  if (m && !o.lock && !e.target.closest('#pal')) { e.preventDefault(); const n = e.shiftKey ? 50 : 10; o.x = clamp(o.x + m[0] * n, 0, W); o.y = clamp(o.y + m[1] * n, 0, H); gIt.children[sel].setAttribute('transform', tf(o)); over(); commit(); }
});

/* ---- 小さいお知らせ・画面 ---- */
let tt;
function toast(msg, label, fn) {
  const t = $('toast'); t.innerHTML = `<span>${esc(msg)}</span>`; t.hidden = false;
  if (label) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { hideToast(); fn(); }; t.append(b); }
  clearTimeout(tt); tt = setTimeout(hideToast, label ? 7000 : 3200);
  ($('dlg').open ? $('dlg') : document.body).append(t);
}
function hideToast() { $('toast').hidden = true; }
function dlg(title, html, small) {
  $('dTitle').textContent = title; $('dBody').innerHTML = html; $('dBody').onclick = null; $('dlg').className = small ? 'small' : '';
  if (!$('dlg').open) $('dlg').showModal(); $('dBody').scrollTop = 0; return $('dBody');
}
const closeDlg = () => $('dlg').close();
$('dClose').onclick = closeDlg;
$('dlg').addEventListener('close', () => document.body.append($('toast')));
$('dlg').addEventListener('click', e => { if (e.target === $('dlg')) closeDlg(); });
const goUndo = () => { travel(undo, redo); tools(); }, goRedo = () => { travel(redo, undo); tools(); };
$('bUndo').onclick = goUndo;
$('bMenu').onclick = () => {
  const fs = { scene:['場面の例を見る', sceneDlg], new:['新しく作る', () => placeDlg()], list:['保存したボードを開く', listDlg], photo:['写真を入れる', photoDlg], png:['画像にして保存・送る', makePng], redo:['「戻す」を取り消す', () => { closeDlg(); goRedo(); }] };
  const b = dlg('メニュー', `<div class="menu">${Object.keys(fs).map(k => `<button data-m="${k}"${k === 'redo' && !redo.length ? ' disabled' : ''}>${fs[k][0]}</button>`).join('')}</div>`, true);
  b.onclick = e => { const m = e.target.dataset.m; if (m) fs[m][1](); };
};

function ask(title, val, ok, o = {}) {      // 文字を入れてもらう
  const b = dlg(title, `<form>${o.long ? `<textarea rows="3" maxlength="60" aria-label="${title}"></textarea>` : `<input type="text" maxlength="${o.max || 40}" aria-label="${title}" autocomplete="off">`}${o.words ? `<div class="row">${o.words.map(w => `<button type="button" data-w="${w}">${w}</button>`).join('')}</div>` : ''}<div class="row"><button class="main" style="flex:1;font-size:18px">決定</button></div></form>`, true);
  const i = b.querySelector('input,textarea'); i.value = val; i.focus(); i.select();
  b.onclick = e => { const w = e.target.dataset.w; if (w) i.value = w; };
  b.querySelector('form').onsubmit = e => { e.preventDefault(); const v = i.value.trim(); if (!v && !o.opt) return i.focus(); closeDlg(); ok(v); };
}
function editText() {
  const o = cur(), d = D[o.k];
  ask(d.ask, o.t, v => { o.t = v; draw(); commit(); }, { long:d.long, opt:d.opt, max:d.max, words:d.long ? PHRASES.map(p => p[0]) : null });
}

/* ---- 場面・背景 ---- */
const card = (svg, name, data, cls = '', acts = '') => `<div class="card ${cls}"><button ${data}>${svg}<span>${esc(name)}</span></button>${acts}</div>`;
function sceneDlg() {
  const b = dlg('場面の例をえらぶ', `<div class="cards">${SCENES.map((s, i) => card(boardSVG(s), s.name, `data-i="${i}"`)).join('')}</div><p class="note">えらんだ場面は、自由に動かして変えられます。元の例はそのまま残ります。</p>`);
  b.onclick = e => { const c = e.target.closest('[data-i]'); if (!c) return; const s = SCENES[c.dataset.i], had = st.items.length; closeDlg(); openBoard(s, '', s.name); tools(); if (had) toast(`「${s.name}」を開きました`, '前のボードに戻す', goUndo); };
}
const placeCards = on => Object.keys(BG).map(k => card(boardSVG({ bg:k, items:[] }), BG[k][0], `data-b="${k}"`, k === on ? 'on' : '')).join('');
$('bBg').onclick = () => {                 // 置いた素材はそのままで、場所だけ変える
  const b = dlg('場所を変える', `<div class="cards">${placeCards(st.bg)}</div><div class="row"><button data-p="1">自分の写真を背景にする</button></div>`);
  b.onclick = e => { const c = e.target.closest('button'); if (!c) return; if (c.dataset.p) { closeDlg(); return pick(true); } st.bg = c.dataset.b; closeDlg(); commit(); draw(); };
};
function placeDlg(start) {                 // 場所をえらんで、何もないボードから始める
  const had = st.items.length > 0;
  const b = dlg('どこでやりますか？', `<div class="cards">${start && had ? card(boardSVG(st), '前回の続き', 'data-go="1"', 'on') : ''}${placeCards()}</div>`);
  b.onclick = e => {
    const c = e.target.closest('button'); if (!c) return; closeDlg(); if (c.dataset.go) return;
    cat = ''; openBoard({ bg:c.dataset.b, items:[] }, '', ''); tab = 'tool'; palette(); tools(); if (had) toast('新しいボードにしました', '前のボードに戻す', goUndo);
  };
}

/* ---- 写真 ---- */
let asBg = false;
function pick(bg) { asBg = bg; $('fPhoto').value = ''; $('fPhoto').click(); }
function photoDlg() {
  const b = dlg('写真を入れる', '<div class="row" style="margin:0"><button class="main" data-m="1">背景いっぱいに入れる</button><button data-m="2">素材として入れる</button></div><p class="note">校庭の写真や地図のスクショなどを使えます。写真はこの端末の中だけに保存され、外には送られません。</p><p class="note">子どもの顔や名前が写っていない写真を使ってください。</p>', true);
  b.onclick = e => { const m = e.target.dataset.m; if (m) { closeDlg(); pick(m === '1'); } };
}
$('fPhoto').onchange = async () => {
  const f = $('fPhoto').files[0]; if (!f) return;
  const url = URL.createObjectURL(f), im = new Image();
  try { im.src = url; await im.decode(); } catch { URL.revokeObjectURL(url); return toast('この画像は開けませんでした'); }
  const z = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(im.naturalWidth * z)); c.height = Math.max(1, Math.round(im.naturalHeight * z));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  const id = uid(); IMG[id] = c.toDataURL('image/jpeg', .78);
  tidyPics(id);
  if (!put(PIC + id, IMG[id])) toast('保存場所がいっぱいです。写真は、このページを閉じると消えます');
  const r = c.width / c.height;
  if (asBg) {
    const w = r > W / H ? H * r : W; st.items = st.items.filter(o => !(o.k === 'photo' && o.lock));
    st.items.unshift(mk('photo', W / 2, H / 2, { src:id, w, h:w / r, lock:1 })); sel = -1; commit(); draw(); tools();
  } else { const w = r > 1 ? 560 : 420 * r; addItem(mk('photo', W / 2, H / 2, { src:id, w, h:w / r })); }
};
function tidyPics(keep) {                  // どこにも使っていない写真を片づける
  const used = JSON.stringify([boards(), st, undo, redo, keep]);
  for (const id in IMG) if (!used.includes(id)) { delete IMG[id]; try { localStorage.removeItem(PIC + id); } catch {} }
}

/* ---- 保存・一覧 ---- */
function store(list) { const ok = put(KEY, list); if (!ok) toast('保存できませんでした。写真や古いボードをへらしてください'); return ok; }
function save() {
  const list = boards(), i = list.findIndex(b => b.id === st.id);
  if (st.id && i >= 0) { list[i] = { ...clean(st), at:Date.now() }; if (store(list)) toast(`「${st.name}」を保存しました`); head(); return; }
  ask('名前を付けて保存', st.name, v => saveAs(v));
}
function saveAs(name) {
  const old = [st.id, st.name]; st.id = uid(); st.name = name;
  if (!store([{ ...clean(st), at:Date.now() }, ...boards()])) { [st.id, st.name] = old; return; }
  commit(); head(); toast(`「${name}」を保存しました`);
}
$('bSave').onclick = save;
function listDlg() {
  const list = boards().sort((a, b) => b.at - a.at);
  const b = dlg('保存したボード', (list.length ? `<div class="cards">${list.map(x => card(boardSVG(x), x.name, `data-a="open" data-id="${x.id}"`, x.id === st.id ? 'on' : '', `<div class="acts"><button data-a="copy" data-id="${x.id}">複製</button><button data-a="name" data-id="${x.id}">名前</button><button data-a="del" data-id="${x.id}" class="del">削除</button></div>`)).join('')}</div>` : '<p>まだ保存したボードはありません。「保存」をおすと、ここにならびます。</p>') +
    `<div class="row">${st.id ? '<button data-a="as">今のボードを別の名前で保存</button>' : ''}<button data-a="out"${list.length ? '' : ' disabled'}>ファイルに書き出す</button><button data-a="in">ファイルから読みこむ</button></div><p class="note">ボードは、この端末のこのブラウザの中に保存されます。大切なボードは「ファイルに書き出す」で控えを残してください。ほかの端末へうつすときにも使えます。</p>`);
  b.onclick = e => {
    const c = e.target.closest('[data-a]'); if (!c) return;
    const a = c.dataset.a, all = boards(), i = all.findIndex(x => x.id === c.dataset.id), x = all[i];
    if (a === 'as') return ask('別の名前で保存', st.name + ' 2', saveAs);
    if (a === 'out') return exportAll();
    if (a === 'in') { $('fJson').value = ''; return $('fJson').click(); }
    if (!x) return;
    if (a === 'open') { const lost = st.items.length && !isSaved(); closeDlg(); openBoard(x, x.id, x.name); tools(); if (lost) toast(`「${x.name}」を開きました`, '前のボードに戻す', goUndo); }
    if (a === 'copy') { all.splice(i, 0, { ...clone(x), id:uid(), name:x.name + ' のコピー', at:Date.now() }); if (store(all)) listDlg(); }
    if (a === 'name') ask('名前を変える', x.name, v => { x.name = v; if (store(all)) { if (st.id === x.id) { st.name = v; commit(); } listDlg(); } });
    if (a === 'del') { all.splice(i, 1); if (store(all)) { listDlg(); head(); toast(`「${x.name}」を削除しました`, '元に戻す', () => { store([...boards(), x]); listDlg(); head(); }); } }
  };
}
function give(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
function exportAll() {
  const list = boards(), pics = {}; list.forEach(b => b.items.forEach(o => { if (o.src && IMG[o.src]) pics[o.src] = IMG[o.src]; }));
  give(new Blob([JSON.stringify({ app:'pe-board', boards:list, pics })], { type:'application/json' }), '体育ボード.json');
}
$('fJson').onchange = async () => {
  const f = $('fJson').files[0]; if (!f) return;
  let j; try { j = JSON.parse(await f.text()); } catch { return toast('このファイルは読みこめませんでした'); }
  const add = (j && j.app === 'pe-board' && Array.isArray(j.boards) ? j.boards : []).map(clean).filter(Boolean);
  if (!add.length) return toast('体育ボードのファイルではないようです');
  const map = {}; let bad = 0;
  add.forEach(b => { b.id = uid(); b.items.forEach(o => { if (!o.src) return; const s = o.src; if (!map[s]) { map[s] = uid(); const p = Object.hasOwn(j.pics || {}, s) && j.pics[s]; if (okPic(p)) { IMG[map[s]] = p; if (!put(PIC + map[s], p)) bad++; } } o.src = map[s]; }); });
  if (store([...boards(), ...add])) { listDlg(); toast(bad ? '読みこみましたが、保存場所が足りず写真の一部は残りません' : `${add.length}件 読みこみました`); }
};

/* ---- 画像（PNG）にする ---- */
let pngUrl;
const dataURL = async u => { const b = await (await fetch(u)).blob(); return new Promise((ok, ng) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ng; r.readAsDataURL(b); }); };
async function makePng() {
  try {
    let raw = boardSVG(st);
    for (const u of new Set(raw.match(/sozai\/[^"]+(?=")/g) || [])) raw = raw.replaceAll(`"${u}"`, `"${await dataURL(u)}"`);
    const svg = raw.replace('<svg ', '<svg width="1920" height="1200" '), im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await im.decode(); if (raw.includes('<image')) await new Promise(r => setTimeout(r, 300));   // iPadは中の写真が少しおくれて出る
    const c = document.createElement('canvas'); c.width = 1920; c.height = 1200; c.getContext('2d').drawImage(im, 0, 0, 1920, 1200);
    const blob = await new Promise(r => c.toBlob(r, 'image/png')); if (!blob) throw 0;
    const name = (st.name || '体育ボード').replace(/[\\/:*?"<>|#%\n]/g, ' ') + '.png', file = new File([blob], name, { type:'image/png' });
    if (pngUrl) URL.revokeObjectURL(pngUrl); pngUrl = URL.createObjectURL(blob);
    const can = navigator.canShare && navigator.canShare({ files:[file] });
    const b = dlg('画像にしました', `<img id="pngimg" alt="ボードの画像" src="${pngUrl}"><div class="row">${can ? '<button class="main" data-a="share">写真に保存・送る</button>' : ''}<button data-a="file"${can ? '' : ' class="main"'}>ファイルに保存</button></div>`);
    b.onclick = e => { const a = e.target.dataset.a; if (a === 'share') navigator.share({ files:[file] }).catch(() => {}); if (a === 'file') give(blob, name); };
  } catch { toast('画像にできませんでした'); }
}

/* ---- 見せるモード ---- */
let wake;
function show(on) {
  document.body.classList.toggle('show', on); document.body.classList.remove('move'); $('bMove').setAttribute('aria-pressed', false);
  select(-1); hideToast(); fit();
  const r = document.documentElement;
  if (on) { if (r.requestFullscreen) r.requestFullscreen().catch(() => {}); if (navigator.wakeLock) navigator.wakeLock.request('screen').then(w => { wake = w; if (!document.body.classList.contains('show')) w.release(); }).catch(() => {}); }
  else { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (wake) { wake.release().catch(() => {}); wake = null; } }
}
$('bShow').onclick = () => show(true); $('bExit').onclick = () => show(false);
$('bMove').onclick = () => $('bMove').setAttribute('aria-pressed', document.body.classList.toggle('move'));
let wasFull = false;
document.addEventListener('fullscreenchange', () => { const f = !!document.fullscreenElement; if (wasFull && !f && document.body.classList.contains('show')) show(false); wasFull = f; });

/* ---- はじまり ---- */
loadPics();
const sizeOf = k => { gOv.innerHTML = inner(mk(k, 0, 0)); const b = gOv.getBBox(); gOv.innerHTML = ''; return b; };
let ready = 0;
useSozai(SOZAI, sizeOf, () => { clearTimeout(ready); ready = setTimeout(() => { boxes.clear(); draw(); palette(true); tools(); }, 60); });
const draft = get(DRAFT, null), d0 = clean(draft);
st = d0 ? { id:draft.id ? d0.id : '', name:draft.name ? d0.name : '', bg:d0.bg, items:d0.items } : { id:'', name:'', bg:'gym', items:[] };
if (st.id && !boards().some(b => b.id === st.id)) st.id = '';
last = JSON.stringify(st);
fit(); draw(); tools(); placeDlg(true);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
