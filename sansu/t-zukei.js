'use strict';
/* ===== 図形 ===== */
const paperBg = () => Rc(0, 0, W, H, '#fff') + gridL(0, 0, W, H, 40, '#d9ebdf', 1);
const angT = (x, y, t) => Th(x, y, t + '°', 26, K.red);
tool({ id:'jogi', cat:'zukei', name:'三角定規', hint:'三角定規を動かし、オレンジの丸で回します。「ペンで書く」で、線をひくこともできます。', crop:[190, 30, 800],
  init:() => ({ o:[{ x:330, y:330, r:0, flip:false }, { x:760, y:300, r:0, flip:false }, { x:560, y:520, r:0 }], ang:true, ru:false }),
  draw(s) {
    const sty = { stroke:'#1f6f8c', 'stroke-width':3, 'stroke-linejoin':'round' }, hole = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
    /* 45°は直角をはさむ辺290、30°・60°は短い辺200・長い辺346 */
    const A = 290, S = 200, L = S * Math.sqrt(3);
    const t1 = Pa(`M-97 97H${A - 97}L-97 ${97 - A}Z` + hole(-28, 30, 34), 'rgba(140,205,230,.62)', { 'fill-rule':'evenodd', ...sty }) + Pa('M-97 73h24v24', 'none', { stroke:'#1f6f8c', 'stroke-width':3 });
    const t2 = Pa(`M-67 115H${S - 67}L-67 ${115 - L}Z` + hole(-14, 48, 30), 'rgba(248,196,120,.62)', { 'fill-rule':'evenodd', ...sty }) + Pa('M-67 91h24v24', 'none', { stroke:'#1f6f8c', 'stroke-width':3 });
    const labs = (p, l) => s.ang ? l.map(([x, y, t]) => { const q = rad(p.r), X = p.flip ? -x : x; return angT(p.x + X * Math.cos(q) - y * Math.sin(q), p.y + X * Math.sin(q) + y * Math.cos(q), t); }).join('') : '';
    const [a, b, c] = s.o;
    return paperBg() + (s.ru ? poseG(c, 2, Gp(Gp(rulerG(20), { transform:'translate(-340 -46)' }), { k:'mv:2', class:'g' }) + Hd(300, 70, 'rot:2')) : '')
      + poseG(a, 0, Gp(t1, { k:'mv:0', class:'g' }) + Hd(74, -74, 'rot:0')) + labs(a, [[-58, 62, 90], [118, 78, 45], [-76, -128, 45]])
      + poseG(b, 1, Gp(t2, { k:'mv:1', class:'g' }) + Hd(64, -76, 'rot:1')) + labs(b, [[-30, 88, 90], [84, 88, 60], [-44, -140, 30]]);
  },
  on:poseOn, ctl:s => [TG(s, 'ang', '角度'), TG(s, 'ru', 'ものさし'), B('水色をうらがえす', () => { s.o[0].flip = !s.o[0].flip; }), B('オレンジをうらがえす', () => { s.o[1].flip = !s.o[1].flip; }), B('まっすぐにもどす', () => { s.o.forEach(o => { o.r = 0; }); })] });

