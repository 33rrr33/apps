'use strict';
/* 共通の部品：図をかく関数・操作ボタンの種類。道具は tool({...}) で足していく */
const W = 1120, H = 640, TOOLS = [];
const tool = t => { TOOLS.push(t); return t; };
const CATS = [
  { id:'kyotsu', name:'共通ツール', c:'#1d5c43' },
  { id:'kazu', name:'数のしくみ', c:'#c9382f' },
  { id:'keisan', name:'計算・数量関係', c:'#1f5fae' },
  { id:'ryou', name:'量と測定', c:'#a85a08' },
  { id:'zukei', name:'図形', c:'#6a45ad' },
  { id:'graph', name:'表・グラフ', c:'#0f7274' }
];
const K = { ink:'#1f2f3a', soft:'#55656f', line:'#c3cfc8', red:'#dc3f38', blue:'#2470c7', green:'#25945a', yellow:'#f7bd2b', orange:'#ec7a1c', purple:'#7f55c2', pink:'#e76b9b', teal:'#159490', pale:'#eef5f0' };
const COLS = [K.red, K.blue, K.yellow, K.green, K.purple, K.orange, K.teal, K.pink];
const TINT = ['#fbd9d7', '#d5e6f8', '#fdeeb9', '#d2eede', '#e5dbf5', '#fce0c7', '#cdebea', '#fadce7'];

const f = n => Math.round(n * 100) / 100;
const num = n => String(+(+n).toFixed(6));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const range = (n, fn) => Array.from({ length: Math.max(0, n) }, (_, i) => fn(i)).join('');
const arr = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const rad = d => d * Math.PI / 180;
const at = o => { let r = ''; for (const k in o) if (o[k] != null && o[k] !== false) r += ` ${k === 'k' ? 'data-k' : k}="${o[k]}"`; return r; };

