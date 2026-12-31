'use strict';
/* ===== 共通ツール ===== */
tool({ id:'hougan', cat:'kyotsu', name:'方眼ノート', pen:true, hint:'ペンで書けます。「数字を入れる」にすると、マスをタップして数字を入れられます（もう一度タップで消えます）。', crop:[0, 0, 560],
  init:() => ({ z:64, dot:true, m:'pen', ch:'1', c:{} }),
  demo:() => ({ z:64, dot:true, m:'pen', c:{ '64:1,1':'3', '64:2,1':'8', '64:3,1':'＋', '64:4,1':'2', '64:5,1':'5', '64:2,3':'6', '64:3,3':'3' } }),
  draw(s) {
    const z = s.z, nx = Math.floor((W - 16) / z), ny = Math.floor((H - 16) / z), x0 = (W - nx * z) / 2, y0 = (H - ny * z) / 2;
    let o = Rc(0, 0, W, H, '#fff');
    if (s.dot) { let d = ''; for (let i = 0; i < nx; i++) d += `M${x0 + (i + .5) * z} ${y0}v${ny * z}`; for (let j = 0; j < ny; j++) d += `M${x0} ${y0 + (j + .5) * z}h${nx * z}`; o += Pa(d, 'none', { stroke:'#b9dcc6', 'stroke-width':1.5, 'stroke-dasharray':'3 5' }); }
    o += gridL(x0, y0, nx * z, ny * z, z, '#79b892', 2);
    for (const k in s.c) { const [q, r] = k.split(':'); if (+q !== z) continue; const [i, j] = r.split(',').map(Number); o += Tx(x0 + (i + .5) * z, y0 + (j + .5) * z, s.c[k], z * .72); }
    return s.m === 'num' ? o + Rc(x0, y0, nx * z, ny * z, 'transparent', { k:'cell' }) : o;
  },
  on:{ cell:{ tap(s, p) { const z = s.z, nx = Math.floor((W - 16) / z), ny = Math.floor((H - 16) / z), i = Math.floor((p.x - (W - nx * z) / 2) / z), j = Math.floor((p.y - (H - ny * z) / 2) / z), k = `${z}:${i},${j}`; if (s.c[k] === s.ch) delete s.c[k]; else s.c[k] = s.ch; } } },
  ctl:s => [G(s, 'm', '', [['pen', 'ペンで書く'], ['num', '数字を入れる']], v => setPen(v === 'pen')),
    s.m === 'num' && G(s, 'ch', '', [...'0123456789＋－×÷＝.'].map(c => [c, c])),
    G(s, 'z', 'マスの大きさ', [[40, '小'], [64, '中'], [96, '大']]), TG(s, 'dot', '点線')] });

tool({ id:'keisan-note', cat:'kyotsu', name:'計算ノート', pen:true, hint:'式・筆算・答えを書くノートです。問題の数を変えられます。', crop:[0, 0, 1120],
  init:() => ({ n:2, g:true }),
  draw(s) {
    const [cx, cy] = { 1:[1, 1], 2:[2, 1], 4:[2, 2] }[s.n], w = (W - 24) / cx, h = (H - 24) / cy;
    return Rc(0, 0, W, H, '#fff') + range(s.n, i => {
      const x = 12 + (i % cx) * w + 6, y = 12 + Math.floor(i / cx) * h + 6, a = w - 12, b = h - 12, t = s.n === 4 ? 62 : 92, m = b - 2 * t, st = s.n === 4 ? 38 : 52;
      const nx = Math.floor((a - 8) / st), ny = Math.floor((m - 8) / st);
      return Rc(x, y, a, b, '#fff', { stroke:K.ink, 'stroke-width':3, rx:8 }) + Ci(x + 30, y + 30, 20, K.ink) + Tx(x + 30, y + 30, i + 1, 24, '#fff')
        + Tx(x + 62, y + t / 2, 'しき', 24, K.soft, 'start') + Ln(x, y + t, x + a, y + t, K.ink, 2)
        + (s.g ? gridL(x + (a - nx * st) / 2, y + t + (m - ny * st) / 2, nx * st, ny * st, st, '#a9d3b7', 1.5) : '') + Th(x + 14, y + t + 20, 'ひっ算', 20, K.soft, 'start')
        + Ln(x, y + b - t, x + a, y + b - t, K.ink, 2) + Tx(x + 16, y + b - t / 2, '答え', 24, K.red, 'start');
    });
  }, on:{},
  ctl:s => [G(s, 'n', '問題の数', [[1, '1問'], [2, '2問'], [4, '4問']]), TG(s, 'g', 'マス目')] });