const reg = n => arr(n, i => [100 * Math.sin(2 * Math.PI * i / n), -100 * Math.cos(2 * Math.PI * i / n)]);
const SHAPES = [['正三角形', reg(3), '三角形'], ['二等辺三角形', [[0, -110], [65, 75], [-65, 75]], '三角形'], ['直角三角形', [[-85, 70], [95, 70], [-85, -80]], '三角形'], ['正方形', [[-80, -80], [80, -80], [80, 80], [-80, 80]], '四角形'], ['長方形', [[-110, -65], [110, -65], [110, 65], [-110, 65]], '四角形'], ['平行四辺形', [[-60, -65], [120, -65], [60, 65], [-120, 65]], '四角形'], ['台形', [[-50, -65], [55, -65], [110, 65], [-110, 65]], '四角形'], ['ひし形', [[0, -75], [115, 0], [0, 75], [-115, 0]], '四角形'], ['正五角形', reg(5), '五角形'], ['正六角形', reg(6), '六角形'], ['正八角形', reg(8), '八角形'], ['円', null, '円']];
const shp = (i, c, o) => SHAPES[i][1] ? Pg(SHAPES[i][1], c, o) : Ci(0, 0, 90, c, o);
tool({ id:'kihon', cat:'zukei', name:'基本図形', hint:'左の形をタップすると出てきます。形をタップしてえらぶと、回す・色をかえる・消すができます。', crop:[255, 80, 860],
  init:() => ({ o:[{ x:460, y:200, r:0, i:0, c:0, z:1 }, { x:720, y:200, r:0, i:3, c:1, z:1 }, { x:980, y:200, r:0, i:8, c:2, z:1 }, { x:600, y:450, r:0, i:9, c:3, z:1 }, { x:880, y:450, r:0, i:5, c:4, z:1 }], sel:-1, nm:true, dg:false }),
  draw(s) {
    let o = paperBg() + Rc(0, 0, 250, H, '#efe9f8') + SHAPES.map((q, i) => { const x = 65 + (i % 2) * 120, y = 56 + Math.floor(i / 2) * 105; return Gp(Rc(x - 56, y - 48, 112, 98, '#fff', { rx:10 }) + Gp(shp(i, COLS[i % 8]), { transform:`translate(${x} ${y - 9}) scale(.33)` }) + Tx(x, y + 37, q[0], q[0].length > 5 ? 15 : 17), { k:'add:' + i }); }).join('');
    o += s.o.map((p, k) => { const on = k === s.sel, P0 = SHAPES[p.i][1]; let dg = ''; if (s.dg && P0) for (let a = 0; a < P0.length; a++) for (let b = a + 2; b < P0.length; b++) if (!(a === 0 && b === P0.length - 1)) dg += Ln(...P0[a], ...P0[b], '#fff', 4, { 'stroke-dasharray':'9 6' });
      return Gp(Gp(shp(p.i, COLS[p.c], { stroke:on ? K.ink : 'rgba(0,0,0,.45)', 'stroke-width':on ? 7 : 3, 'stroke-linejoin':'round' }) + dg, { transform:`rotate(${p.r}) scale(${p.flip ? -p.z : p.z} ${p.z})`, k:'mv:' + k, class:'g' }) + (s.nm ? Th(0, 0, SHAPES[p.i][0], 26, K.ink) : '') + (on ? Gp(Hd(0, -150 * p.z, 'rot:' + k), { transform:`rotate(${p.r})` }) : ''), { transform:`translate(${f(p.x)} ${f(p.y)})` }); }).join('');
    return o;
  },
  on:{ rot:poseOn.rot, mv:{ down(s, p, a) { s.sel = +a[0]; return poseOn.mv.down(s, p, a); }, move:poseOn.mv.move, up(s, p, a, c, m) { if (m && c.o.x < 250) { s.o.splice(s.o.indexOf(c.o), 1); s.sel = -1; } } }, add:{ tap(s, p, [i]) { if (s.o.length >= 30) return; const k = s.o.length; s.o.push({ x:480 + (k * 97) % 460, y:200 + (k * 71) % 280, r:0, i:+i, c:+i % 8, z:1 }); s.sel = k; } } },
  ctl(s) { const p = s.o[s.sel]; return [p && N(p, 'z', '大きさ', { min:.4, max:2.6, step:.2 }), p && B('色をかえる', () => { p.c = (p.c + 1) % 8; }), p && B('うらがえす', () => { p.flip = !p.flip; }), p && B('ふやす', () => { s.o.push({ ...p, x:Math.min(1060, p.x + 40), y:Math.min(600, p.y + 40) }); s.sel = s.o.length - 1; }), p && B('消す', () => { s.o.splice(s.sel, 1); s.sel = -1; }), TG(s, 'nm', '名前'), TG(s, 'dg', '対角線'), B('ぜんぶ消す', () => { s.o = []; s.sel = -1; })]; } });

