// 画面の部品（ボタン・メニュー・お知らせなど）
const I = {
  back: 'M15 5l-7 7 7 7', pages: 'M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v5H4zM14 15h6v5h-6z', undo: 'M8 5L4 9l4 4M4 9h10a5.5 5.5 0 010 11h-3', redo: 'M16 5l4 4-4 4M20 9H10a5.5 5.5 0 000 11h3',
  mic: 'M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4M9 21h6', more: 'M4.200 12a.8.8 0 101.600 0 .8.8 0 10-1.600 0M11.200 12a.8.8 0 101.600 0 .8.8 0 10-1.600 0M18.200 12a.8.8 0 101.600 0 .8.8 0 10-1.600 0', share: 'M12 15V3.5M8 7l4-3.8L16 7M6 11H5v10h14V11h-1',
  pen: 'M4 20l1.2-4.6L16.4 4.2a1.7 1.7 0 012.4 0l1 1a1.7 1.7 0 010 2.4L8.6 18.8zM14.5 6.2l3.3 3.3', marker: 'M9 14l-3 3v3h4.5l2-2M9 14l7.5-9.5 4 3.6L13 17zM4 21h8', eraser: 'M9 20h11M5.2 13.8l8-8.6a1.8 1.8 0 012.6 0l3.6 3.4a1.8 1.8 0 010 2.6L11.6 20H8.4l-3.2-3.4a2 2 0 010-2.8zM9.5 9.4l6.2 6',
  shape: 'M4 4h9v9H4zM15.5 21a5.5 5.5 0 100-11 5.5 5.5 0 000 11z', lasso: 'M12 4c5 0 8.5 2.3 8.5 5.5S17 15 12 15 3.500 12.700 3.500 9.500 7 4 12 4zM7 14.200c-1.600 1-1.800 3.200 0 3.600 1.600.300 2.400-1.300 1.400-2.900M7 17.800c.400 1.400 0 2.400-1 3.200',
  text: 'M5 7V4.500h14V7M12 4.500V20M9 20h6', add: 'M12 5v14M5 12h14', tape: 'M3 9h18v6H3zM7 9l-2 6M12 9l-2 6M17 9l-2 6', laser: 'M4 20l7-7M14 10l.01 0M14 4v2.500M20 10h-2.500M18.500 5.500l-1.800 1.800M17 13l1.500 1.500M9.500 5.500L11 7', hand: 'M8 12V6.500a1.500 1.500 0 013 0V11V5a1.500 1.500 0 013 0v6V6.500a1.500 1.500 0 013 0V14c0 4-2 7-5.500 7-3 0-4.300-1.500-5.700-4L4 13.500c-.700-1.400 1-2.500 2-1.300L8 14.500',
  img: 'M4 5h16v14H4zM4 16l5-5 4 4 3-2.500 4 3.500M15.500 9.500h.01', close: 'M6 6l12 12M18 6L6 18', search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l4.500 4.500', folder: 'M3 6h6l2 2.500h10V19H3z', star: 'M12 4l2.500 5.200 5.700.700-4.200 3.900 1.100 5.700L12 16.700l-5.100 2.800L8 13.800 3.800 9.900l5.700-.700z', trash: 'M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5',
  mark: 'M7 4h10v16l-5-4-5 4z', play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', gear: 'M4 7h9M17 7h3M15 9.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM4 17h3M11 17h9M9 19.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5z', file: 'M6 3h8l5 5v13H6zM14 3v5h5', book: 'M6 3h13v18H6a2 2 0 01-2-2V5a2 2 0 012-2zM8 3v18', bolt: 'M13 3L5 14h6l-1 7 8-11h-6z', check: 'M5 12.500l4.500 4.500L19 7.500', note: 'M4 4h16v11l-5 5H4zM15 20v-5h5', stamp: 'M9 13V9.500a3.500 3.500 0 116 0V13M5 17v-2a2 2 0 012-2h10a2 2 0 012 2v2zM5 20.500h14',
};
export function icon(n) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', I[n] || ''); s.append(p); return s;
}
export function h(tag, at = {}, ...kids) {
  const [t, ...cl] = tag.split('.'), e = document.createElement(t || 'div'); if (cl.length) e.className = cl.join(' ');
  for (const [k, v] of Object.entries(at)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') e.style.cssText = v;
    else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter((x) => x != null && x !== false)); return e;
}
export const btn = (ic, label, fn, cls = '') => h('button.ib' + (cls && '.' + cls), { type: 'button', title: label, 'aria-label': label, onclick: fn }, icon(ic));

