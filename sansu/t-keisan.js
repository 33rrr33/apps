'use strict';
/* ===== 計算・数量関係 ===== */
tool({ id:'kuku', cat:'keisan', name:'かけ算九九表', hint:'マスをタップすると式が出ます。「答えをかくす」にすると、タップしたマスだけ開きます。', crop:[0, 0, 1120],
  init:() => ({ r:3, c:4, hide:false, open:{}, same:false, dots:true }),
  draw(s) {
    const z = 62, x0 = 14, y0 = 10; let o = Rc(0, 0, W, H, '#fff') + Rc(x0, y0, z, z, K.ink) + Tx(x0 + z / 2, y0 + z / 2, '×', 32, '#fff');
    for (let i = 1; i <= 9; i++) { o += Gp(Rc(x0 + i * z, y0, z, z, i === s.c ? K.blue : '#d5e6f8', { stroke:'#fff', 'stroke-width':2 }) + Tx(x0 + (i + .5) * z, y0 + z / 2, i, 30, i === s.c ? '#fff' : K.ink), { k:`hc:${i}` }) + Gp(Rc(x0, y0 + i * z, z, z, i === s.r ? K.red : '#fbd9d7', { stroke:'#fff', 'stroke-width':2 }) + Tx(x0 + z / 2, y0 + (i + .5) * z, i, 30, i === s.r ? '#fff' : K.ink), { k:`hr:${i}` }); }
    for (let r = 1; r <= 9; r++) for (let c = 1; c <= 9; c++) { const me = r === s.r && c === s.c, sm = s.same && r * c === s.r * s.c, on = (r === s.r && c <= s.c) || (c === s.c && r <= s.r), v = !s.hide || s.open[r + ',' + c];
      o += Gp(Rc(x0 + c * z, y0 + r * z, z, z, me ? K.yellow : sm ? '#b9e5cb' : on ? '#fdf3cf' : '#f3f7f4', { stroke:'#fff', 'stroke-width':2 }) + (v ? Tx(x0 + (c + .5) * z, y0 + (r + .5) * z, r * c, 27) : ''), { k:`m:${r}:${c}` }); }
    const v = !s.hide || s.open[s.r + ',' + s.c];
    o += Tx(885, 70, `${s.r}×${s.c}＝${v ? s.r * s.c : '□'}`, 72) + Tx(885, 134, `${s.r}のだん　${s.r}の${s.c}つ分`, 28, K.soft);
    if (s.dots) { const g = 46, w = s.c * g, h = s.r * g, x = 885 - w / 2, y = 180 + (420 - h) / 2; o += Rc(x - 6, y - 6, w + 12, h + 12, '#fdf3cf', { rx:10 }) + range(s.r * s.c, i => Ci(x + (i % s.c + .5) * g, y + (Math.floor(i / s.c) + .5) * g, 17, K.red)); }
    return o;
  },
  on:{ m:{ tap(s, p, [r, c]) { s.r = +r; s.c = +c; if (s.hide) { const k = r + ',' + c; s.open[k] = !s.open[k]; } } }, hr:{ tap(s, p, [r]) { s.r = +r; for (let c = 1; c <= 9; c++) s.open[r + ',' + c] = true; } }, hc:{ tap(s, p, [c]) { s.c = +c; for (let r = 1; r <= 9; r++) s.open[r + ',' + c] = true; } } },
  ctl:s => [TG(s, 'hide', '答えをかくす', () => { s.open = {}; }), TG(s, 'same', '同じ答えに色'), TG(s, 'dots', '●の図'), N(s, 'r', 'だん', { min:1, max:9 }), N(s, 'c', 'かける数', { min:1, max:9 })] });