/* 3D：平行投影。yaw＝横回し、pit＝見下ろす角度 */
const v3 = { sub:(a, b) => a.map((x, i) => x - b[i]), add:(a, b, k = 1) => a.map((x, i) => x + b[i] * k), dot:(a, b) => a.reduce((t, x, i) => t + x * b[i], 0), cross:(a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mul:(a, k) => a.map(x => x * k) };
const view = (yaw, pit) => { const c = Math.cos(rad(yaw)), n = Math.sin(rad(yaw)), C = Math.cos(rad(pit)), S = Math.sin(rad(pit)); return ([x, y, z]) => { const X = c * x - n * y, Y = n * x + c * y; return [X, -(z * C + Y * S), z * S - Y * C]; }; }; /* [画面x, 画面y, 手前ほど大きい] z が上 */
const turn = { down:(s, p) => ({ y:s.yaw, t:s.pit, p }), move(s, p, a, c) { s.yaw = (c.y + (p.x - c.p.x) * .5) % 360; s.pit = clamp(c.t + (p.y - c.p.y) * .4, -80, 88); } };

const NETS = [...[[0, 0], [0, 1], [0, 2], [0, 3], [1, 1], [1, 2]].map(([a, b]) => [[0, 1], [1, 1], [2, 1], [3, 1], [a, 0], [b, 2]]), ...[1, 2, 3].map(k => [[1, 1], [2, 1], [3, 1], [0, 0], [1, 0], [k, 2]]), [[1, 1], [2, 1], [0, 0], [1, 0], [2, 2], [3, 2]], [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [4, 1]]];
function foldNet(cells, t) { /* となりのマスへ順に、辺で t×90°おる */
  const key = c => c[0] + ',' + c[1], left = new Map(cells.map((c, i) => [key(c), i])), out = [], C = Math.cos(t * Math.PI / 2), S = -Math.sin(t * Math.PI / 2);
  const mid = cells.reduce((a, c) => [a[0] + c[0] / cells.length, a[1] + c[1] / cells.length], [0, 0]), st = cells.slice().sort((a, b) => Math.hypot(a[0] - mid[0], a[1] - mid[1]) - Math.hypot(b[0] - mid[0], b[1] - mid[1]))[0];
  const go = (c, o, u, v, n) => { const i = left.get(key(c)); left.delete(key(c)); out.push({ i, o, u, v, n });
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const d = [c[0] + dx, c[1] + dy]; if (!left.has(key(d))) return; const ax = dx ? u : v, sg = dx || dy, dir = v3.mul(ax, sg), nd = v3.add(v3.mul(dir, C), n, S), nn = v3.add(v3.mul(n, C), dir, -S), na = v3.mul(nd, sg), o2 = sg > 0 ? v3.add(o, ax) : v3.add(o, na, -1); dx ? go(d, o2, na, v, nn) : go(d, o2, u, na, nn); }); };
  go(st, [st[0], -st[1], 0], [1, 0, 0], [0, -1, 0], [0, 0, 1]); return out;
}
const isCube = cells => { if (cells.length !== 6) return false; const F = foldNet(cells, 1); return F.length === 6 && new Set(F.map(q => q.n.map(x => Math.round(x)).join())).size === 6; };
tool({ id:'tenkai', cat:'zukei', name:'立方体の展開図', hint:'「くみ立てる」を動かすと箱になります。図をドラッグすると見る向きが変わります。', crop:[20, 60, 790],
  init:() => ({ n:0, t:0, yaw:20, pit:58, m:'net', own:[[2, 1], [2, 2], [2, 3], [1, 2]], op:true, chk:false }), demo:() => ({ n:0, t:.45, yaw:20, pit:50, m:'net', op:true, own:[] }),
  draw(s) {
    const cells = s.m === 'net' ? NETS[s.n] : s.own; let o = Rc(0, 0, W, H, '#fff');
    const F = cells.length ? foldNet(cells, s.t) : [], E = cells.length ? foldNet(cells, 1) : [], ax = q => q.n.map(x => Math.abs(Math.round(x))).join(''), col = { '001':0, '010':1, '100':2 }, name = new Map();
    /* 向かい合う面は同じ色 */
    E.forEach(q => name.set(q.i, s.op ? col[ax(q)] : q.i));
    const full = s.m === 'net', cx = full ? 400 : 330, z = full ? 122 : 100, V = view(s.yaw, s.pit), pts = F.flatMap(q => [q.o, v3.add(q.o, q.u), v3.add(q.o, q.v), v3.add(v3.add(q.o, q.u), q.v)]).map(V);
    if (pts.length) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2, P = p => { const q = V(p); return [cx + (q[0] - mx) * z, 320 + (q[1] - my) * z, q[2]]; };
      const Fs = F.map(q => { const c = [q.o, v3.add(q.o, q.u), v3.add(v3.add(q.o, q.u), q.v), v3.add(q.o, q.v)].map(P); return { ...q, c, d:c.reduce((a, p) => a + p[2], 0) }; }).sort((a, b) => a.d - b.d);
      o += Rc(0, 0, full ? 800 : 640, H, 'transparent', { k:'turn', class:'g' }) + Fs.map(q => { const [a, b, , d] = q.c, m = [b[0] - a[0], b[1] - a[1], d[0] - a[0], d[1] - a[1]], det = m[0] * m[3] - m[1] * m[2]; return Pg(q.c, (det > 0 ? COLS : TINT)[name.get(q.i) % 8], { stroke:K.ink, 'stroke-width':4, 'stroke-linejoin':'round', 'fill-opacity':.95, 'pointer-events':'none' }) + (det > 0 ? Gp(Tx(.5, .5, 'あいうえおか'[q.i], .5, '#fff'), { transform:`matrix(${m.map(f)} ${f(a[0])} ${f(a[1])})` }) : ''); }).join(''); }
    if (full) o += Tx(955, 40, '展開図は 11種類', 26, K.soft) + NETS.map((q, i) => { const x = 820 + (i % 3) * 98, y = 70 + Math.floor(i / 3) * 138; return Gp(Rc(x, y, 92, 130, i === s.n ? '#fdeeb9' : '#f4f1fa', { rx:8, stroke:i === s.n ? K.orange : 'none', 'stroke-width':4 }) + q.map(([a, b]) => { const w = Math.max(...q.map(c => c[0])) + 1, h = Math.max(...q.map(c => c[1])) + 1, u = 16; return Rc(x + 46 - w * u / 2 + a * u, y + 65 - h * u / 2 + b * u, u, u, K.purple, { stroke:'#fff', 'stroke-width':1.5 }); }).join(''), { k:'net:' + i }); }).join('');
    else { const u = 78; o += Tx(870, 40, `マスを 6つ えらぼう（いま ${s.own.length}つ）`, 28, K.soft) + range(30, i => { const a = i % 5, b = Math.floor(i / 5), on = s.own.findIndex(c => c[0] === a && c[1] === b); return Rc(675 + a * u, 70 + b * u, u, u, on >= 0 ? COLS[s.op && name.has(on) ? name.get(on) : on] : '#fff', { stroke:K.line, 'stroke-width':3, k:`own:${a}:${b}` }); });
      if (s.own.length === 6) o += Tx(870, 590, !s.chk ? '組み立てて たしかめよう' : F.length < 6 ? 'はなれている マスが あるよ' : isCube(s.own) ? '立方体に なる！' : '立方体に ならない', 38, s.chk ? (isCube(s.own) ? K.green : K.red) : K.soft); }
    return o;
  },
  on:{ turn, net:{ tap(s, p, [i]) { s.n = +i; s.t = 0; } }, own:{ tap(s, p, [a, b]) { const i = s.own.findIndex(c => c[0] == a && c[1] == b); if (i >= 0) s.own.splice(i, 1); else if (s.own.length < 6) s.own.push([+a, +b]); s.t = 0; s.chk = false; } } },
  ctl(s) { const go = to => { const a = s.t; anim(1800, k => { s.t = a + (to - a) * k; }, () => { if (to) s.chk = true; }); }; return [G(s, 'm', '', [['net', '11種類から'], ['own', '自分で作る']], () => { s.t = 0; }), SL(s, 't', 'くみ立てる'), B(s.t > .5 ? 'ひらく' : 'くみ立てる', () => go(s.t > .5 ? 0 : 1), { main:true }), TG(s, 'op', '向かい合う面を同じ色'), B('真上から見る', () => { s.yaw = 0; s.pit = 88; })]; } });

