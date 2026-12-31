'use strict';
/* ===== 表・グラフ ===== */
const pctInit = blank => () => ({ d:[['ドッジボール', 40], ['サッカー', 25], ['なわとび', 20], ['その他', 15]], blank, lab:true });
const cum = d => { let t = 0; return [0, ...d.map(q => t += q[1])]; };
const legend = (s, x, y, w) => s.d.map((q, i) => Gp(Rc(x, y + i * 58, w, 52, TINT[i % 8], { rx:8 }) + Rc(x + 10, y + 12 + i * 58, 28, 28, COLS[i % 8], { rx:4 }) + Tx(x + 50, y + 26 + i * 58, q[0], q[0].length > 6 ? 20 : 25, K.ink, 'start') + Tx(x + w - 14, y + 26 + i * 58, q[1] + '%', 26, K.ink, 'end'), { k:'nm:' + i })).join('');
const pctCtl = (s, kind) => [TG(s, 'blank', '目もりだけ'), !s.blank && TG(s, 'lab', '名前と%'), !s.blank && B('項目をふやす', () => { const l = s.d.reduce((a, q, i) => q[1] > s.d[a][1] ? i : a, 0), h = Math.floor(s.d[l][1] / 2); s.d[l][1] -= h; s.d.push(['項目' + (s.d.length + 1), h]); }, { dis:s.d.length >= 8 }), !s.blank && B('へらす', () => { const q = s.d.pop(); s.d[s.d.length - 1][1] += q[1]; }, { dis:s.d.length <= 2 }), !s.blank && B('大きい順にする', () => { const o = s.d.filter(q => q[0] === 'その他'); s.d = s.d.filter(q => q[0] !== 'その他').sort((a, b) => b[1] - a[1]).concat(o); })];
const nmOn = { tap(s, p, [i]) { askText('項目の名前', s.d[i][0], v => { s.d[i][0] = v; }); } };
const setB = (s, i, v) => { const c = cum(s.d); v = clamp(v, c[i] + 1, c[i + 2] - 1); s.d[i][1] = v - c[i]; s.d[i + 1][1] = c[i + 2] - v; };
tool({ id:'obi', cat:'graph', name:'帯グラフ', hint:'さかい目の丸を動かすと割合が変わります。下の項目をタップすると名前を変えられます。', crop:[40, 20, 1060], init:pctInit(false),
  draw(s) {
    const x0 = 60, w = 1000, y = 130, h = 150, c = cum(s.d); let o = Rc(0, 0, W, H, '#fff');
    for (let i = 0; i <= 100; i++) { const x = x0 + i * w / 100, l = i % 10 === 0 ? 30 : i % 5 === 0 ? 21 : 12; o += Ln(x, y - l, x, y, i % 10 ? K.soft : K.ink, i % 10 ? 1.8 : 3.5) + (i % 10 ? '' : Tx(x, y - 52, i + (i === 100 ? '%' : ''), 26)); }
    if (!s.blank) { o += s.d.map((q, i) => { const x = x0 + c[i] * w / 100, a = q[1] * w / 100; return Rc(x, y, a, h, COLS[i % 8], { stroke:'#fff', 'stroke-width':3 }) + (s.lab ? (a > 90 ? Th(x + a / 2, y + 54, q[0], Math.min(28, a / q[0].length * .95), K.ink) + Th(x + a / 2, y + 100, q[1] + '%', 34, K.ink) : Th(x + a / 2, y + 75, q[1], 22, K.ink)) : ''); }).join('') + s.d.slice(1).map((_, i) => Hd(x0 + c[i + 1] * w / 100, y + h + 8, 'bd:' + i, K.ink, 15)).join(''); }
    o += Rc(x0, y, w, h, 'none', { stroke:K.ink, 'stroke-width':4 });
    if (s.blank) o += Rc(x0, 400, w, h, 'none', { stroke:K.ink, 'stroke-width':4 }) + range(101, i => { const x = x0 + i * w / 100, l = i % 10 === 0 ? 30 : i % 5 === 0 ? 21 : 12; return Ln(x, 400 - l, x, 400, i % 10 ? K.soft : K.ink, i % 10 ? 1.8 : 3.5) + (i % 10 ? '' : Tx(x, 348, i + (i === 100 ? '%' : ''), 26)); }) + Tx(W / 2, 600, 'ペンで 線をひいて 帯グラフを かこう', 26, K.soft);
    else { const n = s.d.length; o += Gp(legend({ d:s.d.slice(0, 4) }, 60, 370, 480)) + s.d.slice(4).map((q, i) => Gp(legend({ d:[q] }, 580, 370 + i * 58, 480).replace(/data-k="nm:0"/, `data-k="nm:${i + 4}"`).split(TINT[0]).join(TINT[i + 4]).split(COLS[0]).join(COLS[i + 4]))).join(''); }
    return o;
  },
  on:{ nm:nmOn, bd:{ down:() => 1, move(s, p, [i]) { setB(s, +i, Math.round((p.x - 60) / 10)); } } }, ctl:s => pctCtl(s) });
