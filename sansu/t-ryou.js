'use strict';
/* ===== 量と測定 ===== */
const CM = 34;
const rulerG = (cm, h = 92) => { let d = '', d5 = '', n = ''; for (let i = 0; i <= cm * 10; i++) { const x = f(i * CM / 10); if (i % 10 === 0) { d5 += `M${x} 0v32`; n += Tx(x, 52, i / 10, i % 50 ? 19 : 25, i % 50 ? K.ink : K.red); } else if (i % 5 === 0) d5 += `M${x} 0v24`; else d += `M${x} 0v15`; } return Rc(-16, 0, cm * CM + 32, h, 'rgba(255,240,180,.86)', { rx:6, stroke:'#b08a1c', 'stroke-width':2 }) + Pa(d, 'none', { stroke:K.ink, 'stroke-width':1 }) + Pa(d5, 'none', { stroke:K.ink, 'stroke-width':2 }) + n; };
const mm = v => `${Math.floor(v / 10) ? Math.floor(v / 10) + 'cm' : ''}${v % 10 || !v ? (v >= 10 ? ' ' : '') + v % 10 + 'mm' : ''}`;
tool({ id:'monosashi', cat:'ryou', name:'ものさし', hint:'ものさしを動かして長さをはかろう。オレンジの丸で回せます。物の右はしを動かすと長さが変わります。', crop:[20, 60, 700],
  init:() => ({ o:[{ x:560, y:480, r:0 }], q:[124, 87, 205], c:3, ans:false }), demo:() => ({ o:[{ x:586, y:290, r:0 }], q:[124, 87, 205], c:1, ans:true }),
  draw(s) {
    const it = [(x, y, w) => Rc(x, y - 16, 20, 32, '#f0a0b4', { rx:5 }) + Rc(x + 20, y - 16, w - 60, 32, K.green) + Pg([[x + w - 40, y - 16], [x + w, y], [x + w - 40, y + 16]], '#f3d5a2') + Pg([[x + w - 11, y - 4.5], [x + w, y], [x + w - 11, y + 4.5]], K.ink), (x, y, w) => Rc(x, y - 18, w, 36, '#8fc1ee', { stroke:K.blue, 'stroke-width':2 }), (x, y, w) => Pa(`M${x} ${y - 16}H${x + w}V${y + 16}H${x}l12 -16z`, '#f2a3bf', { stroke:K.pink, 'stroke-width':2 })];
    let o = Rc(0, 0, W, H, '#fff');
    o += range(s.c, i => { const x = 60, y = 110 + i * 100, w = s.q[i] * CM / 10; return it[i](x, y, w) + (s.ans ? Tx(x + w + 26, y, mm(s.q[i]), 34, K.red, 'start') : '') + Gp(Rc(x + w - 34, y - 34, 54, 68, 'transparent'), { k:'q:' + i, class:'g' }); });
    const p = s.o[0]; return o + poseG(p, 0, Gp(Gp(rulerG(30), { transform:'translate(-510 -46)' }), { k:'mv:0', class:'g' }) + Hd(470, 70, 'rot:0'));
  },
  on:{ ...poseOn, q:{ down:() => 1, move(s, p, [i]) { s.q[i] = clamp(Math.round((p.x - 60) / CM * 10), 20, 260); } } },
  ctl:s => [N(s, 'c', '物の数', { min:0, max:3 }), B('長さを変える', () => { s.q = s.q.map(() => rnd(30, 240)); s.ans = false; }, { main:true }), TG(s, 'ans', '答え'), B('ものさしをまっすぐに', () => { s.o[0].r = 0; })] });