let tT;
export function toast(m, act) {
  let t = document.querySelector('.toast'); if (!t) { t = h('div.toast', { role: 'status' }); document.body.append(t); }
  t.replaceChildren(h('span', {}, m), act ? h('button', { type: 'button', onclick: () => { t.classList.remove('on'); act[1](); } }, act[0]) : '');
  t.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), act ? 6000 : 2600);
}
export function busy(m) {
  const s = h('span', {}, m), e = h('div.busy', { role: 'alert' }, h('div', {}, h('i'), s)); document.body.append(e);
  return { set: (t) => (s.textContent = t), end: () => e.remove() };
}
export function dialog(title, body, { ok = 'OK', cancel = 'やめる', danger, wide, onok } = {}) {
  return new Promise((res) => {
    let val = null;
    const d = h('dialog' + (wide ? '.wide' : ''), { onclose: () => { d.remove(); res(val); }, onclick: (e) => { if (e.target === d) d.close(); } });
    const f = h('form', { onsubmit: (e) => { e.preventDefault(); val = onok ? onok() : true; d.close(); } }, h('h2', {}, title), h('div.dbody', {}, body),
      (ok || cancel) && h('div.dbtn', {}, cancel && h('button.sub', { type: 'button', onclick: () => d.close() }, cancel), ok && h('button.main' + (danger ? '.danger' : ''), { type: 'submit' }, ok)));
    d.append(f); document.body.append(d); d.closeWith = (v) => { val = v; d.close(); }; d.showModal(); if (body?.closer) body.closer(d);
  });
}
export const confirmBox = (title, msg, ok, danger = true) => dialog(title, h('p', {}, msg), { ok, danger });
export async function promptBox(title, value = '', ok = '決定') {
  const i = h('input', { type: 'text', value, maxLength: 80, 'aria-label': title }); setTimeout(() => i.select(), 30);
  return dialog(title, i, { ok, onok: () => i.value.trim() });
}
// 吹き出しメニュー
let popEl, popAnchor;
export function closePop() { if (popEl) { popEl.remove(); popEl = null; popAnchor?.setAttribute?.('aria-expanded', 'false'); } }
export const popOpen = () => !!popEl;
export function pop(anchor, content, cls = '') {
  if (popEl && popAnchor === anchor) return closePop();
  closePop(); popAnchor = anchor; anchor.setAttribute?.('aria-expanded', 'true');
  popEl = h('div.pop' + (cls && '.' + cls), {}, content); document.body.append(popEl);
  const r = anchor.getBoundingClientRect(), b = popEl.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  const left = Math.max(8, Math.min(W - b.width - 8, r.left + r.width / 2 - b.width / 2));
  let top = r.bottom + 8; if (top + b.height > H - 8) top = r.top - b.height - 8 > 8 ? r.top - b.height - 8 : Math.max(8, H - b.height - 8);
  popEl.style.left = left + 'px'; popEl.style.top = top + 'px';
}
addEventListener('pointerdown', (e) => { if (popEl && !popEl.contains(e.target) && !popAnchor.contains?.(e.target)) closePop(); }, true);
export const menu = (items) => h('div.menu', { role: 'menu' }, items.filter(Boolean).map((m) => m === '-' ? h('hr') : h('button' + (m.danger ? '.danger' : ''), { type: 'button', role: 'menuitem', onclick: () => { closePop(); m.fn(); } }, m.icon ? icon(m.icon) : '', h('span', {}, m.label), m.on ? icon('check') : '')));
export function pick(accept, multiple) {
  return new Promise((ok) => { const i = h('input', { type: 'file', accept, multiple, style: 'display:none', onchange: () => { ok([...i.files]); i.remove(); }, oncancel: () => { ok([]); i.remove(); } }); document.body.append(i); i.click(); });
}
export const fmtDate = (t) => { const d = new Date(t), n = new Date(); return d.toDateString() === n.toDateString() ? `きょう ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}` : `${d.getFullYear() === n.getFullYear() ? '' : d.getFullYear() + '年'}${d.getMonth() + 1}月${d.getDate()}日`; };
export const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const seg = (opts, val, fn) => { const e = h('div.seg', { role: 'group' }); const set = (v) => [...e.children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === String(v))); opts.forEach(([v, l]) => e.append(h('button', { type: 'button', 'data-v': v, onclick: () => { set(v); fn(v); } }, l))); [...e.children].forEach((b, i) => (b.dataset.v = opts[i][0])); set(val); return e; };
export const run = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { console.error(e); toast(e?.name === 'QuotaExceededError' ? '端末の空き容量が足りず、保存できませんでした' : e?.message || 'うまくいきませんでした'); } };

/* 設定（この端末に記憶） */
const DEF = {
  tool: 'pen', finger: 'auto', seenPen: false, smooth: 0.35, sort: 'updated', voice: 'auto', voiceOk: false,
  pen: { k: 'ball', wi: 1, ws: [0.8, 1.4, 2.6], c: '#1f2933', dash: false, cols: ['#1f2933', '#e03131', '#1c5fd4', '#2b8a3e', '#e8730c', '#8a3fc7', '#ffffff'] },
  marker: { wi: 1, ws: [8, 14, 22], c: '#ffd93b', straight: false, cols: ['#ffd93b', '#8ce99a', '#7cc8ff', '#ff9ec4', '#ffb45e'] },
  eraser: { mode: 'part', wi: 1, ws: [5, 11, 24], only: false },
  shape: { kind: 'auto', fill: false }, text: { size: 16, c: '#1f2933', b: false }, tape: { wi: 1, ws: [14, 22, 34], c: '#f2a65a' },
};
export const cfg = structuredClone(DEF);
try { const s = JSON.parse(localStorage.getItem('sarasara-cfg') || '{}'); for (const k in s) if (k in DEF) cfg[k] = typeof DEF[k] === 'object' ? { ...DEF[k], ...s[k] } : s[k]; } catch { /* こわれていたら初期設定で */ }
export const saveCfg = () => { try { localStorage.setItem('sarasara-cfg', JSON.stringify(cfg)); } catch { /* 記憶できない端末 */ } };