const DICE = { d6:['1〜6', 6], d8:['1〜8', 8], d10:['1〜10', 10] };
const rollQ = k => { let a, b; if (k === 'add') { a = rnd(1, 9); b = rnd(1, 9); return [`${a}＋${b}`, a + b]; } if (k === 'sub') { b = rnd(1, 9); a = b + rnd(0, 9); return [`${a}－${b}`, a - b]; } if (k === 'mul') { a = rnd(1, 9); b = rnd(1, 9); return [`${a}×${b}`, a * b]; } b = rnd(1, 9); a = rnd(1, 9); return [`${a * b}÷${b}`, a]; };
const pips = (x, y, r, n, c) => ({ 1:[[0, 0]], 2:[[-1, -1], [1, 1]], 3:[[-1, -1], [0, 0], [1, 1]], 4:[[-1, -1], [1, -1], [-1, 1], [1, 1]], 5:[[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6:[[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n].map(([a, b]) => Ci(x + a * r, y + b * r, n === 1 ? r * .48 : r * .32, n === 1 ? K.red : c)).join(''));
tool({ id:'saikoro', cat:'kyotsu', name:'サイコロ', hint:'サイコロをタップすると1つだけ、「ふる」で全部ふれます。', crop:[200, 60, 720],
  init:() => ({ k:'d6', n:2, v:[[3], [5], [1]], sum:false, ans:false, r:0 }),
  draw(s) {
    const q = !DICE[s.k], n = s.n, z = q ? 300 : 260, gap = 50, x0 = W / 2 - (n * z + (n - 1) * gap) / 2;
    let o = Rc(0, 0, W, H, '#eef6f1');
    o += range(n, i => {
      const x = x0 + i * (z + gap) + z / 2, y = 270, v = s.v[i], t = s.r ? Math.sin(s.r * 22 + i) * 24 * (1 - s.r) : 0; let g;
      if (q) g = Rc(-z / 2, -z / 2, z, z, '#fff', { rx:44, stroke:COLS[i], 'stroke-width':10 }) + Tx(0, 0, v[0], v[0].length > 4 ? 82 : 96);
      else if (s.k === 'd6') g = Rc(-z / 2, -z / 2, z, z, '#fff', { rx:44, stroke:K.ink, 'stroke-width':6 }) + pips(0, 0, 66, v[0], K.ink);
      else if (s.k === 'd8') g = Pg([[0, -165], [150, 70], [0, 165], [-150, 70]], COLS[i], { stroke:K.ink, 'stroke-width':5, 'stroke-linejoin':'round' }) + Pg([[0, -165], [150, 70], [-150, 70]], '#fff', { stroke:K.ink, 'stroke-width':5, 'stroke-linejoin':'round' }) + Tx(0, -8, v[0], 110);
      else g = Pg([[0, -165], [150, -20], [150, 40], [0, 165], [-150, 40], [-150, -20]], COLS[i], { stroke:K.ink, 'stroke-width':5, 'stroke-linejoin':'round' }) + Pg([[0, -165], [98, 30], [0, 86], [-98, 30]], '#fff', { stroke:K.ink, 'stroke-width':5, 'stroke-linejoin':'round' }) + Tx(0, -8, v[0], v[0] > 9 ? 88 : 104);
      return Gp(g, { transform:`translate(${x} ${y}) rotate(${f(t)})`, k:'d:' + i }) + (q && s.ans && !s.r ? Tx(x, 480, '＝' + v[1], 70, K.red) : '');
    });
    if (!q && s.sum && !s.r) o += Tx(W / 2, 540, n > 1 ? s.v.slice(0, n).map(v => v[0]).join('＋') + '＝' + s.v.slice(0, n).reduce((a, v) => a + v[0], 0) : '', 60, K.red);
    return o;
  },
  roll(s, w) { const go = () => w.forEach(i => { s.v[i] = DICE[s.k] ? [rnd(1, DICE[s.k][1])] : rollQ(s.k); }); let l = 0; s.ans = false; anim(700, k => { s.r = k < 1 ? k + .001 : 0; if (k - l > .09 || k === 1) { l = k; go(); } }); },
  on:{ d:{ tap(s, p, a) { cur.roll(s, [+a[0]]); } } },
  ctl(s) { const q = !DICE[s.k], all = [0, 1, 2]; return [G(s, 'k', '', [['d6', '1〜6'], ['d8', '1〜8'], ['d10', '1〜10'], ['add', 'たし算'], ['sub', 'ひき算'], ['mul', 'かけ算'], ['div', 'わり算']], () => { s.r = 0; s.ans = false; all.forEach(i => { s.v[i] = DICE[s.k] ? [rnd(1, DICE[s.k][1])] : rollQ(s.k); }); }),
    G(s, 'n', 'サイコロの数', [[1, '1'], [2, '2'], [3, '3']]), B('ふる', () => cur.roll(s, all), { main:true }), q ? TG(s, 'ans', '答え') : s.n > 1 && TG(s, 'sum', '合計')]; } });

const MONO = [['りんご', 'こ'], ['あめ', 'こ'], ['色紙', 'まい'], ['カード', 'まい'], ['えんぴつ', '本'], ['花', '本']];
const BAMEN = { add1:['＋', 'あわせて'], add2:['＋', 'ふえると'], sub1:['－', 'のこりは'], sub2:['－', 'ちがいは'], mul:['×', '○こずつ'], div1:['÷', '1人分は'], div2:['÷', '何人に'] };
tool({ id:'mondai', cat:'kyotsu', name:'問題づくり表', hint:'場面・もの・数をえらぶと、文章問題ができます。タップでも切りかわります。式と答えはペンでも書けます。', crop:[0, 0, 1120],
  init:() => ({ b:'add1', m:0, x:8, y:5, ans:false, hide:false }),
  draw(s) {
    const [m, c] = MONO[s.m], a = `${s.x}${c}`, b = `${s.y}${c}`, [op, bn] = BAMEN[s.b], n = s.hide ? '□' : null, A = n ? '□' + c : a, Bb = n ? '□' + c : b;
    const T = { add1:[`左に ${m}が ${A}、右に ${m}が ${Bb} あります。`, `あわせて 何${c}ありますか。`], add2:[`${m}が ${A} あります。${Bb} もらいました。`, `ぜんぶで 何${c}になりましたか。`], sub1:[`${m}が ${A} あります。${Bb} あげました。`, `のこりは 何${c}ですか。`], sub2:[`左に ${m}が ${A}、右に ${m}が ${Bb} あります。`, `ちがいは 何${c}ですか。`], mul:[`1ふくろに ${m}が ${A}ずつ 入っています。`, `${n || s.y}ふくろでは 何${c}になりますか。`], div1:[`${m}が ${A} あります。${n || s.y}人で 同じ数ずつ 分けます。`, `1人分は 何${c}ですか。`], div2:[`${m}が ${A} あります。1人に ${Bb}ずつ 分けます。`, `何人に 分けられますか。`] }[s.b];
    const v = op === '＋' ? s.x + s.y : op === '－' ? s.x - s.y : op === '×' ? s.x * s.y : Math.floor(s.x / s.y), r = op === '÷' ? s.x % s.y : 0, u = s.b === 'div2' ? '人' : c;
    const cw = 268, heads = ['場面', 'もの', '1つ目の数', '2つ目の数'], vals = [`${bn}（${op}）`, m, s.x, s.y];
    return Rc(0, 0, W, H, '#fff') + range(4, i => Gp(Rc(24 + i * cw, 20, cw, 50, K.ink, { stroke:'#fff', 'stroke-width':3 }) + Tx(24 + i * cw + cw / 2, 45, heads[i], 24, '#fff') + Rc(24 + i * cw, 70, cw, 96, TINT[[1, 2, 0, 3][i]], { stroke:'#fff', 'stroke-width':3 }) + Tx(24 + i * cw + cw / 2, 118, vals[i], i < 2 ? 32 : 54), { k:'h:' + i }))
      + Rc(24, 190, 1072, 200, '#fff', { stroke:K.ink, 'stroke-width':3, rx:10 }) + Tx(56, 215 + 40, T[0], 38, K.ink, 'start') + Tx(56, 328, T[1], 38, K.ink, 'start')
      + Rc(24, 410, 650, 210, '#fff', { stroke:K.line, 'stroke-width':3, rx:10 }) + Tx(48, 440, '式', 26, K.soft, 'start') + Rc(694, 410, 402, 210, '#fff', { stroke:K.line, 'stroke-width':3, rx:10 }) + Tx(718, 440, '答え', 26, K.soft, 'start')
      + (s.ans ? Tx(349, 525, `${s.x}${op}${s.y}＝${v}${r ? ' あまり ' + r : ''}`, 62, K.blue) + Tx(895, 525, v + u + (r ? ` あまり${r}${c}` : ''), r ? 44 : 62, K.red) : '');
  },
  on:{ h:{ tap(s, p, [i]) { i = +i; if (i === 0) { const q = Object.keys(BAMEN); s.b = q[(q.indexOf(s.b) + 1) % q.length]; cur.fix(s); } else if (i === 1) s.m = (s.m + 1) % MONO.length; else askNum(i === 2 ? '1つ目の数' : '2つ目の数', 1, i === 3 && s.b.startsWith('sub') ? s.x : 999, 1, v => { s[i === 2 ? 'x' : 'y'] = clamp(v, 1, 999); cur.fix(s); redraw(); }); } } },
  fix(s) { if (s.b.startsWith('sub') && s.y > s.x) [s.x, s.y] = [s.y, s.x]; },
  ctl:s => [G(s, 'b', '', Object.keys(BAMEN).map(k => [k, BAMEN[k][1]]), () => cur.fix(s)), B('おまかせで作る', () => { const ks = Object.keys(BAMEN); s.b = ks[rnd(0, 6)]; s.m = rnd(0, 5); s.y = rnd(2, 9); const o = BAMEN[s.b][0]; s.x = o === '÷' ? s.y * rnd(2, 9) : o === '－' ? s.y + rnd(1, 9) : rnd(2, 9); s.ans = false; }, { main:true }), TG(s, 'hide', '数を□にする'), TG(s, 'ans', '式と答え')] });

/* ===== 数のしくみ ===== */
/* 出して・動かして・まとめる道具（かぞえぼう・ブロック・お金）の共通部分 */
const TRAY = 880;
function pieces(d) {
  const kv = d.kinds, total = s => s.p.reduce((a, p) => a + kv[p.k].v, 0);
  const arrange = s => {
    /* 大きい数から左へ。入りきらないときは下の段へ、それでもあふれるときは重ねる */
    const gs = kv.map((q, k) => [q, s.p.filter(p => p.k === k)]).sort((a, b) => b[0].v - a[0].v).filter(g => g[1].length), rows = [[]]; let x = 24;
    gs.forEach(([q, l]) => { const w = Math.min(l.length, q.cols) * (q.w + 8) + 18, n = Math.ceil(l.length / q.cols); if (x > 24 && x + w > TRAY) { rows.push([]); x = 24; } rows[rows.length - 1].push({ q, l, x, n }); x += w; });
    const hs = rows.map(r => Math.max(...r.map(g => g.n * (g.q.h + 8)))), z = Math.min(1, 545 / hs.reduce((a, b) => a + b, 0)); let y = 88;
    rows.forEach((r, i) => { const h = hs[i] * z; r.forEach(({ q, l, x, n }) => { const dy = n > 1 ? Math.min(q.h + 8, Math.max(4, (h - 8 - q.h) / (n - 1))) : 0; l.forEach((p, j) => { p.x = x + (j % q.cols) * (q.w + 8) + q.w / 2; p.y = Math.min(y + Math.floor(j / q.cols) * dy + q.h / 2, H - q.h / 2 - 4); }); }); y += h; });
    s.p.sort((a, b) => kv[b.k].v - kv[a.k].v);
  };
  const greedy = s => { let t = total(s); s.p = []; kv.map((q, k) => [q.v, k]).sort((a, b) => b[0] - a[0]).filter(([v], i, l) => !i || l[i - 1][0] !== v).forEach(([v, k]) => { while (t >= v && s.p.length < 200) { s.p.push({ k, x:0, y:0 }); t -= v; } }); arrange(s); };
  tool({ ...d, cat:'kazu',
    init:() => ({ p:[], tot:true }), demo:() => { const s = { p:d.demoP.map(k => ({ k, x:0, y:0 })), tot:true }; arrange(s); return s; },
    draw(s) {
      return Rc(0, 0, W, H, '#fff') + Rc(TRAY, 0, W - TRAY, H, '#e3efe7') + Tx((TRAY + W) / 2, 24, 'ここから 出す', 20, K.soft) + Tx((TRAY + W) / 2, H - 20, 'ここにもどすと 消える', 18, K.soft)
        + (s.tot ? Tx(24, 44, 'ぜんぶで', 28, K.soft, 'start') + Tx(160, 44, total(s) + d.unit, 52, K.red, 'start') : '')
        + (s.p.length ? '' : Tx(TRAY / 2, 330, '右の道具を タップするか、ひっぱって 出そう', 28, K.soft))
        + kv.map((q, k) => Gp(Rc(q.tx - q.tw / 2, q.ty - q.th / 2, q.tw, q.th, 'transparent') + Gp(q.draw(), { transform:`translate(${q.tx} ${q.ty}) scale(${q.ts})` }) + (q.name ? Tx(q.tx, q.ty + q.th / 2 - 8, q.name, 20) : ''), { k:'tray:' + k, class:'g' })).join('')
        + s.p.map((p, i) => Gp(kv[p.k].draw(), { transform:`translate(${f(p.x)} ${f(p.y)})`, k:'pc:' + i, class:'g' })).join('');
    },
    on:{
      tray:{ down(s, p, [k]) { if (s.p.length >= 200) return null; const o = { k:+k, x:p.x, y:p.y, nw:1 }; s.p.push(o); return { o, dx:0, dy:0 }; }, move:mvP,
        up(s, p, a, c, m) { if (!c) return; const o = c.o; delete o.nw; if (!m) { const q = kv[o.k], n = s.p.filter(z => z.k === o.k).length - 1, cs = Math.max(1, Math.floor(820 / (q.w + 10))), rs = Math.max(1, Math.floor(540 / (q.h + 10))); o.x = 24 + q.w / 2 + (n % cs) * (q.w + 10) + Math.floor(n / cs / rs) * 12; o.y = 90 + q.h / 2 + (Math.floor(n / cs) % rs) * (q.h + 10); if (s.p.some(z => z !== o && z.k !== o.k)) arrange(s); } else if (o.x > TRAY) s.p.splice(s.p.indexOf(o), 1); } },
      pc:{ down(s, p, [i]) { const o = s.p[i]; s.p.splice(i, 1); s.p.push(o); return { o, dx:o.x - p.x, dy:o.y - p.y }; }, move:mvP,
        up(s, p, a, c, m) { const o = c.o, i = s.p.indexOf(o); if (i < 0) return; if (m) { if (o.x > TRAY - 10) s.p.splice(i, 1); return; } const sp = kv[o.k].split; if (!sp || s.p.length + sp[1] > 200) return; const q = kv[sp[0]]; s.p.splice(i, 1);
          const cs = Math.min(q.cols, sp[1]), x0 = clamp(o.x - (cs * (q.w + 6)) / 2, 10, TRAY - cs * (q.w + 6) - 10), rs = Math.ceil(sp[1] / cs), y0 = clamp(o.y - rs * (q.h + 6) / 2, 80, H - rs * (q.h + 6) - 6); for (let j = 0; j < sp[1]; j++) s.p.push({ k:sp[0], x:x0 + (j % cs) * (q.w + 6) + q.w / 2, y:y0 + Math.floor(j / cs) * (q.h + 6) + q.h / 2 }); } }
    },
    ctl:s => [N({ n:total(s) }, 'n', '数をきめて出す', { min:0, max:d.max, unit:d.unit }), B(d.merge, () => greedy(s), { main:true, dis:!s.p.length }), B('ならべる', () => arrange(s), { dis:!s.p.length }), TG(s, 'tot', 'ぜんぶの数'), ...(d.more ? d.more(s, greedy) : [])].map(c => { if (c.t === 'n') c.after = v => { s.p = []; let t = v; kv.map((q, k) => [q.v, k]).sort((a, b) => b[0] - a[0]).filter(([x], i, l) => !i || l[i - 1][0] !== x).forEach(([x, k]) => { while (t >= x) { s.p.push({ k, x:0, y:0 }); t -= x; } }); arrange(s); }; return c; }) });
}
function mvP(s, p, a, c) { if (!c) return; c.o.x = clamp(p.x + c.dx, 0, W); c.o.y = clamp(p.y + c.dy, 0, H); }

const stick = (x, h) => Rc(x - 5, -h / 2, 10, h, '#f0c676', { stroke:'#a87420', 'stroke-width':1.5, rx:4 });
const bundle = () => range(10, i => stick(-22.5 + i * 5, 150)) + Rc(-30, -12, 60, 24, K.red, { rx:6 }) + Tx(0, 0, '10', 20, '#fff');
pieces({ id:'kazoebou', name:'かぞえぼう', unit:'本', max:999, merge:'10ずつ たばねる', hint:'たばをタップすると、ばらばらになります。ひっぱって動かせます。', crop:[10, 10, 480], demoP:[1, 1, 0, 0, 0],
  kinds:[{ v:1, w:14, h:150, cols:10, name:'1本', tx:930, ty:150, tw:90, th:200, ts:.9, draw:() => Rc(-14, -78, 28, 156, 'transparent') + stick(0, 150) },
    { v:10, w:60, h:150, cols:5, name:'10本', tx:1050, ty:150, tw:110, th:200, ts:.9, split:[0, 10], draw:bundle },
    { v:100, w:150, h:160, cols:3, name:'100本', tx:1000, ty:420, tw:210, th:240, ts:1, split:[1, 10], draw:() => range(10, i => Gp(range(4, j => stick(-9 + j * 6, 150)) + Rc(-13, 34, 26, 12, K.red, { rx:3 }), { transform:`translate(${-58.5 + i * 13} ${i % 2 * 6 - 3})` })) + Rc(-75, -22, 150, 40, K.blue, { rx:8 }) + Tx(0, -2, '100', 28, '#fff') }] });

const cube = (c, x = 0, y = 0, u = 36) => Rc(x - u / 2 + 1, y - u / 2 + 1, u - 2, u - 2, c, { rx:4, stroke:'rgba(0,0,0,.35)', 'stroke-width':1.5 });
pieces({ id:'block', name:'ブロック', unit:'こ', max:999, merge:'10のまとまりに', hint:'10のぼう・100の板をタップすると、ばらばらになります。', crop:[0, 70, 700], demoP:[3, 2, 2, 0, 0, 0, 0],
  kinds:[{ v:1, w:36, h:36, cols:2, name:'', tx:930, ty:90, tw:90, th:80, ts:1.4, draw:() => cube(K.blue) }, { v:1, w:36, h:36, cols:2, name:'', tx:1050, ty:90, tw:90, th:80, ts:1.4, draw:() => cube(K.red) },
    { v:10, w:36, h:360, cols:10, name:'10', tx:920, ty:360, tw:70, th:420, ts:1, split:[0, 10], draw:() => range(10, i => cube(K.blue, 0, -162 + i * 36)) },
    { v:100, w:360, h:360, cols:1, name:'100', tx:1040, ty:260, tw:150, th:190, ts:.38, split:[2, 10], draw:() => range(100, i => cube(K.blue, -162 + (i % 10) * 36, -162 + Math.floor(i / 10) * 36)) }] });

const coin = (r, c, e, t, hole) => () => Ci(0, 0, r, c, { stroke:e, 'stroke-width':3 }) + Ci(0, 0, r - 6, 'none', { stroke:e, 'stroke-width':1.5 }) + (hole ? Ci(0, 0, r * .24, '#fff', { stroke:e, 'stroke-width':2 }) + Tx(0, -r * .54, t, r * .42) + Tx(0, r * .56, '円', r * .34) : Tx(0, -r * .1, t, r * (t > 99 ? .72 : .85)) + Tx(0, r * .56, '円', r * .36));
const bill = (c, e, t) => () => Rc(-84, -40, 168, 80, c, { stroke:e, 'stroke-width':3, rx:4 }) + Rc(-76, -32, 152, 64, 'none', { stroke:e, 'stroke-width':1.5, rx:3 }) + Tx(0, 0, t + '円', 32);
pieces({ id:'okane', name:'お金', unit:'円', max:99999, merge:'お金をまとめる', hint:'お金をタップすると、小さいお金に両がえできます。「ぜんぶの数」を消すと「いくらかな？」ができます。', crop:[10, 10, 740], demoP:[6, 5, 4, 3, 2, 1, 0],
  kinds:[[1, 34, '#e6eaec', '#8b969c'], [5, 36, '#f0d36a', '#9a7a14', 1], [10, 38, '#d9925b', '#844a1c'], [50, 37, '#d6dde1', '#75828a', 1], [100, 39, '#d6dde1', '#75828a'], [500, 45, '#eed27a', '#8f7012']].map(([v, r, c, e, h], i) => ({ v, w:r * 2, h:r * 2, cols:4, tx:i % 2 ? 1056 : 944, ty:88 + Math.floor(i / 2) * 100, tw:104, th:98, ts:1, split:i ? [i - 1, [0, 5, 2, 5, 2, 5][i]] : null, draw:coin(r, c, e, v, h) }))
    .concat([[1000, '#cfe3f3', '#3a6d96', 2], [5000, '#e4d6ee', '#74508e', 5], [10000, '#eee0c4', '#86652a', 2]].map(([v, c, e, n], i) => ({ v, w:168, h:80, cols:1, tx:1000, ty:386 + i * 88, tw:190, th:86, ts:.94, split:[5 + i, n], draw:bill(c, e, v) }))),
  more:(s, greedy) => [B('いくらかな？', () => { s.p = []; const k = [6, 5, 4, 3, 2, 1, 0].filter(() => Math.random() < .7); (k.length ? k : [4]).forEach(i => { for (let j = rnd(1, 3); j--;) s.p.push({ k:i, x:0, y:0 }); }); s.tot = false; states.okane.p = s.p; arrOkane(s); })] });
/* お金は種類ごとにならべ直す（「ならべる」と同じ） */
function arrOkane() { const b = cur.ctl(states.okane).find(c => c.label === 'ならべる'); b.fn(); }

const WX = 90, WY = 120, WC = 88;
const wpos = i => [WX + (i % 5) * WC + (i >= 10 ? 5 * WC + 60 : 0) + WC / 2, WY + Math.floor(i % 10 / 5) * WC + WC / 2];
tool({ id:'waku', cat:'kazu', name:'10のわく', hint:'マスをタップするとブロックをおけます。もう一度タップで消えます。ひっぱって動かせます。', crop:[60, 90, 1000],
  init:() => ({ c:Array(20).fill(0), col:1, eq:true, k:0 }), demo:() => ({ c:arr(20, i => i < 8 ? 1 : i > 9 && i < 15 ? 2 : 0), eq:true, k:0 }),
  draw(s) {
    const n = v => s.c.filter(x => x === v).length, a = n(1), b = n(2);
    let o = Rc(0, 0, W, H, '#fff');
    [0, 10].forEach(q => { const [x, y] = wpos(q); o += Rc(x - WC / 2, y - WC / 2, WC * 5, WC * 2, '#f6faf7', { stroke:K.ink, 'stroke-width':6 }); });
    o += range(20, i => { const [x, y] = wpos(i); return Rc(x - WC / 2, y - WC / 2, WC, WC, 'transparent', { stroke:K.line, 'stroke-width':2, k:'w:' + i }); });
    [0, 10].forEach(q => { const [x, y] = wpos(q); o += Rc(x - WC / 2, y - WC / 2, WC * 5, WC * 2, 'none', { stroke:K.ink, 'stroke-width':6 }); });
    o += s.c.map((v, i) => { if (!v) return ''; let [x, y] = wpos(i); if (s.d && s.d.i === i) { x = s.d.x; y = s.d.y; } return Gp(cube([, K.blue, K.red][v], x, y, 74), { k:'w:' + i, class:'g' }); }).join('');
    return o + (s.eq ? Tx(300, 420, a, 110, K.blue) + Tx(430, 420, '＋', 80) + Tx(560, 420, b, 110, K.red) + Tx(690, 420, '＝', 80) + Tx(840, 420, a + b, 110) + Tx(W / 2, 550, a + b >= 10 ? `10と ${a + b - 10}で ${a + b}` : `あと ${10 - a - b}で 10`, 40, K.soft) : '');
  },
  on:{ w:{ down(s, p, [i]) { i = +i; return s.c[i] ? { i } : null; }, move(s, p, a, c) { if (c) s.d = { i:c.i, x:p.x, y:p.y }; }, tap(s, p, [i]) { s.c[i] = s.c[i] ? 0 : s.col; },
    up(s, p, a, c, m) { s.d = null; if (!c || !m) return; let j = arr(20, k => k).find(k => { const [x, y] = wpos(k); return Math.abs(x - p.x) <= WC / 2 && Math.abs(y - p.y) <= WC / 2; }); if (j == null) { s.c[c.i] = 0; return; } const t = s.c[j]; s.c[j] = s.c[c.i]; if (j !== c.i) s.c[c.i] = t; } } },
  ctl(s) { const n = v => s.c.filter(x => x === v).length, set = (a, b) => { s.c = arr(20, i => i < 10 ? +(i < a) : (i - 10 < b ? 2 : 0)); }; return [G(s, 'col', 'おく色', [[1, '青'], [2, '赤']]),
    N({ v:Math.min(10, n(1)) }, 'v', '青', { max:10 }), N({ v:Math.min(10, n(2)) }, 'v', '赤', { max:10 })].map((c, i) => { if (i === 1) c.after = v => set(v, Math.min(10, n(2))); if (i === 2) c.after = v => set(Math.min(10, n(1)), v); return c; }).concat([B('10のまとまりを作る', () => { for (let i = 0; i < 10; i++) if (!s.c[i]) { const j = s.c.findIndex((v, k) => k >= 10 && v); if (j > 0) { s.c[i] = s.c[j]; s.c[j] = 0; } } const r = s.c.slice(10).filter(Boolean); for (let i = 0; i < 10; i++) s.c[10 + i] = r[i] || 0; }, { main:true }), TG(s, 'eq', '式')]); } });

const KJ = '〇一二三四五六七八九';
const yomi4 = n => [1000, 100, 10, 1].map((u, i) => { const d = Math.floor(n / u) % 10; return d ? (d === 1 && u > 1 ? '' : KJ[d]) + ['千', '百', '十', ''][i] : ''; }).join('');
const yomi = n => n === 0 ? '〇' : [[1e8, '億'], [1e4, '万'], [1, '']].map(([u, t]) => { const q = Math.floor(n / u) % 1e4; return q ? (q === 1000 && u > 1 ? '一千' : yomi4(q)) + t : ''; }).join('');
const KURAI = { sen:[3, 0], oku:[8, 0], sho:[2, -3] };
const KN = e => e >= 0 ? ['一', '十', '百', '千', '一万', '十万', '百万', '千万', '一億'][e] : null;
tool({ id:'kurai', cat:'kazu', name:'位取り表', hint:'▲▼で数を変えられます。「10倍」「1/10」で、数字の位がどう動くか見られます。', crop:[190, 60, 740],
  init:() => ({ m:'sen', d:{ 3:2, 2:4, 1:0, 0:5 }, dot:true, y:true }), demo:() => ({ m:'sen', d:{ 3:2, 2:4, 1:3, 0:5 }, dot:true, y:true }),
  draw(s) {
    const [hi, lo] = KURAI[s.m], n = hi - lo + 1, cw = Math.min(190, 1080 / n), x0 = W / 2 - n * cw / 2; let o = Rc(0, 0, W, H, '#fff');
    for (let e = hi; e >= lo; e--) {
      const x = x0 + (hi - e) * cw, m = x + cw / 2, v = s.d[e] || 0, col = COLS[((e % 4) + 4) % 4 === 0 ? 0 : [0, 1, 3, 5][((e % 4) + 4) % 4]], ti = [0, 1, 3, 5][((e % 4) + 4) % 4];
      o += Rc(x, 70, cw, 72, TINT[ti], { stroke:K.ink, 'stroke-width':2 }) + (KN(e) ? Tx(m, 106, KN(e), cw < 130 ? 32 : 40) : Fr(m, 106, 1, 10 ** -e, 25))
        + Rc(x, 142, cw, 340, '#fff', { stroke:K.ink, 'stroke-width':2 }) + Gp(Rc(x + 4, 146, cw - 8, 58, '#eef5f0', { rx:8 }) + Pg([[m, 160], [m + 20, 190], [m - 20, 190]], K.soft), { k:`u:${e}:1` }) + Gp(Rc(x + 4, 420, cw - 8, 58, '#eef5f0', { rx:8 }) + Pg([[m, 464], [m + 20, 434], [m - 20, 434]], K.soft), { k:`u:${e}:-1` })
        + Tx(m, s.dot ? 252 : 312, v, s.dot ? 86 : 130, col);
      if (s.dot) { const g = Math.min(34, cw / 4); o += range(v, i => Ci(m + (i % 3 - 1) * g, 322 + Math.floor(i / 3) * g, g * .4, col)); }
    }
    if (lo < 0) { const x = x0 + (hi + 1) * cw; o += Ci(x, s.dot ? 280 : 352, 11, K.ink); }
    if (s.y) { const v = this.val(s), [a, b] = v.split('.'); o += Tx(W / 2, 540, v, 60) + Tx(W / 2, 604, 'よみ方　' + yomi(+a) + (b ? '・' + [...b].map(c => KJ[c]).join('') : ''), 32, K.soft); }
    return o;
  },
  val(s) { const [hi, lo] = KURAI[s.m]; let a = '', b = ''; for (let e = hi; e >= 0; e--) a += s.d[e] || 0; for (let e = -1; e >= lo; e--) b += s.d[e] || 0; a = a.replace(/^0+(?=.)/, ''); b = b.replace(/0+$/, ''); return a + (b ? '.' + b : ''); },
  on:{ u:{ tap(s, p, [e, d]) { s.d[e] = ((s.d[e] || 0) + +d + 10) % 10; } } },
  shift(s, k) { const [hi, lo] = KURAI[s.m], d = {}; for (let e = hi; e >= lo; e--) d[e] = s.d[e - k] || 0; s.d = d; },
  ctl(s) { const [hi, lo] = KURAI[s.m]; return [G(s, 'm', '', [['sen', '千の位まで'], ['oku', '一億の位まで'], ['sho', '小数']], () => { s.d = s.m === 'sho' ? { 0:3, '-1':2, '-2':5 } : s.m === 'oku' ? { 4:3, 3:2, 2:5 } : { 3:2, 2:4, 1:0, 0:5 }; }),
    N({ v:+cur.val(s) }, 'v', '数', { max:+(10 ** (hi + 1) - 10 ** lo).toFixed(3), step:10 ** lo }), B('10倍', () => cur.shift(s, 1), { dis:!!s.d[hi] }), B('1/10', () => cur.shift(s, -1), { dis:!!s.d[lo] }), TG(s, 'dot', '●'), TG(s, 'y', '読み方')].map(c => { if (c.t === 'n') c.after = v => { const n = Math.round(v * 10 ** -lo); for (let e = lo; e <= hi; e++) s.d[e] = Math.floor(n / 10 ** (e - lo)) % 10; }; return c; }); } });

tool({ id:'suchoku', cat:'kazu', name:'数直線', hint:'矢印を左右に動かせます。「数をかくす」で「この目もりはいくつ？」ができます。', crop:[20, 40, 1080],
  init:() => ({ u:1, st:0, n:20, a:[7, 13, 17], c:1, hide:false, lab:true }),
  draw(s) {
    const x0 = 60, w = 1000, n = s.n, y = 380, v = i => num(s.st + i * s.u), big = n > 20 ? 10 : 5;
    let o = Rc(0, 0, W, H, '#fff') + Ln(30, y, 1090, y, K.ink, 5);
    for (let i = 0; i <= n; i++) { const x = x0 + i * w / n, t = i % 10 === 0 ? 44 : i % 5 === 0 ? 32 : 20; o += Ln(x, y - t, x, y + (i % 10 ? 0 : 10), K.ink, i % 10 ? (i % 5 ? 2.5 : 4) : 6); if (i % 10 === 0 || (s.lab && i % big === 0)) o += Tx(x, y + 44, v(i), v(i).length > 6 ? 24 : 32); }
    o += range(s.c, k => { const x = x0 + s.a[k] * w / n, c = COLS[[0, 1, 3][k]], ty = 90 + k * 74, t = s.hide ? '？' : v(s.a[k]), bw = Math.max(90, t.length * 27 + 30);
      return Gp(Ln(x, ty + 30, x, y - 52, c, 6) + Pg([[x, y - 42], [x - 15, y - 70], [x + 15, y - 70]], c) + Rc(clamp(x - bw / 2, 4, W - bw - 4), ty - 32, bw, 64, c, { rx:12 }) + Tx(clamp(x, bw / 2 + 4, W - bw / 2 - 4), ty, t, 40, '#fff') + Rc(x - 30, ty + 20, 60, y - ty, 'transparent'), { k:'a:' + k, class:'g' }); });
    return o + Tx(W / 2, 520, `1目もりは ${s.hide ? '？' : num(s.u)}`, 36, K.soft);
  },
  on:{ a:{ down:() => 1, move(s, p, [k]) { s.a[k] = clamp(Math.round((p.x - 60) / 1000 * s.n), 0, s.n); } } },
  ctl:s => [G(s, 'u', '1目もり', [.01, .1, 1, 10, 100, 1000, 10000].map(v => [v, num(v)]), () => { s.st = +(Math.round(s.st / s.u / 10) * s.u * 10).toFixed(6); if (s.st > s.u * 1000) s.st = 0; }),
    N(s, 'st', 'はじめの数', { max:s.u * 1000, step:s.u * 10 }), G(s, 'n', '目もりの数', [[10, '10'], [20, '20'], [50, '50']], () => { s.a = s.a.map(a => Math.min(a, s.n)); }), N(s, 'c', '矢印', { min:0, max:3 }), TG(s, 'hide', '数をかくす')] });

tool({ id:'bunsu', cat:'kazu', name:'分数円', hint:'円の1切れをタップすると、色がついたり消えたりします。', crop:[0, 0, 1120],
  init:() => ({ n:2, d:[4, 8, 6], on:[[1, 1, 1], [1, 1, 1, 1, 1, 1], [1]], m:'en', t:true }),
  draw(s) {
    const cw = W / s.n; return Rc(0, 0, W, H, '#fff') + range(s.n, i => {
      const d = s.d[i], c = COLS[[0, 1, 3][i]], n = s.on[i].filter(Boolean).length; let o = '';
      if (s.m === 'en') { const x = cw * (i + .5), y = 230, r = 165; o += range(d, j => Pa(sector(x, y, r, -90 + j * 360 / d, -90 + (j + 1) * 360 / d), s.on[i][j] ? c : '#fff', { stroke:K.ink, 'stroke-width':4, 'stroke-linejoin':'round', k:`p:${i}:${j}` }));
        return o + (s.t ? Fr(x, 480, n, d, 54, c) : '') + Bt(x - 130, 450, 62, 62, '−', `d:${i}:-1`, { size:36 }) + Bt(x + 68, 450, 62, 62, '＋', `d:${i}:1`, { size:36 }) + Tx(x, 585, `${d}等分`, 30, K.soft); }
      const y = 60 + i * 195, x = 40, w = 700; o += range(d, j => Rc(x + j * w / d, y, w / d, 110, s.on[i][j] ? c : '#fff', { stroke:K.ink, 'stroke-width':4, k:`p:${i}:${j}` }));
      return o + (s.t ? Fr(810, y + 55, n, d, 42, c) : '') + Bt(870, y + 25, 60, 60, '−', `d:${i}:-1`, { size:36 }) + Bt(1036, y + 25, 60, 60, '＋', `d:${i}:1`, { size:36 }) + Tx(983, y + 55, `${d}等分`, 28, K.soft);
    });
  },
  on:{ p:{ tap(s, p, [i, j]) { s.on[i][j] = !s.on[i][j]; } }, d:{ tap(s, p, [i, d]) { s.d[i] = clamp(s.d[i] + +d, 2, 10); s.on[i].length = Math.min(s.on[i].length, s.d[i]); } } },
  ctl:s => [G(s, 'm', '形', [['en', '円'], ['tape', 'テープ']]), G(s, 'n', '数', [[1, '1つ'], [2, '2つ'], [3, '3つ']]), TG(s, 't', '分数を見せる'), B('色をけす', () => { s.on = [[], [], []]; })] });

tool({ id:'shosu', cat:'kazu', name:'小数・分数の表', hint:'赤い線を左右に動かすと、同じ大きさの分数と小数が見つかります。マスをタップすると、そこまで色がつきます。', crop:[60, 0, 1000],
  init:() => ({ v:.5, sel:{}, t:'dec' }),
  draw(s) {
    const x0 = 80, w = 960, y0 = 96, h = 48, X = x0 + s.v * w; let o = Rc(0, 0, W, H, '#fff');
    for (let i = 0; i <= 10; i++) o += Tx(x0 + i * w / 10, 44, num(i / 10), 25, Math.abs(i / 10 - s.v) < 1e-6 ? K.red : K.ink) + Ln(x0 + i * w / 10, 64, x0 + i * w / 10, y0 - 6, K.ink, 3);
    o += range(100, i => i % 10 ? Ln(x0 + i * w / 100, i % 5 ? 80 : 73, x0 + i * w / 100, y0 - 6, K.soft, 1.5) : '');
    for (let d = 1; d <= 10; d++) { const y = y0 + (d - 1) * h, c = COLS[(d - 1) % 8]; o += range(d, j => Gp(Rc(x0 + j * w / d, y, w / d, h, (s.sel[d] || 0) > j ? c : TINT[(d - 1) % 8], { stroke:'#fff', 'stroke-width':3 }) + (d === 1 ? Tx(x0 + w / 2, y + h / 2, '1', 30) : Fr(x0 + (j + .5) * w / d, y + h / 2 - 1, 1, d, 18, (s.sel[d] || 0) > j && (d - 1) % 8 !== 2 ? '#fff' : K.ink)), { k:`c:${d}:${j + 1}` })); }
    const eq = []; for (let d = 2; d <= 10; d++) { const n = s.v * d; if (Math.abs(n - Math.round(n)) < 1e-6 && n > .01 && n < d - .01) eq.push([Math.round(n), d]); }
    o += Gp(Rc(X - 26, 60, 52, 530, 'transparent') + Ln(X, 66, X, 582, K.red, 5) + Pg([[X, 580], [X - 20, 606], [X + 20, 606]], K.red), { k:'l', class:'g' });
    const tx = clamp(X, 200, 700); return o + Rc(tx - 130, 584, 260 + eq.length * 62, 56, '#fff') + Th(tx - 60, 612, num(+s.v.toFixed(3)), 36, K.red) + eq.map((q, i) => Tx(tx + 32 + i * 62, 612, '＝', 24) + Fr(tx + 63 + i * 62, 611, q[0], q[1], 23, K.red)).join('');
  },
  on:{ l:{ down:() => 1, move(s, p) { let v = clamp((p.x - 80) / 960, 0, 1), b = Math.round(v * 100) / 100, m = .006; for (let d = 2; d <= 10; d++) { const q = Math.round(v * d) / d; if (Math.abs(q - v) < m) { m = Math.abs(q - v); b = q; } } s.v = b; } },
    c:{ tap(s, p, [d, j]) { s.sel[d] = s.sel[d] == j ? 0 : +j; } } },
  ctl:s => [B('色をけす', () => { s.sel = {}; }), ...[[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5]].map(([a, b]) => B(`${a}/${b}`, () => { s.v = a / b; }))] });