tool({ id:'array', cat:'keisan', name:'アレイ図', hint:'オレンジの丸を動かすと●の数が変わります。「分ける」で、計算のきまりを見られます。', crop:[20, 20, 700],
  init:() => ({ r:4, c:7, sp:5, cut:true, v:true }),
  draw(s) {
    const g = 46, x0 = 90, y0 = 80, w = s.c * g, h = s.r * g, sp = Math.min(s.sp, s.c - 1), cut = s.cut && sp > 0;
    let o = Rc(0, 0, W, H, '#fff') + Rc(x0, y0, w, h, '#f3f7f4', { rx:8 });
    o += range(s.r * s.c, i => Ci(x0 + (i % s.c + .5) * g, y0 + (Math.floor(i / s.c) + .5) * g, 17, cut && i % s.c >= sp ? K.blue : K.red));
    if (cut) o += Gp(Rc(x0 + sp * g - 24, y0 - 40, 48, h + 80, 'transparent') + Ln(x0 + sp * g, y0 - 26, x0 + sp * g, y0 + h + 22, K.ink, 5, { 'stroke-dasharray':'12 7' }) + Ci(x0 + sp * g, y0 - 30, 14, K.ink), { k:'cut', class:'g' });
    if (s.v) { o += Tx(x0 - 40, y0 + h / 2, s.r, 40, K.ink) + (cut ? Tx(x0 + sp * g / 2, y0 - 32, sp, 34, K.red) + Tx(x0 + (sp + s.c) * g / 2, y0 - 32, s.c - sp, 34, K.blue) : Tx(x0 + w / 2, y0 - 32, s.c, 40, K.red)); }
    o += Hd(x0 + w + 8, y0 + h + 8, 'sz');
    if (s.v) { const x = 900; o += Tx(x, 170, `${s.r}×${s.c}＝${s.r * s.c}`, 56); if (cut) o += Tx(x, 270, `${s.r}×${sp}＝${s.r * sp}`, 44, K.red) + Tx(x, 335, `${s.r}×${s.c - sp}＝${s.r * (s.c - sp)}`, 44, K.blue) + Ln(x - 150, 372, x + 150, 372, K.line, 3) + Tx(x, 410, `あわせて ${s.r * s.c}`, 40); }
    return o;
  },
  on:{ sz:{ down:() => 1, move(s, p) { s.c = clamp(Math.round((p.x - 98) / 46), 1, 12); s.r = clamp(Math.round((p.y - 88) / 46), 1, 10); } }, cut:{ down:() => 1, move(s, p) { s.sp = clamp(Math.round((p.x - 90) / 46), 1, Math.max(1, s.c - 1)); } } },
  ctl:s => [N(s, 'r', 'たて', { min:1, max:10 }), N(s, 'c', 'よこ', { min:1, max:12 }), TG(s, 'cut', '分ける'), TG(s, 'v', '式を見せる'), B('たてとよこを入れかえる', () => { const r = Math.min(10, s.c); s.c = s.r; s.r = r; })] });