tool({ id:'engraph', cat:'graph', name:'円グラフ', hint:'さかい目の丸を動かすと割合が変わります。右の項目をタップすると名前を変えられます。', crop:[0, 20, 1080], init:pctInit(false),
  draw(s) {
    const x = s.blank ? 560 : 340, y = 325, r = 240, c = cum(s.d), A = v => v * 3.6 - 90, P = (v, q) => [x + q * Math.cos(rad(A(v))), y + q * Math.sin(rad(A(v)))]; let o = Rc(0, 0, W, H, '#fff');
    if (!s.blank) o += s.d.map((q, i) => Pa(sector(x, y, r, A(c[i]), A(c[i + 1])), COLS[i % 8], { stroke:'#fff', 'stroke-width':3 })).join('') + (s.lab ? s.d.map((q, i) => { const [a, b] = P((c[i] + c[i + 1]) / 2, r * .66); return q[1] > 11 ? Th(a, b - 16, q[0], q[0].length > 5 ? 21 : 26, K.ink) + Th(a, b + 18, q[1] + '%', 30, K.ink) : Th(a, b, q[1], 20, K.ink); }).join('') : '');
    o += Ci(x, y, r, 'none', { stroke:K.ink, 'stroke-width':4 }); for (let i = 0; i < 100; i++) { const l = i % 10 === 0 ? 24 : i % 5 === 0 ? 17 : 10; o += Ln(...P(i, r), ...P(i, r + l), i % 10 ? K.soft : K.ink, i % 10 ? 2 : 4) + (i % 10 ? '' : Tx(...P(i, r + 48), i ? i : '0', 25)); }
    if (s.blank) o += Ci(x, y, 5, K.ink) + Ln(x, y, x, y - r, K.ink, 3); else o += s.d.slice(1).map((_, i) => Hd(...P(c[i + 1], r - 14), 'bd:' + i, K.ink, 15)).join('') + legend(s, 720, 70, 370);
    return o;
  },
  on:{ nm:nmOn, bd:{ down:() => 1, move(s, p, [i]) { let v = (Math.atan2(p.y - 325, p.x - 340) * 180 / Math.PI + 90) / 3.6; if (v < 0) v += 100; const c = cum(s.d)[+i + 1]; if (Math.abs(v - c) > 50) v = v > c ? 0 : 100; setB(s, +i, Math.round(v)); } } }, ctl:s => pctCtl(s) });