tool({ id:'enmenseki', cat:'zukei', name:'円の面積の考え方', hint:'円を細かく切ってならべかえます。切る数をふやすと、だんだん長方形に近づきます。', crop:[20, 60, 1080],
  init:() => ({ n:16, t:0, r:10, lab:true }), demo:() => ({ n:16, t:1, r:10, lab:true }),
  draw(s) {
    const R = 165, n = s.n, hw = 180 / n, cx = 210, cy = 260, x0 = 480, dx = Math.PI * R / n, yT = cy - R / 2, yB = cy + R / 2, k = s.t; let o = Rc(0, 0, W, H, '#fff') + Ci(cx, cy, R, '#f7f3fc', { stroke:K.line, 'stroke-width':3, 'stroke-dasharray':'8 7' });
    for (let i = 0; i < n; i++) { const up = i < n / 2, j = up ? i : i - n / 2, a0 = up ? -180 + (j + .5) * 360 / n : 180 - (j + .5) * 360 / n, a1 = up ? -90 : 90, tx = x0 + (2 * j + (up ? 1 : 2)) * dx - dx / 2 + dx / 2, ty = up ? yB : yT, x = cx + (tx - cx) * k, y = cy + (ty - cy) * k, a = a0 + (a1 - a0) * k; o += Pa(sector(x, y, R, a - hw, a + hw), up ? '#f08a84' : '#8bb9ec', { stroke:K.ink, 'stroke-width':n > 40 ? 1 : 2, 'stroke-linejoin':'round' }); }
    if (s.lab && k < .02) o += Ln(cx, cy, cx + R, cy, K.ink, 5) + Th(cx + R / 2, cy - 24, '半径', 28, K.ink) + Tx(740, 200, '円を 同じ大きさに 切って', 34, K.soft) + Tx(740, 260, '長方形の形に ならべかえよう', 34, K.soft);
    if (s.lab && k > .98) { const L = x0 + dx / 2, r = L + Math.PI * R; o += brace(L, r, yB + 16, false) + Tx((L + r) / 2, yB + 66, '円周の半分 ＝ 半径 × 3.14', 30, K.red) + Ln(x0 - 26, yT, x0 - 26, yB, K.blue, 5) + Tx(x0 - 58, cy, '半径', 28, K.blue); }
    const v = num(+(s.r * s.r * 3.14).toFixed(2)); if (s.lab) o += Rc(60, 470, 1000, 150, '#fdeeb9', { rx:14 }) + Tx(560, 512, '円の面積 ＝ 半径 × 半径 × 3.14', 42) + Tx(560, 580, `${num(s.r)} × ${num(s.r)} × 3.14 ＝ ${v}（cm²）`, 36, K.red);
    return o;
  }, on:{},
  ctl(s) { return [G(s, 'n', '切る数', [8, 16, 32, 64].map(v => [v, String(v)])), SL(s, 't', 'ならべかえる'), B(s.t > .5 ? '円にもどす' : 'ならべかえる', () => { const a = s.t, b = a > .5 ? 0 : 1; anim(2200, k => { const e = k * k * (3 - 2 * k); s.t = a + (b - a) * e; }); }, { main:true }), N(s, 'r', '半径', { min:1, max:50, unit:'cm' }), TG(s, 'lab', '説明と式')]; } });

