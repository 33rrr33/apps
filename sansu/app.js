'use strict';
/* 画面の切りかえ・指の操作・ペン */
const $ = s => document.querySelector(s);
const svg = $('#svg'), ink = $('#ink'), bar = $('#bar'), pen = $('#pen');
const states = {}, inks = {};
let cur = null, ctl = [], barHTML = '', penOn = false, raf = 0;
const P = { c:K.ink, w:5, er:false };
const show = (el, v) => { el.hidden = !v; };

/* ---------- 一覧 ---------- */
$('#cats').innerHTML = CATS.map(c => `<button data-c="${c.id}" style="--k:${c.c}">${c.name}</button>`).join('');
$('#cats').onclick = e => { const b = e.target.closest('button'); if (b) history.replaceState(null, '', '#' + b.dataset.c), route(); };
function home(cid) {
  leave();
  const c = CATS.find(x => x.id === cid) || CATS[0];
  document.title = '算数どうぐ箱';
  document.documentElement.style.setProperty('--c', c.c);
  document.querySelectorAll('#cats button').forEach(b => b.setAttribute('aria-current', b.dataset.c === c.id));
  $('#list').innerHTML = TOOLS.filter(t => t.cat === c.id).map(t => {
    const [x, y, w] = t.crop || [80, 0, 960], h = w * 9 / 16;
    return `<button data-t="${t.id}"><svg viewBox="${x} ${y} ${w} ${h}" aria-hidden="true">${t.draw((t.demo || t.init)())}</svg><span>${t.name}</span></button>`;
  }).join('');
  $('#list').scrollTop = 0;
  show($('#home'), true); show($('#work'), false);
}
$('#list').onclick = e => { const b = e.target.closest('button'); if (b) location.hash = b.dataset.t; };