const GX = 120, GY = 560, GW = 950, GH = 460;
tool({ id:'hougraph', cat:'graph', name:'方眼グラフ用紙', hint:'グラフの上の丸を上下に動かします。下の名前やいちばん上の題をタップすると、書きかえられます。', crop:[20, 0, 1100],
  init:() => ({ k:'bar', n:6, u:1, ti:'題', yt:'（人）', nm:['月', '火', '水', '木', '金', '土', '日', 'A', 'B', 'C', 'D', 'E'], v:[8, 5, 12, 9, 15, 6, 4, 7, 10, 3, 11, 13], val:false }),
  draw(s) {
    const cw = GW / s.n, gy = GH / 20; let o = Rc(0, 0, W, H, '#fff');
    if (s.k === 'paper') return o + gridL(40, 20, 1040, 600, 20, '#cfe6d6', 1) + gridL(40, 20, 1040, 600, 100, '#6fb38a', 2.5);
    o += gridL(GX, GY - GH, GW, GH, GH / 20, '#cfe6d6', 1.2) + range(5, j => Ln(GX, GY - j * 5 * gy, GX + GW, GY - j * 5 * gy, '#8cc4a0', 2)) + range(5, j => Tx(GX - 14, GY - j * 5 * gy, num(j * 5 * s.u), 25, K.ink, 'end'));
    const P = arr(s.n, i => [GX + (i + .5) * cw, GY - Math.min(20, s.v[i]) * gy]);
    if (s.k === 'bar') o += P.map((p, i) => Rc(p[0] - cw * .3, p[1], cw * .6, GY - p[1], K.blue)).join(''); else o += P.map(p => Ln(p[0], GY, p[0], GY - GH, '#cfe6d6', 1.5)).join('') + Pa('M' + P.map(p => p.map(f).join(' ')).join('L'), 'none', { stroke:K.red, 'stroke-width':5, 'stroke-linejoin':'round' });
    o += Pa(`M${GX} ${GY - GH - 8}V${GY}H${GX + GW}`, 'none', { stroke:K.ink, 'stroke-width':4 });
    o += P.map((p, i) => Gp(Rc(p[0] - cw / 2, GY - GH - 20, cw, GH + 20, 'transparent') + Ci(p[0], p[1], 13, s.k === 'bar' ? K.orange : K.red, { stroke:'#fff', 'stroke-width':4 }), { k:'v:' + i, class:'g' }) + (s.val ? Th(p[0], p[1] - 32, num(s.v[i] * s.u), 26, K.ink) : '') + Gp(Rc(p[0] - cw / 2, GY + 4, cw, 56, 'transparent') + Tx(p[0], GY + 32, s.nm[i], Math.min(28, cw / Math.max(1, s.nm[i].length) * .95)), { k:'nm:' + i })).join('');
    return o + Gp(Rc(260, 6, 600, 62, 'transparent') + Tx(560, 38, s.ti, 36), { k:'ti' }) + Gp(Rc(20, 40, 150, 52, 'transparent') + Tx(95, 68, s.yt, 24), { k:'yt' });
  },
  on:{ v:{ down:() => 1, move(s, p, [i]) { s.v[i] = clamp(Math.round((GY - p.y) / (GH / 20)), 0, 20); }, tap(s, p, [i]) { s.v[i] = clamp(Math.round((GY - p.y) / (GH / 20)), 0, 20); } }, nm:{ tap(s, p, [i]) { askText('名前', s.nm[i], v => { s.nm[i] = v; }); } }, ti:{ tap(s) { askText('グラフの題', s.ti, v => { s.ti = v; }); } }, yt:{ tap(s) { askText('たてのじくの単位', s.yt, v => { s.yt = v; }); } } },
  ctl:s => [G(s, 'k', '', [['bar', 'ぼうグラフ'], ['line', '折れ線グラフ'], ['paper', '用紙だけ']]), s.k !== 'paper' && N(s, 'n', '項目の数', { min:2, max:12 }), s.k !== 'paper' && G(s, 'u', '1目もり', [1, 2, 5, 10, 50, 100].map(v => [v, String(v)])), s.k !== 'paper' && TG(s, 'val', '数を見せる'), s.k !== 'paper' && B('ぜんぶ0にする', () => { s.v = s.v.map(() => 0); })] });