const Rc = (x, y, w, h, fill = 'none', o = {}) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}"${at(o)}/>`;
const Ci = (x, y, r, fill = 'none', o = {}) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}"${at(o)}/>`;
const Ln = (x1, y1, x2, y2, c = K.ink, w = 2, o = {}) => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${c}" stroke-width="${w}"${at(o)}/>`;
const Pg = (pts, fill = 'none', o = {}) => `<polygon points="${pts.map(p => f(p[0]) + ',' + f(p[1])).join(' ')}" fill="${fill}"${at(o)}/>`;
const Pa = (d, fill = 'none', o = {}) => `<path d="${d}" fill="${fill}"${at(o)}/>`;
const Tx = (x, y, s, size = 24, fill = K.ink, a = 'middle', o = {}) => `<text x="${f(x)}" y="${f(y)}" dy=".35em" font-size="${size}" fill="${fill}" text-anchor="${a}"${at({ 'pointer-events':'none', ...o })}>${esc(s)}</text>`;
/* 白いふちどりのある字（図の上でも読める） */
const Th = (x, y, s, size, fill, a, o = {}) => Tx(x, y, s, size, fill, a, { stroke:'#fff', 'stroke-width':size / 5, 'paint-order':'stroke', 'stroke-linejoin':'round', ...o });
const Gp = (inner, o = {}) => `<g${at(o)}>${inner}</g>`;
/* 図の中のボタン */
const Bt = (x, y, w, h, label, k, o = {}) => Gp(Rc(x, y, w, h, o.fill || '#fff', { rx:10, stroke:o.line || K.line, 'stroke-width':2 }) + Tx(x + w / 2, y + h / 2, label, o.size || 24, o.color || K.ink), { k });
/* つまみ */
const Hd = (x, y, k, c = K.orange, r = 19) => Gp(Ci(x, y, r + 14, 'transparent') + Ci(x, y, r, c, { stroke:'#fff', 'stroke-width':5 }) + Ci(x, y, r + 3, 'none', { stroke:c, 'stroke-width':2 }), { k, class:'g' });
/* 分数 */
const Fr = (x, y, n, d, size = 34, c = K.ink) => { const w = Math.max(String(n).length, String(d).length) * size * .62 + 8; return Tx(x, y - size * .62, n, size, c) + Ln(x - w / 2, y, x + w / 2, y, c, Math.max(2, size / 11)) + Tx(x, y + size * .66, d, size, c); };
const gridL = (x, y, w, h, st, c = '#cfe6d6', sw = 1) => { let d = ''; for (let i = 0; i <= w + .01; i += st) d += `M${f(x + i)} ${y}V${f(y + h)}`; for (let j = 0; j <= h + .01; j += st) d += `M${x} ${f(y + j)}H${f(x + w)}`; return Pa(d, 'none', { stroke:c, 'stroke-width':sw }); };
const sector = (x, y, r, a0, a1) => { const p = a => `${f(x + r * Math.cos(rad(a)))} ${f(y + r * Math.sin(rad(a)))}`; return a1 - a0 >= 359.99 ? `M${f(x - r)} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z` : `M${f(x)} ${f(y)}L${p(a0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${p(a1)}Z`; };
const brace = (x1, x2, y, up, c = K.soft) => { const d = up ? -1 : 1, m = (x1 + x2) / 2, q = Math.min(14, (x2 - x1) / 4); return Pa(`M${f(x1)} ${y}q0 ${12 * d} ${f(q)} ${12 * d}H${f(m - q)}q${f(q)} 0 ${f(q)} ${12 * d}q0 ${-12 * d} ${f(q)} ${-12 * d}H${f(x2 - q)}q${f(q)} 0 ${f(q)} ${-12 * d}`, 'none', { stroke:c, 'stroke-width':3 }); };
const arrowH = (x, y, ang, c = K.ink, s = 14) => Pg([[0, 0], [-s, -s * .55], [-s, s * .55]].map(([a, b]) => [x + a * Math.cos(ang) - b * Math.sin(ang), y + a * Math.sin(ang) + b * Math.cos(ang)]), c);
/* 弧の矢印（表の「×2」など） */
const arc = (x1, x2, y, h, label, c) => { const m = (x1 + x2) / 2; return Pa(`M${f(x1)} ${y}Q${f(m)} ${f(y - 2 * h)} ${f(x2)} ${y}`, 'none', { stroke:c, 'stroke-width':4 }) + arrowH(x2, y, Math.atan2(2 * h, x2 - m), c, 18) + Th(m, y - h - 18, label, 28, c); };

/* 下の操作ボタン */
const B = (label, fn, o = {}) => ({ t:'b', label, fn, ...o });
const N = (s, k, label, o = {}) => ({ t:'n', s, k, label, min:0, max:100, step:1, unit:'', ...o });
const G = (s, k, label, opts, after) => ({ t:'g', s, k, label, opts, after });
const TG = (s, k, label, after) => ({ t:'t', s, k, label, after });
const SL = (s, k, label, o = {}) => ({ t:'r', s, k, label, min:0, max:1, step:.01, ...o });

/* 動かせる・回せる物（s.o に {x,y,r} をならべる） */
const poseG = (p, i, inner) => Gp(inner, { transform:`translate(${f(p.x)} ${f(p.y)}) rotate(${f(p.r)})${p.flip ? ' scale(-1 1)' : ''}` });
const poseOn = {
  mv:{ down:(s, p, a) => ({ o:s.o[a[0]], dx:s.o[a[0]].x - p.x, dy:s.o[a[0]].y - p.y }), move:(s, p, a, c) => { c.o.x = clamp(p.x + c.dx, 0, W); c.o.y = clamp(p.y + c.dy, 0, H); } },
  rot:{ down:(s, p, a) => { const o = s.o[a[0]]; return { o, d:o.r - Math.atan2(p.y - o.y, p.x - o.x) * 180 / Math.PI }; },
    move:(s, p, a, c) => { let r = Math.round(Math.atan2(p.y - c.o.y, p.x - c.o.x) * 180 / Math.PI + c.d); const q = Math.round(r / 15) * 15; if (Math.abs(r - q) <= 2) r = q; c.o.r = r; } }
};