/* 筆算：1手ずつの場面を作る。col は位（0＝一の位） */
const KP = ['一', '十', '百', '千', '万', '十万'], PC = [K.red, K.blue, K.green, K.orange, K.purple, K.teal];
const ds = n => [...String(n)].reverse().map(Number);
function hissan(op, a, b) {
  const F = [], cell = {}, lines = [], put = (r, c, t, o = {}) => { cell[r + ',' + c] = { r, c, t, ...o }; }, push = (msg, hot = []) => F.push({ cells:Object.values(cell).map(x => ({ ...x })), lines:lines.slice(), msg, hot });
  const A = ds(a), Bd = ds(b);
  const addUp = (rows, out, first) => { const L = Math.max(...rows.map(r => r.length)); let cy = 0; for (let p = first; p < L || cy; p++) { const v = rows.map(r => r[p]).filter(x => x != null), t = v.reduce((x, y) => x + y, 0) + cy; if (!v.length) { put(out, p, cy); push(`くり上がりの${cy}を ${KP[p]}の位に書く。`, [p]); break; } const q = Math.floor(t / 10); put(out, p, t % 10); const last = p >= L - 1; if (q && !last) put(.15, p + 1, q, { sm:1 }); push(`${KP[p]}の位：${[...v, ...(cy ? [cy] : [])].join('＋')}＝${t}。${q ? `${t % 10}を書いて、${q}くり上げる。` : `${t}を書く。`}`, [p]); cy = q; } };
  if (op === '＋' || op === '－' || op === '×') { A.forEach((d, p) => put(1, p, d)); Bd.forEach((d, p) => put(2, p, d)); put(2, Math.max(A.length, Bd.length), op); }
  if (op === '＋') { lines.push(2.5); push('位をそろえて書く。一の位から計算しよう。'); addUp([A, Bd], 3, 0); push(`答えは ${a + b}`); }
  if (op === '－') {
    lines.push(2.5); push('位をそろえて書く。一の位から計算しよう。'); const t = A.slice(); let ans = [];
    for (let p = 0; p < t.length; p++) {
      const y = Bd[p] || 0;
      if (t[p] < y) { let q = p + 1; while (!t[q]) q++; const names = `${KP[q]}の位から1くり下げる`; for (let i = q; i >= p; i--) { t[i] = i === q ? t[i] - 1 : i > p ? 9 : t[i] + 10; put(1, i, A[i], { cut:1 }); put(.15, i, t[i], { sm:1 }); } push(`${KP[p]}の位：${t[p] - 10}から${y}は ひけない。${names}。`, arr(q - p + 1, i => p + i)); }
      ans[p] = t[p] - y; if (p >= Bd.length && a - b < 10 ** p) break; put(3, p, ans[p]); push(Bd[p] == null ? `${KP[p]}の位：${ans[p]}をそのまま書く。` : `${KP[p]}の位：${t[p]}－${y}＝${t[p] - y}`, [p]);
    }
    for (let p = t.length - 1; p > 0 && cell['3,' + p]?.t === 0 && a - b < 10 ** p; p--) delete cell['3,' + p];
    push(`答えは ${a - b}`);
  }
  if (op === '×') {
    lines.push(2.5); push('位をそろえて書く。かける数の一の位から計算しよう。'); const R = [];
    Bd.forEach((y, j) => { let cy = 0; const row = []; const r = 3 + j; if (j) for (const k in cell) if (cell[k].cy) delete cell[k];
      A.forEach((x, i) => { const v = x * y + cy, last = i === A.length - 1; row[i + j] = v % 10; put(r, i + j, v % 10); if (last && v > 9) { row[i + j + 1] = Math.floor(v / 10); put(r, i + j + 1, Math.floor(v / 10)); } const m = `${y}×${x}＝${x * y}${cy ? `、くり上がりの${cy}をたして ${v}` : ''}。`; const q = Math.floor(v / 10); if (cell['.15,' + i]) delete cell['.15,' + i]; if (q && !last) put(.15, i + 1, q, { sm:1, cy:1 }); push(`${j ? `かける数の${KP[j]}の位：` : ''}${m}${q ? (last ? `${v}を書く。` : `${v % 10}を書いて、${q}くり上げる。`) : `${v}を ${KP[i + j]}の位に書く。`}`, [i + j]); cy = q; });
      R.push(row); });
    if (Bd.length > 1) { for (const k in cell) if (cell[k].cy) delete cell[k]; lines.push(4.5); push('2つの答えを たす。位に気をつけよう。'); let cy = 0; const L = Math.max(...R.map(r => r.length)); for (let p = 0; p < L; p++) { const v = R.map(r => r[p]).filter(x => x != null), t = v.reduce((x, y) => x + y, 0) + cy; put(5, p, t % 10); const q = Math.floor(t / 10); if (q && p === L - 1) put(5, p + 1, q); push(`${KP[p]}の位：${[...v, ...(cy ? [cy] : [])].join('＋')}${v.length + !!cy > 1 ? '＝' + t : ''}。${t % 10}を書${q && p < L - 1 ? `いて、${q}くり上げる。` : 'く。'}`, [p]); cy = q; } }
    push(`答えは ${a * b}`);
  }
  if (op === '÷') {
    const s = [...String(a)].map(Number), n = s.length, col = i => n - 1 - i; s.forEach((d, i) => put(1, col(i), d)); put(1, n + .15, b, { div:1 }); lines.push('div');
    push(`${a}÷${b}。大きい位から、わり算をしよう。`); let c = 0, r = 2, st = false;
    for (let i = 0; i < n; i++) {
      c = c * 10 + s[i]; const p = col(i);
      if (!st && c < b && i < n - 1) { push(`${c}は ${b}より小さいので、${KP[p]}の位に商は たたない。`, [p]); continue; }
      if (st) { put(r - 1, p, s[i], { dn:1 }); if (c < 10 && c === s[i]) for (const k in cell) if (cell[k].z && cell[k].r === r - 1) delete cell[k]; push(`おろす：${KP[p]}の位の ${s[i]}を おろして ${c}。`, [p]); }
      const q = Math.floor(c / b); st = true; put(0, p, q);
      if (q === 0) { push(`たてる：${c}の中に ${b}は ないので、0を たてる。`, [p]); continue; }
      push(`たてる：${c}÷${b}で、${KP[p]}の位に ${q}を たてる。`, [p]);
      ds(q * b).forEach((d, k) => put(r, p + k, d)); push(`かける：${b}×${q}＝${q * b}`, [p]); lines.push(r + .5);
      const m = c - q * b; ds(m).forEach((d, k) => put(r + 1, p + k, d, m === 0 && i < n - 1 ? { z:1 } : {})); push(`ひく：${c}－${q * b}＝${m}`, [p]); c = m; r += 2;
    }
    push(`答えは ${Math.floor(a / b)}${a % b ? ` あまり ${a % b}` : ''}`);
  }
  return F;
}
tool({ id:'hissan', cat:'keisan', name:'筆算の手立て', hint:'「つぎへ」で1つずつ進みます。位ごとに色が分かれています。', crop:[20, 20, 660],
  init:() => ({ op:'＋', a:478, b:256, i:0, col:true }), demo:() => ({ op:'＋', a:478, b:256, i:4, col:true }),
  lim:{ '＋':[9999, 9999], '－':[9999, 9999], '×':[999, 99], '÷':[9999, 99] },
  draw(s) {
    const F = hissan(s.op, s.a, s.b), fr = F[clamp(s.i, 0, F.length - 1)], dv = s.op === '÷', all = F[F.length - 1].cells, top = Math.max(...all.map(c => c.r)), maxc = Math.max(...all.filter(c => !c.div).map(c => c.c), String(s.a).length);
    const rows = top + 1.4, z = Math.min(92, 600 / rows, 620 / (maxc + (dv ? 2.4 : 1.4))), x1 = 660, X = c => x1 - (c + .5) * z, Y = r => 30 + (r + .5) * z; let o = Rc(0, 0, W, H, '#fff');
    const pn = dv ? String(s.a).length : maxc + (all.some(c => c.c === maxc && c.r > 2) ? 1 : 0);
    if (s.col) o += range(pn, p => Rc(X(p) - z / 2, 14, z, H - 28, fr.hot.includes(p) ? TINT[[0, 1, 3, 5, 4, 6][p]] : '#fff', { stroke:'#e3ebe6', 'stroke-width':1.5 }));
    o += fr.lines.map(l => l === 'div' ? Pa(`M${f(X(String(s.a).length) + z * .42)} ${f(Y(1) + z * .5)}q${f(z * .22)} ${f(-z * .5)} 0 ${f(-z)}H${x1}`, 'none', { stroke:K.ink, 'stroke-width':5 }) : Ln(X(dv ? String(s.a).length - 1 : maxc) - z / 2, Y(l), x1, Y(l), K.ink, 5)).join('');
    o += fr.cells.map(c => { const col = c.div || typeof c.t === 'string' ? K.ink : s.col ? PC[c.c] : K.ink; if (c.sm) return Tx(X(c.c), Y(Math.max(.15, c.r)) + z * .12, c.t, z * .4, K.soft); return (c.div ? Tx(X(String(s.a).length - .5) - z * .35, Y(1), c.t, z * .74, col, 'end') : Tx(X(c.c), Y(c.r), c.t, z * .74, col)) + (c.cut ? Ln(X(c.c) - z * .3, Y(c.r) + z * .32, X(c.c) + z * .3, Y(c.r) - z * .32, K.soft, 5) : ''); }).join('');
    const ls = []; let l = ''; for (const ch of fr.msg) { l += ch; if ('。：、'.includes(ch) && l.length > 6 || l.length >= 13) { ls.push(l); l = ''; } } if (l) ls.push(l);
    return o + Tx(890, 70, `${s.a}${s.op}${s.b}`, 46) + Rc(690, 120, 412, 300, '#fffbe9', { rx:14, stroke:K.yellow, 'stroke-width':4 }) + ls.map((t, i) => Tx(710, 160 + i * 46, t, 28, K.ink, 'start')).join('') + Bt(690, 440, 180, 90, 'もどる', 'bk', { size:32 }) + Bt(886, 440, 216, 90, s.i >= F.length - 1 ? 'おわり' : 'つぎへ', 'nx', { size:36, fill:s.i >= F.length - 1 ? '#8a9a92' : K.red, line:'none', color:'#fff' }) + Tx(896, 575, `${Math.min(s.i, F.length - 1) + 1} / ${F.length}`, 28, K.soft);
  },
  on:{ nx:{ tap(s) { s.i = Math.min(s.i + 1, hissan(s.op, s.a, s.b).length - 1); } }, bk:{ tap(s) { s.i = Math.max(0, s.i - 1); } } },
  fix(s) { s.i = 0; const [x, y] = cur.lim[s.op]; s.a = clamp(s.a, 1, x); s.b = clamp(s.b, 1, y); if (s.op === '－' && s.b > s.a) [s.a, s.b] = [s.b, s.a]; },
  ctl(s) { const [x, y] = cur.lim[s.op], fx = () => cur.fix(s); return [G(s, 'op', '', ['＋', '－', '×', '÷'].map(o => [o, o]), () => { [s.a, s.b] = { '＋':[478, 256], '－':[523, 178], '×':[47, 36], '÷':[738, 3] }[s.op]; s.i = 0; }), N(s, 'a', '上の数', { min:1, max:x, after:fx, label:s.op === '÷' ? 'わられる数' : '上の数' }), N(s, 'b', '下の数', { min:1, max:s.op === '－' ? s.a : y, after:fx, label:s.op === '÷' ? 'わる数' : '下の数' }),
    B('おまかせ', () => { s.a = s.op === '×' ? rnd(12, 99) : rnd(101, 999); s.b = s.op === '×' ? rnd(12, 99) : s.op === '÷' ? rnd(2, 9) : rnd(11, s.op === '－' ? s.a : 999); s.i = 0; }), B('さいごまで', () => { s.i = hissan(s.op, s.a, s.b).length - 1; }), TG(s, 'col', '位の色')]; } });