tool({ id:'hirei', cat:'graph', name:'比例・反比例の表', hint:'表の数を2つタップすると、何倍になっているか矢印で見られます。', crop:[10, 0, 1100],
  init:() => ({ m:'hi', a:3, i:0, j:2, p:0, hide:false, g:true, ar:true }),
  draw(s) {
    const hi = s.m === 'hi', n = 8, x0 = 150, cw = 115, y0 = 90, h = 76, yv = x => hi ? s.a * x : s.a / x, X = i => x0 + (i + .5) * cw, r = v => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9; let o = Rc(0, 0, W, H, '#fff');
    ['x', 'y'].forEach((t, k) => { o += Rc(30, y0 + k * h, x0 - 30, h, K.ink, { stroke:'#fff', 'stroke-width':2 }) + Tx((30 + x0) / 2, y0 + (k + .5) * h, t, 42, '#fff', 'middle', { 'font-family':'Georgia,serif', 'font-style':'italic' }); });
    o += range(n, i => { const on = i === s.i || i === s.j; return Gp(Rc(x0 + i * cw, y0, cw, h, on ? '#fdeeb9' : '#fff', { stroke:K.ink, 'stroke-width':2 }) + Tx(X(i), y0 + h / 2, i + 1, 36) + Rc(x0 + i * cw, y0 + h, cw, h, on ? '#fdeeb9' : '#fff', { stroke:K.ink, 'stroke-width':2 }) + (s.hide && !on ? Tx(X(i), y0 + 1.5 * h, '□', 36, K.soft) : r(yv(i + 1)) ? Tx(X(i), y0 + 1.5 * h, num(yv(i + 1)), 34, K.red) : Fr(X(i), y0 + 1.5 * h, s.a / gcd(s.a, i + 1), (i + 1) / gcd(s.a, i + 1), 25, K.red)), { k:'c:' + i }); });
    if (s.ar && s.i !== s.j) { const a = Math.min(s.i, s.j), b = Math.max(s.i, s.j), g = gcd(a + 1, b + 1), p = (b + 1) / g, q = (a + 1) / g, up = q === 1 ? `×${p}` : `×${p}/${q}`, dn = hi ? up : `×${q}/${p}`, yb = y0 + 2 * h + 6, m = (X(a) + X(b)) / 2;
      o += arc(X(a), X(b), y0 - 6, 34, up, K.blue) + Pa(`M${X(a)} ${yb}Q${m} ${yb + 68} ${X(b)} ${yb}`, 'none', { stroke:K.red, 'stroke-width':4 }) + arrowH(X(b), yb, Math.atan2(-68, X(b) - m), K.red, 18) + Th(m, yb + 52, dn, 28, K.red); }
    if (s.g) { const gx = 90, gy = 616, w = 520, gh = 296, mx = hi ? s.a * 8 : s.a, top = [5, 10, 20, 40, 60, 80, 100, 200].find(v => v >= mx) || mx, Q = (x, y) => [gx + x / 8 * w, gy - y / top * gh]; o += range(9, i => Ln(...Q(i, 0), ...Q(i, top), '#cfe6d6', 1.5)) + range(11, i => Ln(...Q(0, top * i / 10), ...Q(8, top * i / 10), i % 5 ? '#e0efe5' : '#a9d3b7', 1.5)) + Pa(`M${gx} ${gy - gh - 14}V${gy}H${gx + w + 20}`, 'none', { stroke:K.ink, 'stroke-width':3 }) + [0, .5, 1].map(k => Tx(gx - 10, gy - k * gh, num(top * k), 20, K.ink, 'end')).join('') + range(8, i => Tx(Q(i + 1, 0)[0], gy + 14, i + 1, 18));
      if (hi) o += Ln(...Q(0, 0), ...Q(8, yv(8)), K.red, 4); else { let d = ''; for (let x = 1; x <= 8.001; x += .1) d += (d ? 'L' : 'M') + Q(x, yv(x)).map(f).join(' '); o += Pa(d, 'none', { stroke:K.red, 'stroke-width':4 }); }
      o += range(8, i => Ci(...Q(i + 1, yv(i + 1)), i === s.i || i === s.j ? 11 : 6, i === s.i || i === s.j ? K.orange : K.red, { stroke:'#fff', 'stroke-width':2 })); }
    const x = s.g ? 870 : 560; return o + Rc(x - 220, 340, 440, 270, '#e2f3f3', { rx:14 }) + Tx(x, 385, hi ? 'y は x に 比例する' : 'y は x に 反比例する', 32) + Tx(x, 455, hi ? `y ＝ ${s.a} × x` : `y ＝ ${s.a} ÷ x`, 50, K.red) + Tx(x, 525, hi ? 'x が 2倍、3倍… になると' : 'x が 2倍、3倍… になると', 25, K.soft) + Tx(x, 566, hi ? 'y も 2倍、3倍… になる' : 'y は 1/2、1/3… になる', 25, K.soft);
  },
  on:{ c:{ tap(s, p, [i]) { i = +i; if (s.p) s.j = i; else { s.i = i; s.j = i; } s.p = 1 - s.p; } } },
  ctl:s => [G(s, 'm', '', [['hi', '比例'], ['han', '反比例']], () => { s.a = s.m === 'hi' ? 3 : 24; }), N(s, 'a', 'きまった数', { min:1, max:s.m === 'hi' ? 25 : 200 }), TG(s, 'ar', '何倍の矢印'), TG(s, 'g', 'グラフ'), TG(s, 'hide', 'y をかくす')] });