const protG = R => { let a = '', b = '', t = ''; for (let i = 0; i <= 180; i++) { const c = Math.cos(rad(i)), n = -Math.sin(rad(i)), l = i % 10 === 0 ? 26 : i % 5 === 0 ? 18 : 11, q = `M${f(R * c)} ${f(R * n)}L${f((R - l) * c)} ${f((R - l) * n)}`; if (i % 5) a += q; else b += q; if (i % 10 === 0) t += Tx((R - 42) * c, (R - 42) * n, 180 - i, 17, K.blue, 'middle', { transform:`rotate(${90 - i} ${f((R - 42) * c)} ${f((R - 42) * n)})` }) + Tx((R - 68) * c, (R - 68) * n, i, 17, K.red, 'middle', { transform:`rotate(${90 - i} ${f((R - 68) * c)} ${f((R - 68) * n)})` }); }
  return Pa(`M${-R} 0A${R} ${R} 0 0 1 ${R} 0V30H${-R}Z M${-R * .5} -14A${R * .5} ${R * .5} 0 0 1 ${R * .5} -14Z`, 'rgba(190,225,245,.55)', { 'fill-rule':'evenodd', stroke:'#33789a', 'stroke-width':2.5 }) + Pa(a, 'none', { stroke:K.ink, 'stroke-width':1 }) + Pa(b, 'none', { stroke:K.ink, 'stroke-width':2 }) + Ln(-R, 0, R, 0, K.ink, 1.5) + Ln(0, -20, 0, 14, K.ink, 2.5) + Ln(-14, 0, 14, 0, K.ink, 2.5) + t; };
tool({ id:'bundoki', cat:'zukei', name:'分度器', hint:'直線の先の丸で角の大きさを変え、分度器を動かしてはかります。', crop:[140, 130, 780],
  init:() => ({ o:[{ x:640, y:560, r:0 }], a:60, ans:false, pr:true, base:0 }), demo:() => ({ o:[{ x:500, y:520, r:0 }], a:60, ans:true, pr:true, base:0 }),
  draw(s) {
    const x = 500, y = s.a > 180 ? 320 : 520, L = s.a > 180 ? 290 : 420, P = (d, q) => [x + q * Math.cos(rad(d)), y - q * Math.sin(rad(d))], e = P(s.a, L), b = P(0, L), r = 62;
    let o = Rc(0, 0, W, H, '#fff') + Pa(sector(x, y, r, -s.a, 0), '#fdeeb9', { stroke:K.orange, 'stroke-width':3 }) + (s.a === 90 ? Pa(`M${x + 34} ${y}v-34h-34`, 'none', { stroke:K.orange, 'stroke-width':4 }) : '') + Ln(x, y, ...b, K.ink, 5) + Ln(x, y, ...e, K.ink, 5);
    const p = s.o[0]; if (s.pr) o += poseG(p, 0, Gp(protG(330), { k:'mv:0', class:'g' }) + Hd(0, -215, 'rot:0', K.teal));
    o += Ci(x, y, 7, K.ink) + Hd(...e, 'arm');
    return o + (s.ans ? Rc(900, 30, 200, 100, '#fdeeb9', { rx:14 }) + Tx(1000, 80, s.a + '°', 60, K.red) : '');
  },
  on:{ ...poseOn, arm:{ down:() => 1, move(s, p) { const y = s.a > 180 ? 320 : 520; let a = Math.round(Math.atan2(y - p.y, p.x - 500) * 180 / Math.PI); if (a < 0) a = s.a <= 180 ? (a > -90 ? 1 : 180) : a + 360; s.a = clamp(a, 1, 359); } }, mv:{ ...poseOn.mv, up(s, p, a, c, m) { const y = s.a > 180 ? 320 : 520; if (m && Math.hypot(c.o.x - 500, c.o.y - y) < 14) { c.o.x = 500; c.o.y = y; } } } },
  ctl:s => [N(s, 'a', '角度', { min:1, max:359, unit:'°' }), TG(s, 'pr', '分度器'), B('頂点に合わせる', () => { const o = s.o[0]; o.x = 500; o.y = s.a > 180 ? 320 : 520; o.r = 0; }), TG(s, 'ans', '答え'), B('何度かな？', () => { s.a = rnd(2, 34) * 5; s.ans = false; s.o[0] = { x:700, y:590, r:0 }; }, { main:true })] });

/* 立体（へこみのない形）を面で持ち、見える面・見えない辺をかき分ける */
const SOLID = { rippo:'立方体', choku:'直方体', enchu:'円柱', kyu:'球', sankaku:'三角柱', ensui:'円すい' };
const SINFO = { rippo:[6, 12, 8], choku:[6, 12, 8], sankaku:[5, 9, 6], enchu:'底面は 合同な2つの円、側面は 曲面', ensui:'底面は 円、側面は 曲面、頂点は 1つ', kyu:'どこから見ても 円に見える' };
function solid(k, w, d, h) { const prism = (b, h) => { const n = b.length, lo = b.map(p => [...p, -h / 2]), hi = b.map(p => [...p, h / 2]); return [lo, hi, ...arr(n, i => [lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]])]; }, cir = r => arr(48, i => [r * Math.cos(i * Math.PI / 24), r * Math.sin(i * Math.PI / 24)]);
  if (k === 'rippo') { d = h = w; } if (k === 'rippo' || k === 'choku') return prism([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], h); if (k === 'sankaku') return prism([[-w / 2, -w * .29], [w / 2, -w * .29], [0, w * .577]], h); if (k === 'enchu') return prism(cir(w / 2), h);
  const c = cir(w / 2).map(p => [...p, -h / 2]); return [c, ...arr(48, i => [c[i], c[(i + 1) % 48], [0, 0, h / 2]])]; }