/* ---------- 道具 ---------- */
function open(t) {
  leave();
  cur = t; states[t.id] ||= t.init(); inks[t.id] ||= [];
  const c = CATS.find(x => x.id === t.cat);
  document.documentElement.style.setProperty('--c', c.c);
  document.title = t.name + '｜算数どうぐ箱';
  $('#name').textContent = t.name; $('#hint').textContent = t.hint || '';
  show($('#home'), false); show($('#work'), true);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  barHTML = ''; setPen(!!t.pen); redraw(); fit();
}
function leave() { cancelAnimationFrame(raf); raf = 0; drags.clear(); stopHold(); $('#modal').hidden = true; show($('#toast'), false); if (cur?.stop) cur.stop(states[cur.id]); cur = null; }
function redraw() {
  if (!cur) return;
  const s = states[cur.id];
  svg.innerHTML = cur.draw(s);
  ctl = cur.ctl ? cur.ctl(s).filter(Boolean) : [];
  const html = ctl.map((c, i) => {
    const lb = c.label && c.t !== 'b' && c.t !== 't' ? `<span class="lb">${c.label}</span>` : '';
    if (c.t === 'b') return `<button data-i="${i}" class="${c.main ? 'main' : ''}"${c.dis ? ' disabled' : ''}>${c.label}</button>`;
    if (c.t === 't') return `<button data-i="${i}" aria-pressed="${!!c.s[c.k]}">${c.label}</button>`;
    if (c.t === 'g') return `<div class="grp">${lb}<div class="seg">${c.opts.map((o, j) => `<button data-i="${i}" data-j="${j}" aria-pressed="${c.s[c.k] === o[0]}">${o[1]}</button>`).join('')}</div></div>`;
    if (c.t === 'r') return `<label class="grp">${lb}<input type="range" data-i="${i}" min="${c.min}" max="${c.max}" step="${c.step}" aria-label="${c.label}"></label>`;
    const v = c.s[c.k];
    return `<div class="grp">${lb}<div class="st"><button data-i="${i}" data-d="-1" aria-label="${c.label}をへらす"${v <= c.min ? ' disabled' : ''}>−</button><button class="v" data-i="${i}" data-pad="1" aria-label="${c.label}の数を入れる">${num(v)}${c.unit}</button><button data-i="${i}" data-d="1" aria-label="${c.label}をふやす"${v >= c.max ? ' disabled' : ''}>＋</button></div></div>`;
  }).join('');
  if (html !== barHTML) { bar.innerHTML = barHTML = html; show(bar, !!html); }
  bar.querySelectorAll('input').forEach(i => { const c = ctl[i.dataset.i]; if (+i.value !== c.s[c.k]) i.value = c.s[c.k]; });
}
function anim(ms, fn, done) {
  cancelAnimationFrame(raf);
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { fn(1); done && done(); redraw(); return; }
  const t0 = performance.now(), me = cur;
  const go = t => { if (cur !== me) return; const k = clamp((t - t0) / ms, 0, 1); fn(k); if (k >= 1 && done) done(); redraw(); if (k < 1) raf = requestAnimationFrame(go); };
  raf = requestAnimationFrame(go);
}
function setN(c, v) { v = +clamp(v, c.min, c.max).toFixed(6); if (v === c.s[c.k]) return; c.s[c.k] = v; c.after && c.after(v); redraw(); }
let hold = 0;
const stopHold = () => { clearTimeout(hold); hold = 0; };
bar.addEventListener('pointerdown', e => {
  const b = e.target.closest('button[data-d]'); if (!b || b.disabled) return;
  const i = b.dataset.i, d = +b.dataset.d; stopHold();
  const go = w => { const c = ctl[i]; if (!c || c.t !== 'n') return; setN(c, c.s[c.k] + d * c.step); hold = setTimeout(go, w, 80); };
  go(450);
});
['pointerup', 'pointercancel', 'blur'].forEach(n => addEventListener(n, stopHold));
bar.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const c = ctl[b.dataset.i]; if (!c) return;
  if (b.dataset.d) { if (e.detail === 0) setN(c, c.s[c.k] + b.dataset.d * c.step); return; }
  if (b.dataset.pad) return askNum(c.label, c.min, c.max, c.step, v => setN(c, v));
  if (c.t === 'b') c.fn(); else if (c.t === 't') { c.s[c.k] = !c.s[c.k]; c.after && c.after(c.s[c.k]); } else { c.s[c.k] = c.opts[b.dataset.j][0]; c.after && c.after(c.s[c.k]); }
  redraw();
});
bar.addEventListener('input', e => { const c = ctl[e.target.dataset.i]; if (!c) return; cancelAnimationFrame(raf); c.s[c.k] = +e.target.value; redraw(); });

/* ---------- 指の操作（data-k のついた物をさわると cur.on[名前] をよぶ） ---------- */
const drags = new Map();
const pt = e => { const r = svg.getBoundingClientRect(); return { x:(e.clientX - r.left) * W / r.width, y:(e.clientY - r.top) * H / r.height }; };
svg.addEventListener('pointerdown', e => {
  const g = e.target.closest('[data-k]'); if (!g || !cur || e.button > 0) return;
  const [n, ...a] = g.dataset.k.split(':'), h = cur.on[n]; if (!h) return;
  e.preventDefault(); cancelAnimationFrame(raf);
  const p = pt(e), s = states[cur.id]; svg.setPointerCapture(e.pointerId);
  drags.set(e.pointerId, { h, a, p, m:false, c:h.down && h.down(s, p, a) });
  if (h.down) redraw();
});
svg.addEventListener('pointermove', e => {
  const d = drags.get(e.pointerId); if (!d || !cur) return; const p = pt(e);
  if (!d.m && Math.hypot(p.x - d.p.x, p.y - d.p.y) < 8) return; d.m = true;
  if (d.h.move) { d.h.move(states[cur.id], p, d.a, d.c); redraw(); }
});
const up = e => {
  const d = drags.get(e.pointerId); if (!d || !cur) return; drags.delete(e.pointerId); const p = pt(e), s = states[cur.id];
  if (!d.m && d.h.tap && e.type === 'pointerup') d.h.tap(s, p, d.a, d.c);
  if (d.h.up) d.h.up(s, p, d.a, d.c, d.m);
  redraw();
};
svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);