const hm = t => { t = ((t % 1440) + 1440) % 1440; return [Math.floor(t / 60), t % 60]; };
const clockT = (id, name, five) => tool({ id, cat:'ryou', name, hint:'長いはり・短いはりを指で回せます。「ここからはかる」で、たった時間がわかります。', crop:[0, 0, 1120],
  init:() => ({ t:five ? 9 * 60 + 35 : 10 * 60 + 10, five, dig:!five, sn:five ? 5 : 1, from:null, ac:0 }),
  draw(s) {
    const x = 350, y = 320, r = s.five ? 248 : 290, t = ((s.t % 1440) + 1440) % 1440, P = (a, q) => [x + q * Math.sin(rad(a)), y - q * Math.cos(rad(a))]; let o = Rc(0, 0, W, H, '#fff') + Ci(x, y, r, '#fff', { stroke:K.ink, 'stroke-width':12 });
    if (s.from != null) { const d = s.t - s.from; if (d > 0) o += Pa(sector(x, y, r - 8, (s.from % 60) * 6 - 90, (s.from % 60) * 6 - 90 + Math.min(360, d * 6)), 'rgba(247,189,43,.38)'); }
    for (let i = 0; i < 60; i++) { const [a, b] = P(i * 6, r - 8), [c, d] = P(i * 6, r - (i % 5 ? 20 : 34)); o += Ln(a, b, c, d, i % 5 ? K.soft : K.ink, i % 5 ? 3 : 7); }
    let nm = ''; for (let i = 1; i <= 12; i++) { const [a, b] = P(i * 30, r - 66); nm += Th(a, b, i, 50); if (s.five) { const [c, d] = P(i * 30, r + 36); o += Tx(c, d, i * 5 % 60, 30, K.red); } }
    const ha = t % 720 / 2, ma = t % 60 * 6, h = P(ha, r * .5), m = P(ma, r * .82);
    o += Gp(Ln(x, y, h[0], h[1], K.blue, 18, { 'stroke-linecap':'round' }) + Ln(x, y, ...P(ha, r * .6), 'transparent', 70), { k:'hh', class:'g' }) + Gp(Ln(x, y, m[0], m[1], K.red, 11, { 'stroke-linecap':'round' }) + Ln(...P(ma, r * .3), ...P(ma, r * .95), 'transparent', 64), { k:'mh', class:'g' }) + nm + Ci(x, y, 16, K.ink);
    const [H1, M] = hm(t), am = H1 < 12;
    if (s.dig) o += Tx(885, 150, am ? '午前' : '午後', 44, K.soft) + Tx(885, 235, `${H1 % 12}時${M ? M + '分' : ''}`, 84); else o += Tx(885, 200, '何時何分？', 48, K.soft);
    if (s.from != null) { const d = s.t - s.from, [a, b] = hm(s.from); o += Rc(700, 330, 370, 200, '#fdeeb9', { rx:14 }) + Tx(885, 370, `${a < 12 ? '午前' : '午後'}${a % 12}時${b ? b + '分' : ''}から`, 28) + Tx(885, 445, `${Math.floor(Math.abs(d) / 60) ? Math.floor(Math.abs(d) / 60) + '時間' : ''}${Math.abs(d) % 60 || !d ? Math.abs(d) % 60 + '分' : ''}`, 60, K.red) + Tx(885, 502, d < 0 ? '前' : 'たった時間', 26, K.soft); }
    return o;
  },
  on:(() => { const an = p => Math.atan2(p.x - 350, 320 - p.y) * 180 / Math.PI, dr = k => ({ down:(s, p) => ({ a:an(p), raw:s.t }), move(s, p, _, c) { let d = an(p) - c.a; if (d > 180) d -= 360; if (d < -180) d += 360; c.a = an(p); c.raw += d * k; s.t = Math.round(c.raw / s.sn) * s.sn; } }); return { mh:dr(1 / 6), hh:dr(2) }; })(),
  ctl(s) { const add = n => B((n > 0 ? '＋' : '−') + (Math.abs(n) === 60 ? '1時間' : Math.abs(n) + '分'), () => { s.t += n; }); return [add(-60), add(-5), add(-1), add(1), add(5), add(60), G(s, 'sn', '動きかた', [[1, '1分ずつ'], [5, '5分ずつ']], () => { s.t = Math.round(s.t / s.sn) * s.sn; }), TG(s, 'dig', '時こくを見せる'), TG(s, 'five', '5分の数字'), s.from == null ? B('ここからはかる', () => { s.from = s.t; }) : B('はかるのをやめる', () => { s.from = null; }), B('午前・午後', () => { s.t += s.t % 1440 < 720 ? 720 : -720; if (s.from != null) s.from = null; }), B('今の時こく', () => { const d = new Date(); s.t = d.getHours() * 60 + d.getMinutes(); s.from = null; })]; } });