/* 小数で書けるときは小数、書けないときは分数 */
const qv = (n, d, x, y, size, c) => { const v = n / d; if (Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-9) return Tx(x, y, num(v), size, c); let k = 1; while (Math.abs(n * k - Math.round(n * k)) > 1e-9 || Math.abs(d * k - Math.round(d * k)) > 1e-9) k *= 10; const a = Math.round(n * k), b = Math.round(d * k), g = gcd(a, b); return Fr(x, y, a / g, b / g, size * .6, c); };
tool({ id:'warizan', cat:'keisan', name:'わり算の性質', hint:'わられる数とわる数に同じ数をかけても、同じ数でわっても、商は変わりません。「どちらに？」でくらべてみよう。', crop:[140, 10, 840],
  init:() => ({ a:24, b:6, n:2, m:'×', w:'both', ans:true }),
  draw(s) {
    const g = (v, on) => on ? (s.m === '×' ? v * s.n : v / s.n) : v, a = g(s.a, s.w !== 'b'), b = g(s.b, s.w !== 'a'), X = [260, 410, 560, 700, 850], c = K.orange, same = Math.abs(s.a / s.b - a / b) < 1e-9, inv = s.m === '×' ? '÷' : '×';
    const row = (p, q, y) => qv(p, 1, X[0], y, 84, K.blue) + Tx(X[1], y, '÷', 70) + qv(q, 1, X[2], y, 84, K.green) + Tx(X[3], y, '＝', 70) + (s.ans ? qv(p, q, X[4], y, 84, K.red) : Rc(X[4] - 50, y - 50, 100, 100, '#fff', { stroke:K.red, 'stroke-width':5, rx:10 }));
    const ar = (x, t, col) => Ln(x, 200, x, 330, col, 7) + arrowH(x, 352, Math.PI / 2, col, 30) + Th(x + 20, 270, t, 44, col, 'start');
    const lab = s.w === 'both' ? '商は 変わらない' : s.w === 'a' ? `商は ${s.m === '×' ? s.n + '倍' : s.n + 'でわった数'}になる` : `商は ${s.m === '×' ? s.n + 'でわった数' : s.n + '倍'}になる`;
    return Rc(0, 0, W, H, '#fff') + Tx(X[0], 46, 'わられる数', 24, K.soft) + Tx(X[2], 46, 'わる数', 24, K.soft) + Tx(X[4], 46, '商', 24, K.soft) + row(s.a, s.b, 125) + row(a, b, 430)
      + (s.w !== 'b' ? ar(X[0], s.m + s.n, c) : '') + (s.w !== 'a' ? ar(X[2], s.m + s.n, c) : '') + (s.ans ? ar(X[4], same ? '同じ' : (s.w === 'a' ? s.m : inv) + s.n, K.red) + Rc(260, 530, 600, 80, '#fdeeb9', { rx:14 }) + Tx(560, 570, lab, 38) : '');
  }, on:{},
  ctl:s => [N(s, 'a', 'わられる数', { min:1, max:9999 }), N(s, 'b', 'わる数', { min:1, max:999 }), G(s, 'm', '', [['×', 'かける'], ['÷', 'わる']]), N(s, 'n', '同じ数', { min:2, max:100 }), G(s, 'w', 'どちらに？', [['both', '両方'], ['a', 'わられる数だけ'], ['b', 'わる数だけ']]), TG(s, 'ans', '商')] });