/* ---------- 大きさ合わせとペン ---------- */
function fit() {
  if (!cur) return;
  const st = $('#stage'), w = st.clientWidth - 16, h = st.clientHeight - 16, k = Math.max(.1, Math.min(w / W, h / H)), b = $('#fit').style;
  b.width = W * k + 'px'; b.height = H * k + 'px';
  const q = Math.min(3, devicePixelRatio || 1); ink.width = Math.round(W * k * q); ink.height = Math.round(H * k * q);
  paint();
}
new ResizeObserver(fit).observe($('#stage'));
const g2 = ink.getContext('2d');
function line(st, from = 0) {
  const k = ink.width / W; g2.setTransform(k, 0, 0, k, 0, 0); g2.lineCap = g2.lineJoin = 'round';
  g2.globalCompositeOperation = st.e ? 'destination-out' : 'source-over'; g2.strokeStyle = st.c; g2.lineWidth = st.e ? 44 : st.w;
  g2.beginPath(); const p = st.p, i = Math.max(0, from); g2.moveTo(p[i][0], p[i][1]); if (p.length === 1) g2.lineTo(p[0][0] + .1, p[0][1]);
  for (let j = i + 1; j < p.length; j++) g2.lineTo(p[j][0], p[j][1]); g2.stroke();
}
function paint() { g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, ink.width, ink.height); if (cur) inks[cur.id].forEach(s => line(s)); }
let pid = null, lastPen = -1e9;
ink.addEventListener('pointerdown', e => {
  if (e.pointerType === 'pen') lastPen = e.timeStamp; else if (e.pointerType === 'touch' && e.timeStamp - lastPen < 3000) return; /* ペンを使っている間は手のひらを無視 */
  if (pid !== null && e.pointerType !== 'pen') return;
  e.preventDefault(); pid = e.pointerId; ink.setPointerCapture(pid); const p = pt(e), L = inks[cur.id];
  L.push({ c:P.c, w:P.w, e:P.er, p:[[f(p.x), f(p.y)]] }); line(L[L.length - 1]);
});
ink.addEventListener('pointermove', e => {
  if (e.pointerId !== pid || !cur) return; if (e.pointerType === 'pen') lastPen = e.timeStamp;
  const L = inks[cur.id], s = L[L.length - 1], n = s.p.length; if (!s) return;
  const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (ev.length ? ev : [e]).forEach(x => { const p = pt(x); s.p.push([f(p.x), f(p.y)]); }); line(s, n - 1);
});
const inkUp = e => { if (e.pointerId === pid) { pid = null; penBar(); } };
ink.addEventListener('pointerup', inkUp); ink.addEventListener('pointercancel', inkUp);
function setPen(v) { penOn = v; pid = null; ink.classList.toggle('on', v); $('#bPen').setAttribute('aria-pressed', v); show(pen, v); if (v) penBar(); }
function penBar() {
  const n = cur ? inks[cur.id].length : 0;
  pen.innerHTML = [[K.ink, '黒'], [K.red, '赤'], [K.blue, '青'], [K.green, 'みどり']].map(([c, l]) => `<button class="col" style="--k:${c}" data-c="${c}" aria-label="${l}" aria-pressed="${!P.er && P.c === c}"></button>`).join('')
    + [[5, 'ほそい'], [12, 'ふとい']].map(([w, l]) => `<button data-w="${w}" aria-pressed="${P.w === w}">${l}</button>`).join('')
    + `<button data-e="1" aria-pressed="${P.er}">消しゴム</button><button data-u="1"${n ? '' : ' disabled'}>ひとつ もどす</button><button data-x="1"${n ? '' : ' disabled'}>ぜんぶ消す</button>`;
}
pen.onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, L = inks[cur.id];
  if (d.c) P.c = d.c, P.er = false; if (d.w) P.w = +d.w, P.er = false; if (d.e) P.er = !P.er;
  if (d.u) L.pop(), paint();
  if (d.x) { const old = L.slice(), id = cur.id; L.length = 0; paint(); toast('書いたものを消しました', () => { inks[id] = old; paint(); penBar(); }); }
  penBar();
};