clockT('tokei', '時計', false);
clockT('tokei5', '時計（5分の目もりつき）', true);

const kg = g => g >= 1000 ? `${Math.floor(g / 1000)}kg${g % 1000 ? ' ' + g % 1000 + 'g' : ''}` : g + 'g';
const MONO2 = [['りんご', 300, '#e2574c', 'c'], ['みかん', 100, '#f39a2b', 'c'], ['本', 450, '#4b86c6', 'r'], ['ノート', 120, '#7fbf8f', 'r'], ['さとう', 1000, '#eadfce', 'r'], ['ボール', 260, '#e8c94a', 'c'], ['おもり', 500, '#8b98a1', 'r'], ['消しゴム', 20, '#d8e3ea', 'r']];
tool({ id:'hakari', cat:'ryou', name:'はかり', hint:'物をタップすると、はかりにのります。もう一度タップでおります。はりを直接回すこともできます。', crop:[0, 0, 1120],
  init:() => ({ cap:1000, on:[], ex:0, show:false, nm:true }), demo:() => ({ cap:1000, on:[0, 1], ex:0, show:true, nm:true }),
  tot:s => s.on.reduce((a, i) => a + MONO2[i][1], 0) + s.ex,
  draw(s) {
    const x = 330, y = 400, r = 205, t = this.tot(s), over = t > s.cap, a = Math.min(t, s.cap) / s.cap * 360, P = (d, q) => [x + q * Math.sin(rad(d)), y - q * Math.cos(rad(d))], st = { 1000:5, 2000:10, 4000:20 }[s.cap], lab = { 1000:100, 2000:200, 4000:500 }[s.cap];
    let o = Rc(0, 0, W, H, '#fff') + Pa(`M${x - 235} 634L${x - 200} 190H${x + 200}L${x + 235} 634Z`, '#d5e6f8', { stroke:K.ink, 'stroke-width':4 }) + Rc(x - 20, 156, 40, 36, '#9fb2bf') + Rc(x - 220, 142, 440, 18, '#6f828f', { rx:8 }) + Ci(x, y, r + 14, '#fff', { stroke:K.ink, 'stroke-width':4 });
    let d1 = '', d2 = '', d3 = ''; for (let g = 0; g < s.cap; g += st) { const k = g / st, big = g % lab === 0, mid = k % 10 === 0, hf = k % 2 === 0, [p, q] = P(g / s.cap * 360, r + 8), [u, v] = P(g / s.cap * 360, r - (big ? 24 : mid ? 18 : hf ? 9 : 3)); const z = `M${f(p)} ${f(q)}L${f(u)} ${f(v)}`; if (big) d3 += z; else if (mid) d2 += z; else d1 += z; }
    o += Pa(d1, 'none', { stroke:K.soft, 'stroke-width':1.3 }) + Pa(d2, 'none', { stroke:K.ink, 'stroke-width':2.5 }) + Pa(d3, 'none', { stroke:K.ink, 'stroke-width':4 });
    let nm = ''; for (let g = 0; g < s.cap; g += lab) { const [p, q] = P(g / s.cap * 360, r - 54); nm += Th(p, q, g === 0 ? '0' : g % 1000 === 0 ? g / 1000 + 'kg' : g > 1000 ? num(g / 1000) + 'kg' : g + 'g', 21); }
    const n = P(a, r - 6); o += Tx(x, y + 78, `${s.cap / 1000}kgまで`, 24, K.soft) + Gp(Ln(x, y, ...P(a, r), 'transparent', 60) + Ln(x, y, n[0], n[1], K.red, 7, { 'stroke-linecap':'round' }), { k:'nd', class:'g' }) + nm + Ci(x, y, 15, K.red);
    let cx = x - (s.on.length - 1) * 34; o += s.on.map((i, k) => { const [nm, , c, sh] = MONO2[i], z = 32, X = cx + k * 68; return Gp((sh === 'c' ? Ci(X, 142 - z, z, c, { stroke:K.ink, 'stroke-width':2 }) : Rc(X - z, 142 - 2 * z, 2 * z, 2 * z, c, { rx:4, stroke:K.ink, 'stroke-width':2 })) + Th(X, 142 - z, nm.slice(0, 4), 15, K.ink), { k:'it:' + i }); }).join('');
    o += (over ? Tx(x, 32, 'はかれる重さを こえているよ', 28, K.red) : s.show ? Tx(x, 32, kg(t) + (t >= 1000 ? `（${t}g）` : ''), 42, K.red) : '');
    return o + range(8, i => { const X = 620 + (i % 2) * 244, Y = 30 + Math.floor(i / 2) * 148, [nm, g, c, sh] = MONO2[i], u = s.on.includes(i); return Gp(Rc(X, Y, 230, 134, u ? '#fdeeb9' : '#f4f8f5', { rx:12, stroke:u ? K.orange : K.line, 'stroke-width':u ? 5 : 2 }) + (sh === 'c' ? Ci(X + 52, Y + 66, 32, c, { stroke:K.ink, 'stroke-width':2 }) : Rc(X + 20, Y + 34, 64, 64, c, { rx:4, stroke:K.ink, 'stroke-width':2 })) + Tx(X + 100, Y + (s.nm ? 46 : 66), nm, 27, K.ink, 'start') + (s.nm ? Tx(X + 100, Y + 92, kg(g), 28, K.soft, 'start') : ''), { k:'it:' + i }); });
  },
  on:{ it:{ tap(s, p, [i]) { i = +i; const k = s.on.indexOf(i); if (k < 0) s.on.push(i); else s.on.splice(k, 1); } },
    nd:{ down(s, p) { return { a:Math.atan2(p.x - 330, 400 - p.y) * 180 / Math.PI, g:Math.min(s.cap, cur.tot(s)) }; }, move(s, p, _, c) { const a = Math.atan2(p.x - 330, 400 - p.y) * 180 / Math.PI; let d = a - c.a; if (d > 180) d -= 360; if (d < -180) d += 360; c.a = a; c.g = clamp(c.g + d / 360 * s.cap, 0, s.cap); const st = s.cap / 200, base = cur.tot(s) - s.ex; s.ex = Math.max(0, Math.round(c.g / st) * st - base); } } },
  ctl:s => [G(s, 'cap', 'はかり', [[1000, '1kg'], [2000, '2kg'], [4000, '4kg']]), N(s, 'ex', 'ほかの重さ', { max:4000, step:s.cap / 200, unit:'g' }), TG(s, 'show', '重さを見せる'), TG(s, 'nm', '物の重さを見せる'), B('ぜんぶおろす', () => { s.on = []; s.ex = 0; }), B('何gかな？', () => { s.on = []; s.ex = rnd(1, 199) * s.cap / 200; s.show = false; }, { main:true })] });