const drawSolid = (k, w, d, h, yaw, pit, cx, cy, z, hid, face, c) => {
  const V = view(yaw, pit); if (k === 'kyu') { const r = w / 2 * z, rx = f(r * Math.abs(Math.sin(rad(pit)))); return Ci(cx, cy, r, face ? TINT[c] : '#fff', { stroke:K.ink, 'stroke-width':5 }) + (hid ? Pa(`M${cx - r} ${cy}A${r} ${rx} 0 0 1 ${cx + r} ${cy}`, 'none', { stroke:K.soft, 'stroke-width':3, 'stroke-dasharray':'10 8' }) : '') + Pa(`M${cx - r} ${cy}A${r} ${rx} 0 0 0 ${cx + r} ${cy}`, 'none', { stroke:K.ink, 'stroke-width':3 }) + Ci(cx, cy, 5, K.ink); }
  const F = solid(k, w, d, h), E = new Map(); let o = '';
  const Q = F.map(q => { let n = v3.cross(v3.sub(q[1], q[0]), v3.sub(q[2], q[1])); const l = Math.hypot(...n); n = v3.mul(n, 1 / l); const m = v3.mul(q.reduce((a, p) => v3.add(a, p)), 1 / q.length); if (v3.dot(n, m) < 0) n = v3.mul(n, -1); const p = q.map(V).map(a => [cx + a[0] * z, cy + a[1] * z]), vis = V(n)[2] > 1e-6;
    q.forEach((a, i) => { const b = q[(i + 1) % q.length], id = [a, b].map(t => t.map(x => x.toFixed(3)).join()).sort().join('|'); (E.get(id) || E.set(id, { a:p[i], b:p[(i + 1) % p.length], f:[] }).get(id)).f.push({ n, vis }); }); return { p, vis, n }; });
  if (face) o += Q.filter(q => q.vis).map(q => { const L = clamp(.5 + .5 * v3.dot(q.n, [.35, -.5, .79]), 0, 1); return Pg(q.p, COLS[c], { 'fill-opacity':f(.25 + (1 - L) * .55), stroke:'none' }); }).join('');
  const back = [], front = []; E.forEach(e => { const [x, y] = e.f; if (!y) return; const sharp = v3.dot(x.n, y.n) < .8; if (x.vis !== y.vis || (sharp && (x.vis || y.vis))) front.push(e); else if (sharp) back.push(e); });
  const path = l => l.map(e => `M${f(e.a[0])} ${f(e.a[1])}L${f(e.b[0])} ${f(e.b[1])}`).join('');
  /* 曲線の点線は1つおきにかく */
  const curved = k === 'enchu' || k === 'ensui'; if (hid) o += curved ? Pa(path(back.filter((_, i) => i % 2 === 0)), 'none', { stroke:K.soft, 'stroke-width':3 }) : Pa(path(back), 'none', { stroke:K.soft, 'stroke-width':3, 'stroke-dasharray':'10 8' });
  return o + Pa(path(front), 'none', { stroke:K.ink, 'stroke-width':5, 'stroke-linecap':'round' });
};
tool({ id:'rittai', cat:'zukei', name:'立体', hint:'図をドラッグすると、くるくる回せます。', crop:[20, 60, 820],
  init:() => ({ k:'choku', w:5, d:4, h:3, yaw:28, pit:22, hid:true, face:true, info:true }),
  draw(s) {
    const z = Math.min(66, 520 / Math.hypot(s.w, s.k === 'choku' ? s.d : s.w * (s.k === 'sankaku' ? .9 : 0), 'rippo kyu'.includes(s.k) ? s.w : s.h)), q = SINFO[s.k], c = Object.keys(SOLID).indexOf(s.k);
    let o = Rc(0, 0, W, H, '#fff') + drawSolid(s.k, s.w, s.d, s.h, s.yaw, s.pit, 400, 320, z, s.hid, s.face, c) + Rc(0, 0, 780, H, 'transparent', { k:'turn', class:'g' });
    if (s.info) o += Tx(930, 90, SOLID[s.k], 54) + (Array.isArray(q) ? ['面', '辺', '頂点'].map((t, i) => Rc(800, 160 + i * 100, 260, 84, TINT[i], { rx:12 }) + Tx(880, 202 + i * 100, t, 34) + Tx(1000, 202 + i * 100, q[i], 48, COLS[[0, 1, 5][i]])).join('') : q.split('、').map((t, i) => Tx(930, 190 + i * 64, t, 25, K.soft)).join(''));
    return o;
  },
  on:{ turn },
  ctl:s => [G(s, 'k', '', Object.entries(SOLID)), N(s, 'w', { rippo:'1辺', choku:'横', sankaku:'底辺' }[s.k] || '直径', { min:1, max:10 }), s.k === 'choku' && N(s, 'd', 'たて', { min:1, max:10 }), !'rippo kyu'.includes(s.k) && N(s, 'h', '高さ', { min:1, max:10 }), TG(s, 'hid', '見えない辺'), TG(s, 'face', '面の色'), B('真上', () => { s.yaw = 0; s.pit = 88; }), B('正面', () => { s.yaw = 0; s.pit = 0; }), B('ななめ', () => { s.yaw = 28; s.pit = 22; }), TG(s, 'info', '説明')] });