/* ---------- 上のボタン ---------- */
$('#bBack').onclick = () => { location.hash = cur.cat; };
$('#bPen').onclick = () => setPen(!penOn);
$('#bReset').onclick = () => {
  const id = cur.id, os = states[id], oi = inks[id]; cancelAnimationFrame(raf);
  states[id] = cur.init(); inks[id] = []; redraw(); paint(); penBar();
  toast('はじめにもどしました', () => { states[id] = os; inks[id] = oi; redraw(); paint(); penBar(); });
};
$('#bBig').onclick = () => {
  const v = document.body.classList.toggle('big'); $('#bBig').setAttribute('aria-pressed', v); $('#bBig').textContent = v ? 'ふつうにもどす' : '大きく見せる';
  try { if (v) document.documentElement.requestFullscreen?.()?.catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen(); } catch (_) {}
};
let tt = 0;
function toast(msg, undo) {
  const t = $('#toast'), id = cur && cur.id; t.innerHTML = `<span>${msg}</span><button>とりけす</button>`; show(t, true); clearTimeout(tt); tt = setTimeout(() => show(t, false), 6000);
  t.querySelector('button').onclick = () => { show(t, false); if (cur && cur.id === id) undo(); };
}

/* ---------- 数・ことばの入力 ---------- */
function askNum(title, min, max, step, ok) {
  const m = $('#modal'); let v = ''; const dec = step % 1 !== 0;
  m.innerHTML = `<form><p>${title || '数'}を入れよう</p><output></output><small>${num(min)} から ${num(max)} まで</small><div class="keys">${[7, 8, 9, 4, 5, 6, 1, 2, 3].map(n => `<button type="button" data-n="${n}">${n}</button>`).join('')}<button type="button" data-n="."${dec ? '' : ' disabled'}>.</button><button type="button" data-n="0">0</button><button type="button" data-n="x">消す</button></div><div class="ok"><button type="button" data-n="q">やめる</button><button>決定</button></div></form>`;
  const o = m.querySelector('output'), put = n => { if (n === 'q') return show(m, false); if (n === 'x') v = v.slice(0, -1); else if (n === '.' ? (dec && !v.includes('.')) : v.length < 9) v += v === '' && n === '.' ? '0.' : n; o.textContent = v; };
  m.onclick = e => { if (e.target === m) show(m, false); const b = e.target.closest('[data-n]'); if (b) put(b.dataset.n); };
  m.querySelector('form').onsubmit = e => { e.preventDefault(); show(m, false); if (v !== '') ok(Math.round(+v / step) * step); };
  show(m, true); m.querySelector('.ok button:last-child').focus({ preventScroll:true });
}
function askText(title, val, ok) {
  const m = $('#modal');
  m.innerHTML = `<form><p>${title}</p><input maxlength="8" value="${esc(val)}" autocomplete="off"><small>8文字まで</small><div class="ok"><button type="button">やめる</button><button>決定</button></div></form>`;
  const i = m.querySelector('input'); m.onclick = e => { if (e.target === m) show(m, false); };
  m.querySelector('[type=button]').onclick = () => show(m, false);
  m.querySelector('form').onsubmit = e => { e.preventDefault(); show(m, false); if (i.value.trim()) ok(i.value.trim()); redraw(); };
  show(m, true); i.focus(); i.select();
}
addEventListener('keydown', e => {
  const m = $('#modal'); if (m.hidden) return;
  if (e.key === 'Escape') show(m, false); else if (m.querySelector('output') && /^[0-9.]$|^Backspace$/.test(e.key)) m.querySelector(`[data-n="${e.key === 'Backspace' ? 'x' : e.key}"]`)?.click();
});

/* ---------- はじまり。#tokei のようにURLの後ろに道具の名前をつけると直接ひらく ---------- */
function route() { const h = location.hash.slice(1), t = TOOLS.find(x => x.id === h); t ? open(t) : home(h); }
addEventListener('hashchange', route); route();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