tool({ id:'kasa', cat:'ryou', name:'水のかさ', hint:'水の上を上下に動かすと、かさが変わります。', crop:[0, 20, 1120],
  init:() => ({ L:[1000, 600, 300], D:[70, 40, 0], nL:2, nD:1, sn:100, show:true }),
  tot:s => s.L.slice(0, s.nL).reduce((a, b) => a + b, 0) + s.D.slice(0, s.nD).reduce((a, b) => a + b, 0),
  pos(s) { const w = s.nL * 200 + s.nD * 130; let x = Math.max(40, 400 - w / 2); const r = []; for (let i = 0; i < s.nL; i++, x += 200) r.push(['L', i, x, 170, 100, 380, 1000]); for (let i = 0; i < s.nD; i++, x += 130) r.push(['D', i, x, 100, 290, 190, 100]); return r; },
  draw(s) {
    const t = this.tot(s); return Rc(0, 0, W, H, '#fff') + Rc(0, 480, 800, 8, K.line) + this.pos(s).map(([k, i, x, w, y, h, m]) => { const v = s[k][i], yy = y + h - v / m * h; return Rc(x, yy, w, y + h - yy, '#8ecbf2') + Ln(x, yy, x + w, yy, K.blue, 5) + Pa(`M${x} ${y - 12}V${y + h}H${x + w}V${y - 12}`, 'none', { stroke:K.ink, 'stroke-width':6, 'stroke-linejoin':'round' })
      + range(11, j => Ln(x, y + j * h / 10, x + (j % 5 ? w * .22 : w * .4), y + j * h / 10, K.ink, j % 5 ? 2.5 : 4)) + Tx(x + w / 2, y + h + 44, k === 'L' ? '1Lます' : '1dLます', k === 'L' ? 30 : 24) + (s.show ? Th(x + w * .68, clamp(yy - 24, y + 14, y + h - 20), k === 'L' ? (v % 100 ? v + 'mL' : v === 1000 ? '1L' : v / 100 + 'dL') : v === 100 ? '1dL' : v + 'mL', k === 'L' ? 28 : 22, K.blue) : '') + Rc(x - 8, y - 40, w + 16, h + 60, 'transparent', { k:`lv:${k}:${i}`, class:'g' }); }).join('')
      + Rc(810, 60, 290, 440, '#f1f8fd', { rx:14 }) + Tx(955, 105, 'ぜんぶで', 28, K.soft) + (s.show ? Tx(955, 180, [[1000, 'L'], [100, 'dL'], [1, 'mL']].map(([u, n], i) => { const q = i === 0 ? Math.floor(t / 1000) : i === 1 ? Math.floor(t % 1000 / 100) : t % 100; return q ? q + n : ''; }).filter(Boolean).join(' ') || '0L', t % 100 ? 34 : 46, K.red) + [`${num(t / 1000)}L`, `${num(t / 100)}dL`, `${t}mL`].map((q, i) => Tx(955, 270 + i * 74, '＝ ' + q, 42, K.blue)).join('') : Tx(955, 280, '？', 120, K.blue));
  },
  on:{ lv:{ down:() => 1, move(s, p, [k, i]) { const q = cur.pos(s).find(z => z[0] === k && z[1] === +i), m = q[6], sn = k === 'L' ? s.sn : 10; s[k][i] = clamp(Math.round((q[4] + q[5] - p.y) / q[5] * m / sn) * sn, 0, m); } } },
  ctl:s => [N(s, 'nL', '1Lます', { min:0, max:3 }), N(s, 'nD', '1dLます', { min:0, max:3 }), G(s, 'sn', '1Lますの動き', [[100, '1dLずつ'], [10, '10mLずつ']], () => { s.L = s.L.map(v => Math.round(v / s.sn) * s.sn); }), TG(s, 'show', 'かさを見せる'), B('からにする', () => { s.L = [0, 0, 0]; s.D = [0, 0, 0]; }), B('おまかせ', () => { s.L = s.L.map((v, i) => i < s.nL - 1 ? 1000 : rnd(1, 9) * 100); s.D = s.D.map(() => rnd(1, 10) * 10); })] });