const KOU = { hei:['平行四辺形', '底辺 × 高さ'], san:['三角形', '底辺 × 高さ ÷ 2'], dai:['台形', '（上底 ＋ 下底）× 高さ ÷ 2'], hishi:['ひし形', '対角線 × 対角線 ÷ 2'], cho:['長方形', 'たて × 横'] };
tool({ id:'kousiki', cat:'zukei', name:'面積の公式カード', hint:'「形を変える」で、公式のわけが見られます。オレンジの丸で形を変えられます。', crop:[30, 60, 780],
  init:() => ({ k:'hei', b:7, h:5, a:4, x:3, t:0, f:true, ans:true }),
  draw(s) {
    const u = 40, X0 = 80, Y0 = 440, { k, b, h, a, x, t } = s, P = (px, py) => [X0 + px * u, Y0 - py * u], st = { stroke:K.ink, 'stroke-width':4, 'stroke-linejoin':'round' }; let o = Rc(0, 0, W, H, '#fff') + gridL(40, 40, 760, 440, u, '#cfe6d6', 1.5);
    const rotAbout = (pts, m, ang) => pts.map(([p, q]) => { const c = Math.cos(rad(ang)), n = Math.sin(rad(ang)); return [m[0] + (p - m[0]) * c - (q - m[1]) * n, m[1] + (p - m[0]) * n + (q - m[1]) * c]; }), M = pts => pts.map(p => P(...p)), cop = (pts, m) => t > .01 ? Pg(M(rotAbout(pts, m, -180 * t)), 'rgba(147,189,235,.8)', { ...st, 'stroke-dasharray':'10 6' }) : '';
    const base = (l, y = 0, n = '底辺', x1 = 0, c = K.red) => Ln(...P(x1, y), ...P(x1 + l, y), c, 8) + Th(P(x1 + l / 2, 0)[0], Y0 + 28, `${n} ${num(l)}cm`, 26, c), hei = px => Ln(...P(px, 0), ...P(px, h), K.blue, 5, { 'stroke-dasharray':'9 6' }) + Th(P(px, 0)[0] + 12, P(0, h / 2)[1], `高さ ${h}cm`, 24, K.blue, 'start');
    let e = '', v = 0, note = '';
    if (k === 'hei') { const xx = Math.min(x, b); o += Pg(M([[xx, 0], [b, 0], [b + xx, h], [xx, h]]), '#f7b5b1', st) + (xx ? Pg(M([[b * t, 0], [xx + b * t, 0], [xx + b * t, h]]), t > .01 ? '#93bdeb' : '#f7b5b1', st) : '') + (t < .02 ? base(b) + hei(xx) : t > .98 ? base(b, 0, '横＝底辺', xx) + hei(xx) : '') + (t < .02 ? Hd(...P(xx, h), 'px') + Hd(...P(b, 0), 'pb') : ''); e = `${b} × ${h}`; v = b * h; note = '左の三角形を 右へ動かすと 長方形になる'; }
    if (k === 'san') { const T = [[0, 0], [b, 0], [x, h]]; o += cop(T, [(b + x) / 2, h / 2]) + Pg(M(T), '#f7b5b1', st) + (t < .02 || t > .98 ? base(b) + hei(x) : '') + (t < .02 ? Hd(...P(x, h), 'px') + Hd(...P(b, 0), 'pb') : ''); e = `${b} × ${h} ÷ 2`; v = b * h / 2; note = '同じ三角形を 2つ合わせると 平行四辺形'; }
    if (k === 'dai') { const T = [[0, 0], [b, 0], [x + a, h], [x, h]]; o += cop(T, [(b + x + a) / 2, h / 2]) + Pg(M(T), '#f7b5b1', st) + (t < .02 || t > .98 ? base(b, 0, '下底') + Ln(...P(x, h), ...P(x + a, h), K.green, 8) + Th(P(x + a / 2, h)[0], P(0, h)[1] - 24, `上底 ${a}cm`, 26, K.green) + hei(x) : '') + (t < .02 ? Hd(...P(x, h), 'px') + Hd(...P(b, 0), 'pb') : ''); e = `（${a} ＋ ${b}）× ${h} ÷ 2`; v = (a + b) * h / 2; note = '同じ台形を 2つ合わせると 平行四辺形'; }
    if (k === 'hishi') { const c = [b / 2, h / 2], V4 = [[b / 2, 0], [b, h / 2], [b / 2, h], [0, h / 2]]; if (t > .01) V4.forEach((p, i) => { const q = V4[(i + 1) % 4]; o += Pg(M(rotAbout([p, q, c], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], 180 * t)), 'rgba(147,189,235,.8)', { ...st, 'stroke-dasharray':'10 6' }); }); o += Pg(M(V4), '#f7b5b1', st) + Ln(...P(0, h / 2), ...P(b, h / 2), K.red, 5) + Ln(...P(b / 2, 0), ...P(b / 2, h), K.blue, 5) + (t < .02 || t > .98 ? Th(X0 + b * u / 2, Y0 + 28, `対角線 ${b}cm と ${h}cm`, 26, K.ink) : '') + (t < .02 ? Hd(...P(b, h / 2), 'pb') + Hd(...P(b / 2, h), 'ph') : ''); e = `${b} × ${h} ÷ 2`; v = b * h / 2; note = '4つの三角形を うつすと 2倍の長方形'; }
    if (k === 'cho') { o += Pg(M([[0, 0], [b, 0], [b, h], [0, h]]), '#f7b5b1', st) + gridL(X0, Y0 - h * u, b * u, h * u, u, '#fff', 2 + t * 3) + base(b, 0, '横') + Ln(...P(0, 0), ...P(0, h), K.blue, 8) + Th(X0 + 12, P(0, h / 2)[1], `たて ${h}cm`, 24, K.blue, 'start') + Hd(...P(b, h), 'pc'); e = `${h} × ${b}`; v = b * h; note = '1cm²の正方形が たて×横 こ ならぶ'; }
    o += Rc(820, 40, 280, 440, '#f1ecfa', { rx:14 }) + Tx(960, 86, KOU[k][0], 38) + (t > .5 || k === 'cho' ? note.split(' ').reduce((l, w) => { if (l.length && (l[l.length - 1] + w).length <= 10) l[l.length - 1] += w; else l.push(w); return l; }, []).map((w, i) => Tx(960, 170 + i * 48, w, 25, K.soft)).join('') : Tx(960, 190, '「形を変える」を', 25, K.soft) + Tx(960, 234, 'おしてみよう', 25, K.soft));
    if (s.f) o += Rc(20, 500, 1080, 126, '#fdeeb9', { rx:14 }) + Tx(560, 534, `${KOU[k][0]}の面積 ＝ ${KOU[k][1]}`, 36) + Tx(560, 594, `${e} ＝ ${s.ans ? num(v) + '（cm²）' : '□'}`, 38, K.red);
    return o;
  },
  mx:s => ({ hei:18 - s.x, san:9, dai:18 - s.a - s.x > 9 ? 9 : Math.max(2, 18 - s.a - s.x), hishi:16, cho:18 }[s.k]),
  on:{ px:{ down:() => 1, move(s, p) { s.x = clamp(Math.round((p.x - 80) / 40), 0, s.k === 'hei' ? Math.min(s.b, 18 - s.b, 8) : s.k === 'dai' ? Math.min(8, 18 - s.a - s.b) : 9); s.h = clamp(Math.round((440 - p.y) / 40), 1, 9); } }, pb:{ down:() => 1, move(s, p) { s.b = clamp(Math.round((p.x - 80) / 40), 1, cur.mx(s)); if (s.k === 'hei') s.x = Math.min(s.x, s.b); } }, ph:{ down:() => 1, move(s, p) { s.h = clamp(Math.round((440 - p.y) / 40), 1, 9); } }, pc:{ down:() => 1, move(s, p) { s.b = clamp(Math.round((p.x - 80) / 40), 1, 18); s.h = clamp(Math.round((440 - p.y) / 40), 1, 9); } } },
  ctl:s => [G(s, 'k', '', Object.entries(KOU).map(([k, v]) => [k, v[0]]), () => { s.b = 7; s.h = 5; s.x = 3; s.a = 4; s.t = 0; if (s.k === 'hishi') { s.b = 8; s.h = 6; } }),
    s.k === 'dai' && N(s, 'a', '上底', { min:1, max:Math.max(1, Math.min(9, 18 - s.b - s.x)), unit:'cm' }), N(s, 'b', { dai:'下底', hishi:'対角線1', cho:'横' }[s.k] || '底辺', { min:1, max:cur.mx(s), unit:'cm', after:() => { if (s.k === 'hei') s.x = Math.min(s.x, s.b); } }), N(s, 'h', { hishi:'対角線2', cho:'たて' }[s.k] || '高さ', { min:1, max:9, unit:'cm' }),
    s.k !== 'cho' && B(s.t > .5 ? '元にもどす' : '形を変える', () => { const a = s.t, b = a > .5 ? 0 : 1; anim(1500, k => { s.t = a + (b - a) * k; }); }, { main:true }), TG(s, 'f', '公式'), TG(s, 'ans', '答え')] });