tool({ id:'tape', cat:'keisan', name:'テープ図', hint:'テープのはしの丸を動かすと長さが変わります。数をタップすると□になります。', crop:[30, 140, 720],
  init:() => ({ m:'awase', a:12, b:8, n:3, mx:30, h:{}, ti:false }),
  draw(s) {
    const x0 = 70, u = 960 / s.mx, lb = (k, v, x, y, c, z = 44) => { const t = s.h[k] ? '□' : num(v); return Gp(Rc(x - 50, y - 32, 100, 64, 'transparent') + Th(x, y, t, z, c), { k:'h:' + k }); };
    let o = Rc(0, 0, W, H, '#fff');
    if (s.m === 'awase') { const A = s.a * u, Bw = s.b * u, y = 260; o += brace(x0, x0 + A + Bw, y - 14, true) + lb('t', s.a + s.b, x0 + (A + Bw) / 2, y - 76, K.ink) + Rc(x0, y, A, 110, '#f5a09b', { stroke:K.ink, 'stroke-width':4 }) + Rc(x0 + A, y, Bw, 110, '#93bdeb', { stroke:K.ink, 'stroke-width':4 }) + brace(x0, x0 + A, y + 146, false) + brace(x0 + A, x0 + A + Bw, y + 146, false) + lb('a', s.a, x0 + A / 2, y + 206, K.red) + lb('b', s.b, x0 + A + Bw / 2, y + 206, K.blue) + Hd(x0 + A, y + 55, 'a') + Hd(x0 + A + Bw, y + 55, 'b'); const q = k => s.h[k] ? '□' : null;
      if (s.ti) o += Tx(W / 2, 80, `${q('a') || s.a}＋${q('b') || s.b}＝${q('t') || s.a + s.b}`, 52); }
    if (s.m === 'kurabe') { const A = s.a * u, Bw = s.b * u, lo = Math.min(A, Bw), hi = Math.max(A, Bw), y = 180, y2 = 370, ys = A < Bw ? y : y2; o += Rc(x0, y, A, 100, '#f5a09b', { stroke:K.ink, 'stroke-width':4 }) + Rc(x0, y2, Bw, 100, '#93bdeb', { stroke:K.ink, 'stroke-width':4 }) + lb('a', s.a, x0 + A / 2, y - 40, K.red) + lb('b', s.b, x0 + Bw / 2, y2 + 140, K.blue);
      if (hi - lo > 1) o += Rc(x0 + lo, ys, hi - lo, 100, 'none', { stroke:K.soft, 'stroke-width':3, 'stroke-dasharray':'10 8' }) + Ln(x0 + lo, y - 10, x0 + lo, y2 + 110, K.soft, 3, { 'stroke-dasharray':'8 8' }) + Tx(x0 + (lo + hi) / 2, ys + 26, 'ちがい', 22, K.soft) + lb('d', Math.abs(s.a - s.b), x0 + (lo + hi) / 2, ys + 66, K.ink, 38);
      o += Hd(x0 + A, y + 50, 'a') + Hd(x0 + Bw, y2 + 50, 'b2'); if (s.ti) o += Tx(W / 2, 70, `${s.h[s.a > s.b ? 'a' : 'b'] ? '□' : Math.max(s.a, s.b)}－${s.h[s.a > s.b ? 'b' : 'a'] ? '□' : Math.min(s.a, s.b)}＝${s.h.d ? '□' : Math.abs(s.a - s.b)}`, 52); }
    if (s.m === 'bai') { const uu = Math.min(960 / s.n, s.a * u), A = uu, y = 270; o += brace(x0, x0 + A * s.n, y - 14, true) + lb('t', s.a * s.n, x0 + A * s.n / 2, y - 76, K.ink) + range(s.n, i => Rc(x0 + i * A, y, A, 110, i ? '#fdeeb9' : '#f5a09b', { stroke:K.ink, 'stroke-width':4 }) + Tx(x0 + (i + .5) * A, y + 55, s.h.a ? '□' : s.a, Math.min(38, A * .5))) + brace(x0, x0 + A, y + 146, false) + lb('a', s.a, x0 + A / 2, y + 206, K.red) + Tx(x0, y + 262, `1つ分の ${s.n}つ分（${s.n}倍）`, 30, K.soft, 'start') + Hd(x0 + A * s.n, y + 55, 'n'); if (s.ti) o += Tx(W / 2, 80, `${s.h.a ? '□' : s.a}×${s.n}＝${s.h.t ? '□' : s.a * s.n}`, 52); }
    return o;
  },
  on:{ h:{ tap(s, p, [k]) { s.h[k] = !s.h[k]; } }, a:{ down:() => 1, move(s, p) { s.a = clamp(Math.round((p.x - 70) / 960 * s.mx), 1, s.m === 'awase' ? s.mx - s.b : s.mx); } }, b:{ down:() => 1, move(s, p) { s.b = clamp(Math.round((p.x - 70) / 960 * s.mx) - s.a, 1, s.mx - s.a); } }, b2:{ down:() => 1, move(s, p) { s.b = clamp(Math.round((p.x - 70) / 960 * s.mx), 1, s.mx); } }, n:{ down:s => Math.min(960 / s.n, s.a * 960 / s.mx), move(s, p, a, w) { s.n = clamp(Math.round((p.x - 70) / w), 1, 10); } } },
  ctl(s) { const aw = s.m === 'awase', cl = () => { s.a = Math.min(s.a, s.mx - (s.m === 'awase' ? 1 : 0)); s.b = Math.min(s.b, s.m === 'awase' ? s.mx - s.a : s.mx); }; return [G(s, 'm', '', [['awase', 'あわせて'], ['kurabe', 'くらべる'], ['bai', '何倍']], () => { s.h = {}; cl(); }), N(s, 'a', s.m === 'bai' ? '1つ分' : '赤', { min:1, max:aw ? s.mx - s.b : s.mx }), s.m === 'bai' ? N(s, 'n', 'いくつ分', { min:1, max:10 }) : N(s, 'b', '青', { min:1, max:aw ? s.mx - s.a : s.mx }), G(s, 'mx', 'テープの長さ', [[20, '20まで'], [30, '30まで'], [100, '100まで'], [1000, '1000まで']], cl), TG(s, 'ti', '式')]; } });