/* 単位換算：いちばん小さい単位を1として、位の表に数字を置く */
const TANI = { naga:['長さ', 8, [['km', 6], ['m', 3], ['cm', 1], ['mm', 0]], '3200000', 1], omo:['重さ', 10, [['t', 9], ['kg', 6], ['g', 3], ['mg', 0]], '1500000', 1], kasa:['かさ・体積', 8, [['kL・m³', 6], ['L', 3], ['dL', 2], ['mL・cm³', 0]], '1800', 1], men:['面積', 12, [['km²', 10], ['ha', 8], ['a', 6], ['m²', 4], ['cm²', 0]], '25000000', 1] };
const tRead = (d, e) => { let a = d.slice(0, d.length - e).replace(/^0+(?=.)/, '') || '0', b = e ? d.slice(-e).replace(/0+$/, '') : ''; return a + (b ? '.' + b : ''); };
tool({ id:'tani', cat:'ryou', name:'単位換算表', hint:'単位をタップすると、小数点の場所が動きます。▲▼で数字を変えられます。', crop:[0, 0, 1120],
  init:() => ({ m:'naga', u:1, d:'03200000', all:true }),
  draw(s) {
    const [, n, us] = TANI[s.m], cw = Math.min(110, 1060 / n), x0 = W / 2 - n * cw / 2, ue = us[s.u][1]; let o = Rc(0, 0, W, H, '#fff');
    o += range(n, i => { const e = n - 1 - i, x = x0 + i * cw, m = x + cw / 2, un = us.findIndex(q => q[1] === e), on = un === s.u;
      return (un >= 0 ? Gp(Rc(x + 2, 30, cw - 4, 66, on ? K.red : COLS[1], { rx:8 }) + Tx(m, 63, us[un][0], us[un][0].length > 3 ? 17 : 30, '#fff'), { k:'u:' + un }) : '') + Rc(x, 104, cw, 230, e >= ue ? '#fdeeb9' : '#f4f8f5', { stroke:K.ink, 'stroke-width':un >= 0 ? 3 : 1.5 })
        + Gp(Rc(x + 3, 107, cw - 6, 54, 'transparent') + Pg([[m, 120], [m + 17, 148], [m - 17, 148]], K.soft), { k:`d:${i}:1` }) + Gp(Rc(x + 3, 277, cw - 6, 54, 'transparent') + Pg([[m, 318], [m + 17, 290], [m - 17, 290]], K.soft), { k:`d:${i}:-1` }) + Tx(m, 219, s.d[i], 64, i < s.d.search(/[1-9]|$/) && e > ue ? '#c5cec9' : K.ink); });
    if (ue > 0) o += Ci(x0 + (n - ue) * cw, 252, 12, K.red);
    o += Tx(W / 2, 400, `${tRead(s.d, ue)}${us[s.u][0]}`, 62, K.red);
    if (s.all) { const l = us.filter((_, i) => i !== s.u), w = 1080 / 2; o += l.map(([nm, e], i) => { const t = '＝ ' + tRead(s.d, e) + nm; return Tx(60 + (i % 2) * w, 488 + Math.floor(i / 2) * 76, t, t.length > 18 ? 28 : 40, K.blue, 'start'); }).join(''); }
    return o;
  },
  on:{ u:{ tap(s, p, [i]) { s.u = +i; } }, d:{ tap(s, p, [i, v]) { const a = [...s.d]; a[i] = (+a[i] + +v + 10) % 10; s.d = a.join(''); } } },
  ctl(s) { const [, n, us] = TANI[s.m], e = us[s.u][1], st = 10 ** -Math.min(e, 6), o = { v:+tRead(s.d, e) }; return [G(s, 'm', '', Object.keys(TANI).map(k => [k, TANI[k][0]]), k => { s.u = 1; s.d = TANI[k][3].padStart(TANI[k][1], '0'); }),
    B('数を入れる', () => askNum(`数（${us[s.u][0]}）`, 0, 10 ** Math.min(n - e, 8) - 1, st, v => { v = clamp(v, 0, 10 ** Math.min(n - e, 8) - 1); s.d = String(Math.round(v * 10 ** e)).padStart(n, '0').slice(-n); redraw(); }), { main:true }), G(s, 'u', '読む単位', us.map((q, i) => [i, q[0]])), TG(s, 'all', 'ほかの単位')]; } });
