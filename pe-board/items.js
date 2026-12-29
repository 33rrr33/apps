/* 体育ボード：素材と背景（すべてこのアプリ用に描き起こしたSVG） */
'use strict';
const W = 1600, H = 1000;
const FONT = "'Hiragino Maru Gothic ProN','Hiragino Sans','BIZ UDGothic','Yu Gothic UI',Meiryo,'Noto Sans CJK JP',sans-serif";
const K = '#26384a';                       // りんかく線
const COL = { red:'#e5383b', blue:'#1f74d6', yellow:'#ffc928', green:'#2a9d4f', orange:'#f5811f', purple:'#8148c4', pink:'#f27ba5', white:'#ffffff', black:'#2b3440' };
const COLN = { red:'赤', blue:'青', yellow:'黄', green:'緑', orange:'オレンジ', purple:'むらさき', pink:'ピンク', white:'白', black:'黒' };
const inkOn = c => (c === 'white' || c === 'yellow' || c === 'pink') ? K : '#fff';
const SKIN = '#f9cfa8', WOOD = '#e8b878', WOOD2 = '#cf9550', STEEL = '#b9c6d1';
const esc = s => String(s).replace(/[&<>"']/g, m => '&#' + m.charCodeAt(0) + ';');

let flipNow = 1;                           // 左右反転中でも文字は裏返さない
const R = (x, y, w, h, r, f, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${K}" stroke-width="3" ${e}/>`;
const C = (x, y, r, f, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${K}" stroke-width="3" ${e}/>`;
const E = (x, y, a, b, f, e = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke="${K}" stroke-width="3" ${e}/>`;
const P = (d, f = 'none', e = '') => `<path d="${d}" fill="${f}" stroke="${K}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" ${e}/>`;
const L = (d, c = K, w = 3, e = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${e}/>`;
const T = (x, y, s, size, f = K, e = '') => `<g transform="translate(${x} ${y}) scale(${flipNow} 1)"><text text-anchor="middle" y="${size * .36}" font-family="${FONT}" font-weight="800" font-size="${size}" fill="${f}" ${e}>${esc(s)}</text></g>`;

let mctx;
function textW(s, size) {
  if (!mctx) mctx = document.createElement('canvas').getContext('2d');
  mctx.font = `800 100px ${FONT}`;
  return mctx.measureText(s).width * size / 100;
}

/* ---- 人 ---- */
const pts = a => 'M' + a.map(p => p.join(' ')).join('L');
const mir = a => a.map(p => [-p[0], p[1]]);
const POSE = {
  stand:{ h:[0,-40,0], n:[0,-18], p:[0,10], a:[[-9,-18],[-19,-3],[-21,12]], l:[[-6,12],[-7,32],[-8,50]], front:1 },
  hand:{ h:[0,-40,0], n:[0,-18], p:[0,10], a:[[-9,-18],[-19,-3],[-21,12]], b:[[9,-18],[23,-34],[22,-58]], l:[[-6,12],[-7,32],[-8,50]], front:1 },
  cheer:{ h:[0,-40,0], n:[0,-18], p:[0,10], a:[[-9,-18],[-24,-32],[-26,-56]], l:[[-6,12],[-12,32],[-17,50]], front:1 },
  hang:{ h:[0,-38,0], n:[0,-16], p:[0,14], a:[[-9,-16],[-20,-36],[-20,-62]], l:[[-6,16],[-6,38],[-6,58]], front:1 },
  support:{ h:[0,-52,0], n:[0,-30], p:[0,2], a:[[-9,-30],[-20,-16],[-20,2]], l:[[-6,6],[-6,28],[-6,50]], front:1 },
  straddle:{ h:[0,-30,0], n:[0,-8], p:[0,20], a:[[-9,-8],[-20,6],[-15,24]], l:[[-6,22],[-32,30],[-58,36]], front:1 },
  run:{ h:[9,-40,8], n:[5,-18], p:[-2,10], a:[[5,-15],[15,-2],[29,-10]], b:[[3,-15],[-13,-8],[-20,6]], l:[[0,12],[19,22],[16,44]], m:[[-2,12],[-10,32],[-33,36]] },
  sit:{ h:[-2,-14,0], n:[-5,8], p:[-11,36], a:[[-4,12],[6,26],[22,24]], b:[[-4,12],[8,24],[20,26]], l:[[-8,40],[14,18],[22,48]], m:[[-8,40],[10,16],[17,48]] },
  roll:{ h:[25,14,120], n:[12,2], p:[-18,-10], a:[[12,2],[26,-4],[42,6]], b:[[12,2],[24,-6],[40,4]], l:[[-18,-10],[-4,-32],[12,-14]], m:[[-18,-10],[-8,-32],[8,-16]], curve:[0,-16] },
  dive:{ h:[28,20,110], n:[12,6], p:[-18,-14], a:[[12,8],[24,26],[34,44]], b:[[12,8],[18,28],[28,44]], l:[[-18,-14],[-26,14],[-38,42]], m:[[-18,-14],[-22,16],[-30,44]], curve:[4,-14] },
  handstand:{ h:[4,24,180], n:[0,8], p:[0,-22], a:[[0,8],[7,28],[5,52]], b:[[-2,8],[-8,28],[-6,52]], l:[[0,-22],[3,-46],[4,-68]], m:[[0,-22],[-3,-46],[-2,-68]] },
  vault:{ h:[22,-28,15], n:[13,-9], p:[-15,-16], a:[[12,-6],[17,10],[18,28]], b:[[10,-6],[12,10],[12,28]], l:[[-15,-14],[-4,2],[8,16]], m:[[-15,-14],[-34,-16],[-54,-10]] },
  jump:{ h:[12,-42,10], n:[8,-20], p:[-4,6], a:[[8,-16],[24,-14],[38,-22]], b:[[6,-16],[-10,-10],[-20,0]], l:[[-2,8],[22,0],[46,6]], m:[[-4,8],[-22,18],[-42,6]] },
  kick:{ h:[-6,-40,-4], n:[-5,-18], p:[0,10], a:[[-4,-15],[12,-10],[25,-20]], b:[[-5,-15],[-20,-10],[-31,-20]], l:[[2,12],[18,28],[38,32]], m:[[-2,12],[-6,32],[-11,50]] },
  shoot:{ h:[2,-38,-12], n:[0,-16], p:[-2,12], a:[[2,-14],[16,-30],[16,-56]], b:[[0,-14],[12,-32],[13,-56]], l:[[0,14],[7,32],[3,51]], m:[[-4,14],[-3,33],[-12,50]] },
  dribble:{ h:[8,-36,6], n:[4,-14], p:[-4,14], a:[[5,-11],[18,2],[32,8]], b:[[3,-11],[-10,0],[-16,12]], l:[[-2,16],[13,30],[10,50]], m:[[-4,16],[-14,32],[-26,48]] },
  adult:{ h:[0,-58,0], n:[0,-35], p:[0,2], a:[[-11,-34],[-24,-15],[-26,4]], b:[[11,-34],[30,-24],[46,-34]], l:[[-7,4],[-8,30],[-9,54]], front:1 },
};
function person(name, c) {
  const p = POSE[name], adult = name === 'adult', col = COL[c] || COL.red;
  const b = p.b || mir(p.a), m = p.m || mir(p.l);
  const arm = a => L(pts(a), K, 14) + L(pts(a), SKIN, 8.5) + (adult ? L(pts(a.slice(0, 2)), col, 9) : '');
  const leg = l => {
    const e = l[2], k = l[1];
    const dx = p.front ? (name === 'straddle' ? 0 : Math.sign(e[0]) * 3) : 4;
    const mid = [l[0][0] + (k[0] - l[0][0]) * .6, l[0][1] + (k[1] - l[0][1]) * .6];
    return L(pts(l), K, 16) + L(pts(l), adult ? '#33475c' : SKIN, 10.5) +
      E(e[0] + dx, e[1] + 2, 8, 5.5, '#fff') + (adult ? '' : L(pts([l[0], mid]), K, 19) + L(pts([l[0], mid]), '#2f5597', 13.5));
  };
  const q = p.curve ? `M${p.n.join(' ')}Q${p.curve.join(' ')} ${p.p.join(' ')}` : pts([p.n, p.p]);
  const body = L(q, K, 30) + L(q, col, 24);
  const cap = c === 'white' ? '#fff' : col;
  const eyes = p.front ? '<circle cx="-5.5" cy="3" r="2.2" fill="#26384a"/><circle cx="5.5" cy="3" r="2.2" fill="#26384a"/>' + L('M-4 9Q0 12 4 9', K, 2)
    : '<circle cx="8" cy="3" r="2.3" fill="#26384a"/>' + L('M6 10Q9 11 11 9', K, 2);
  const hat = adult ? P('M-16 -1Q-18 -18 0 -18Q18 -18 16 -1Q10 -9 0 -8Q-10 -9 -16 -1Z', '#4a3528')
    : P('M-16 -3A16 16 0 0 1 16 -3Z', cap) + (p.front ? L('M-17 -3H17', K, 4) : L('M4 -3H24', K, 6) + L('M5 -3H23', cap, 2.5));
  const head = `<g transform="translate(${p.h[0]} ${p.h[1]}) rotate(${p.h[2]})">${C(0, 0, 16, SKIN)}${eyes}${hat}</g>`;
  if (p.front) return leg(p.l) + leg(m) + arm(p.a) + arm(b) + body + head + (adult ? L('M-6 -33L0 -20L6 -33', '#fff', 2.5) + C(0, -18, 4, COL.yellow) : '');
  return arm(b) + leg(m) + leg(p.l) + body + head + arm(p.a);
}

/* ---- 部品 ---- */
const mesh = (x, y, w, h, g, c = '#fff', sw = 2) => {
  let d = ''; for (let i = x; i <= x + w + .1; i += g) d += `M${i.toFixed(1)} ${y}V${y + h}`;
  for (let j = y; j <= y + h + .1; j += g) d += `M${x} ${j.toFixed(1)}H${x + w}`; return L(d, c, sw);
};
function box(n, wide) {                    // 跳び箱（n段）
  const st = 20, top = 22, hgt = n * st + top, y0 = -hgt / 2;
  const t = wide ? 122 : 46, add = wide ? 3 : 5; let s = '';
  for (let i = 0; i < n; i++) {
    const a = t / 2 + i * add, b = t / 2 + (i + 1) * add, y = y0 + top + i * st;
    s += P(`M${-a} ${y}H${a}L${b} ${y + st}H${-b}Z`, i % 2 ? '#dfa964' : WOOD) + T(0, y + st / 2, i + 1, 14);
  }
  return s + R(-t / 2 - 3, y0, t + 6, top, 9, '#fdf6e6') + L(`M${-t / 2 + 6} ${y0 + 7}H${t / 2 - 6}`, '#fff', 4);
}
const mat = (o, c) => {
  const w = o.w, h = o.h, x = -w / 2, y = -h / 2; let ears = '';
  for (const i of [-.3, .3]) ears += L(`M${w * i - 11} ${y}q11 -13 22 0M${w * i - 11} ${y + h + 9}q11 13 22 0`, '#f4f7fa', 5);
  return ears + R(x, y + 9, w, h, 7, K) + R(x, y, w, h, 7, COL[c]) + `<rect x="${x + 7}" y="${y + 7}" width="${w - 14}" height="${h - 14}" rx="3" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.5"/>`;
};
const arrowHead = (x, y, a, c) => `<g transform="translate(${x} ${y}) rotate(${a})">${`<path d="M4 0L-30 -24V24Z" fill="${c}" stroke="#fff" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/>`}</g>`;
const arr = (o, dash, both) => {
  const c = COL[o.c], a = o.w / 2, s = both ? -a + 24 : -a, d = `M${s} 0H${a - 26}`;
  return L(d, '#fff', 21) + L(d, c, 12, dash ? 'stroke-dasharray="4 25"' : '') + arrowHead(a, 0, 0, c) + (both ? arrowHead(-a, 0, 180, c) : '');
};
const curve = (o, d, x, y, a) => L(d, '#fff', 21) + L(d, COL[o.c], 12) + arrowHead(x, y, a, COL[o.c]);
function track(o, n) {
  const lane = 24, w = o.w, h = o.h; let s = '';
  const ov = i => { const a = w / 2 - i * lane, b = h / 2 - i * lane, r = Math.min(a, b); return `M${-a + r} ${-b}H${a - r}A${r} ${r} 0 0 1 ${a - r} ${b}H${-a + r}A${r} ${r} 0 0 1 ${-a + r} ${-b}Z`; };
  s += `<path d="${ov(0)}${ov(n)}" fill="#c9744c" fill-rule="evenodd"/>`;
  for (let i = 0; i <= n; i++) s += L(ov(i), '#fff', 4);
  return s + L(`M0 ${h / 2}V${h / 2 - n * lane}`, '#fff', 9);
}
const star = (r, q) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, z = i % 2 ? q : r; d += (i ? 'L' : 'M') + (Math.cos(a) * z).toFixed(1) + ' ' + (Math.sin(a) * z).toFixed(1); } return d + 'Z'; };
const lines = s => String(s).split('\n').slice(0, 4);
function label(o) {
  const ls = lines(o.t), z = 44, w = Math.max(70, ...ls.map(l => textW(l, z))) + 44, h = ls.length * 54 + 20;
  return R(-w / 2, -h / 2, w, h, 16, COL[o.c], 'style="stroke-width:4"') + ls.map((l, i) => T(0, -h / 2 + 37 + i * 54, l, z, inkOn(o.c))).join('');
}
function bubble(o) {
  const ls = lines(o.t), z = 38, w = Math.max(80, ...ls.map(l => textW(l, z))) + 48, h = ls.length * 48 + 28, x = w / 2, y = h / 2;
  return P(`M${-x + 22} ${-y}H${x - 22}Q${x} ${-y} ${x} ${-y + 22}V${y - 22}Q${x} ${y} ${x - 22} ${y}H${-x + 62}L${-x + 26} ${y + 34}L${-x + 30} ${y}H${-x + 22}Q${-x} ${y} ${-x} ${y - 22}V${-y + 22}Q${-x} ${-y} ${-x + 22} ${-y}Z`, COL[o.c], 'style="stroke-width:4"') +
    ls.map((l, i) => T(0, -y + 38 + i * 48, l, z, inkOn(o.c))).join('');
}
const goalFront = (w, h) => mesh(-w / 2, -h / 2, w, h, w / 14, '#eef3f7', 2.5) + L(`M${-w / 2} ${h / 2}V${-h / 2}H${w / 2}V${h / 2}`, K, 13) + L(`M${-w / 2} ${h / 2}V${-h / 2}H${w / 2}V${h / 2}`, '#fff', 8);
const gate = (o, c) => R(-120, -70, 26, 150, 5, COL[c]) + R(94, -70, 26, 150, 5, COL[c]) + R(-136, -108, 272, 58, 12, '#fff') + `<g fill="none" stroke="${COL[c]}" stroke-width="5"><rect x="-128" y="-100" width="256" height="42" rx="7"/></g>` + T(0, -79, o.t, 34) +
  [-107, 107].map(x => [-34, 0, 34].map(y => C(x, y, 7, '#fff')).join('')).join('');

const hand = (o, m) => R(-36,-44,72,88,10,'#fff') + `<g transform="scale(${m} 1)">${(d => L(d,K,15)+L(d,COL[o.c],10))('M-14 6V-20M-3 4V-28M8 4V-26M18 8V-15M-14 22L20 22M-14 14L20 14M16 24L27 6'.replace('M16 24L27 6','M14 24L28 8'))}<rect x="-19" y="4" width="37" height="28" rx="9" fill="${COL[o.c]}"/></g>`;
/* ---- 素材のいちらん ---- */
const CATS = [['yard','校庭'],['gym','体育館'],['set','器械運動セット'],['people','人・ビブス'],['mark','矢印・しるし'],['text','文字'],['fes','運動会']];
const D = {};                              // 種類 → {n:名前, cat, d:描く関数, ...はじめの値}
const add = (k, n, cat, d, o = {}) => { D[k] = { n, cat, d, ...o }; };

// 校庭
add('soccer','サッカーボール','yard',()=>C(0,0,26,'#fff')+P('M0 -10L10 -3L6 9H-6L-10 -3Z',K)+L('M0 -10V-25M10 -3L24 -8M6 9L15 21M-6 9L-15 21M-10 -3L-24 -8',K,3)+P('M-7 -25L0 -20L7 -25ZM24 -10L20 -2L25 5ZM17 20L9 19L8 25ZM-17 20L-9 19L-8 25ZM-24 -10L-20 -2L-25 5Z',K));
add('basket','バスケットボール','yard',()=>C(0,0,27,'#ee7f2d')+L('M-27 0H27M0 -27V27M-19 -19Q-4 0 -19 19M19 -19Q4 0 19 19',K,2.5));
add('volley','バレーボール','yard',()=>C(0,0,27,'#fff')+P('M0 0Q-4 -16 -20 -18A27 27 0 0 1 8 -26Q12 -10 0 0Z','#ffd447')+P('M0 0Q16 4 26 -7A27 27 0 0 1 14 23Q-2 14 0 0Z','#3a86d8')+L('M0 0Q-14 8 -18 20M-27 3Q-12 2 0 0',K,2.5));
add('ball','ドッジボール','yard',o=>C(0,0,27,COL[o.c])+L('M-15 -12Q-9 -20 0 -20','#fff',5),{c:'red'});
add('smallball','小さいボール','yard',o=>C(0,0,15,COL[o.c])+L('M-7 -5Q-4 -9 0 -9','#fff',3),{c:'yellow'});
add('rugby','タグラグビー','yard',()=>E(0,0,34,21,'#c8693a')+L('M-12 0H12M-8 -5V5M0 -5V5M8 -5V5','#fff',3)+L('M-22 -15Q-15 0 -22 15M22 -15Q15 0 22 15','#fff',3));
add('cone','コーン','yard',o=>R(-29,26,58,12,4,COL[o.c])+P('M-7 -38H7L21 27H-21Z',COL[o.c])+P('M-11.500 -17H11.500L16 4H-16Z','#fff'),{c:'red'});
add('marker','マーカー','yard',o=>E(0,3,27,14,COL[o.c])+E(0,-3,10,5,'#fff'),{c:'yellow'});
add('hurdle','ハードル','yard',()=>L('M-46 34H-24M46 34H24M-38 34V-20M38 34V-20',K,8)+L('M-38 34V-20M38 34V-20',STEEL,4)+R(-54,-36,108,22,4,'#fff')+`<path d="M-40 -34h20v18h-20zM-10 -34h20v18h-20zM20 -34h20v18h-20z" fill="${COL.red}"/>`);
add('minihurdle','ミニハードル','yard',o=>L('M-34 18V-14H34V18M-44 18H-24M44 18H24',K,11)+L('M-34 18V-14H34V18M-44 18H-24M44 18H24',COL[o.c],6),{c:'yellow'});
add('beam','平均台','yard',o=>{const a=o.w/2;return P(`M${-a+26} 4L${-a+14} 34H${-a+44}L${-a+36} 4ZM${a-26} 4L${a-14} 34H${a-44}L${a-36} 4Z`,WOOD2)+R(-a,-14,o.w,20,5,WOOD)+L(`M${-a+8} -8H${a-8}`,'#fbe3bf',4);},{w:260});
add('score','得点板','yard',o=>{const p=String(o.t).split(/[-ー−:：]/);return L('M-50 40L-60 78M50 40L60 78M-66 78H-40M66 78H40',K,7)+R(-82,-56,164,98,8,'#2c6e57')+R(-70,-42,62,70,5,'#fff')+R(8,-42,62,70,5,'#fff')+T(-39,-7,(p[0]||'0').slice(0,2),46,COL.red)+T(39,-7,(p[1]||'0').slice(0,2),46,COL.blue);},{t:'0-0',ask:'点数（例：3-2）'});
add('goal','サッカーゴール','yard',()=>goalFront(230,110));
add('minigoal','ミニゴール','yard',()=>goalFront(120,72));
add('goaltop','ゴール（上から）','yard',()=>mesh(-24,-85,48,170,12,'#eef3f7',2)+L('M24 -85H-24V85H24',K,9)+L('M24 -85H-24V85H24','#fff',5)+L('M24 -88V88',K,13)+L('M24 -88V88','#fff',8));
add('bar','鉄棒','yard',()=>L('M-75 62V-50M75 62V-50',K,14)+L('M-75 62V-50M75 62V-50','#3f8fd0',8)+L('M-75 -44H75',K,10)+L('M-75 -44H75',STEEL,5));
add('bar3','鉄棒（3れん）','yard',()=>L('M-210 85V-6M-70 85V-46M70 85V-86M210 85V-86',K,14)+L('M-210 85V-6M-70 85V-46M70 85V-86M210 85V-86','#3f8fd0',8)+L('M-210 0H-70M-70 -40H70M70 -80H210',K,10)+L('M-210 0H-70M-70 -40H70M70 -80H210',STEEL,5));
add('hoop','フラフープ','yard',o=>`<ellipse rx="42" ry="42" fill="#fff" fill-opacity=".01"/>`+L('M-42 0A42 42 0 1 0 42 0A42 42 0 1 0 -42 0',K,12)+L('M-42 0A42 42 0 1 0 42 0A42 42 0 1 0 -42 0',COL[o.c],7),{c:'pink',flat:1});
add('sand','砂場','yard',o=>R(-o.w/2,-o.h/2,o.w,o.h,12,'#f1dca6','style="stroke:#a88a4c;stroke-width:8"')+[[-.3,-.2],[.1,-.3],[.3,.1],[-.1,.2],[-.35,.3],[.2,.32]].map(([x,y])=>L(`M${x*o.w-14} ${y*o.h}q14 -9 28 0`,'#cfb273',4)).join(''),{w:360,h:180,flat:1});
add('highjump','走り高とび','yard',()=>L('M-90 70V-60M90 70V-60M-106 70H-74M106 70H74',K,11)+L('M-90 70V-60M90 70V-60','#fff',6)+L('M-90 -20H90',K,9)+L('M-90 -20H90',COL.yellow,5)+L('M-90 -20H90',COL.red,5,'stroke-dasharray="20 24"'));
add('base','ベース','yard',()=>R(-26,-20,52,40,5,'#fff'));
add('bat','バット','yard',()=>P('M-60 -4L10 -9Q58 -14 60 0Q58 14 10 9L-60 4Z',COL.yellow)+R(-68,-7,30,14,5,K));
add('rope','なわ','yard',o=>L('M-36 -20Q-60 50 0 40Q60 50 36 -20',K,8)+L('M-36 -20Q-60 50 0 40Q60 50 36 -20',COL[o.c],4)+R(-42,-46,12,30,5,'#fff')+R(30,-46,12,30,5,'#fff'),{c:'pink'});
add('longrope','長なわ','yard',o=>{const a=o.w/2;return L(`M${-a} -10Q0 90 ${a} -10`,K,10)+L(`M${-a} -10Q0 90 ${a} -10`,COL[o.c],5);},{c:'yellow',w:260});
add('watch','ストップウォッチ','yard',()=>R(-7,-44,14,14,3,STEEL)+C(0,2,34,'#5b6b7a')+C(0,2,25,'#fff')+L('M0 2V-15M0 2L10 9',COL.red,4));
add('whistle','ふえ','yard',()=>P('M-34 -16H28V-2H14A22 22 0 1 1 -28 -2L-34 -4Z',COL.orange)+C(-7,7,8,'#fff'));
add('board','ホワイトボード','yard',o=>L('M-60 40L-70 76M60 40L70 76',K,7)+R(-94,-62,188,106,7,'#fff')+R(-94,38,188,11,3,STEEL)+T(0,-10,o.t,Math.min(40,1500/Math.max(20,textW(o.t,10)))),{t:'めあて',ask:'ボードに書く文字'});

add('tee','バッティングティー','yard',()=>L('M0 -30V48',K,13)+L('M0 -30V48','#5b6b7a',7)+P('M-34 48H34V60H-34Z','#fff')+C(0,-46,16,COL.yellow));
add('ladder','ラダー','yard',o=>{const a=o.w/2,n=Math.max(2,Math.round(o.w/45));let d=`M${-a} -26H${a}M${-a} 26H${a}`;for(let i=0;i<=n;i++)d+=`M${-a+i*o.w/n} -26V26`;return L(d,K,9)+L(d,COL[o.c],5);},{c:'yellow',w:320,flat:1});
add('tablet','タブレット','yard',()=>R(-28,-38,56,76,8,K)+R(-22,-31,44,58,3,'#8fd0f2')+C(0,-4,12,'#fff')+C(0,-4,5,COL.red));
add('camera','ここからさつえい','yard',()=>R(-44,-26,88,58,10,'#4a5a69')+R(-16,-38,32,14,4,'#4a5a69')+C(0,3,20,'#fff')+C(0,3,11,'#58a8dc')+C(31,-14,5,COL.yellow));
add('basketbox','かご','yard',o=>P('M-50 -22H50L40 30H-40Z',COL[o.c])+L('M-44 -4H44M-41 13H41M-24 -20L-20 28M0 -20V28M24 -20L20 28',K,2.5)+R(-56,-30,112,12,5,COL[o.c]),{c:'orange'});
// 体育館
add('handl','手をつく所（左手）','gym',o=>hand(o,1),{c:'red',flat:1});
add('handr','手をつく所（右手）','gym',o=>hand(o,-1),{c:'blue',flat:1});
add('feet','足をおく所','gym',o=>R(-44,-44,88,88,10,'#fff')+[-19,19].map(x=>E(x,-10,12,19,COL[o.c])+E(x,24,9,10,COL[o.c])).join(''),{c:'green',flat:1});
add('mat','マット','gym',o=>mat(o,o.c),{c:'blue',w:270,h:100,flat:1});
add('matlong','ロングマット','gym',o=>mat(o,o.c),{c:'green',w:520,h:90,flat:1});
add('matthick','セーフティマット','gym',o=>{const a=o.w/2,b=o.h/2;return R(-a,-b+34,o.w,o.h,10,'#1d5a86')+R(-a,-b,o.w,o.h,10,'#4aa3d8')+L(`M${-a+14} ${-b+14}H${a-14}`,'#a8daf5',5)+L(`M${-a} ${b+18}H${a}`,'#fff',3);},{w:240,h:130,flat:1});
for (const n of [3,4,5,6,8]) add('box'+n,`跳び箱 ${n}段（たて）`,'gym',()=>box(n,1));
for (const n of [3,4,5,6]) add('boxs'+n,`跳び箱 ${n}段（よこ）`,'gym',()=>box(n,0));
add('spring','ふみ切り板','gym',()=>P('M-48 18L46 -6V6L-48 24Z',WOOD2)+P('M-48 16L-34 -8L58 -28L46 -6Z',WOOD)+L('M20 -18L6 2','#fff',5)+L('M46 6V20M-40 24H48',K,5));
add('hoopgoal','バスケットゴール','gym',()=>L('M0 -20V112M-34 112H34',K,14)+L('M0 -20V112',STEEL,8)+R(-66,-104,132,88,6,'#fff')+L('M-22 -36V-72H22V-36Z',COL.red,5)+L('M-20 -20L-13 14H13L20 -20M-10 -20L-4 14M10 -20L4 14M-17 -4H17',K,5)+L('M-20 -20L-13 14H13L20 -20M-10 -20L-4 14M10 -20L4 14M-17 -4H17','#fff',2.5)+L('M-25 -22H25',K,10)+L('M-25 -22H25',COL.orange,6));
add('net','バレーネット','gym',o=>{const a=o.w/2;return `<rect x="${-a}" y="-60" width="${o.w}" height="52" fill="#26384a" fill-opacity=".25"/>`+mesh(-a,-60,o.w,52,o.w/Math.round(o.w/13),K,1.6)+L(`M${-a} -60H${a}`,K,11)+L(`M${-a} -60H${a}`,'#fff',7)+L(`M${-a} 70V-66M${a} 70V-66M${-a-16} 70H${-a+16}M${a-16} 70H${a+16}`,K,12)+L(`M${-a} 70V-66M${a} 70V-66`,COL.yellow,6);},{w:380});
add('badnet','バドミントンネット','gym',o=>{const a=o.w/2;return mesh(-a,-38,o.w,34,o.w/Math.round(o.w/9),'#7b5b3a',1.4)+L(`M${-a} -38H${a}`,K,8)+L(`M${-a} -38H${a}`,'#fff',5)+L(`M${-a} 46V-42M${a} 46V-42M${-a-14} 46H${-a+14}M${a-14} 46H${a+14}`,K,8);},{w:280});
add('rokuboku','肋木（ろくぼく）','gym',()=>{let s='';for(let y=-78;y<=80;y+=20)s+=L(`M-105 ${y}H105`,K,9)+L(`M-105 ${y}H105`,WOOD,5);return s+[-110,-37,37,110].map(x=>R(x-7,-96,14,192,4,WOOD2)).join('');});
add('climb','のぼりつな','gym',()=>L('M-70 -90H70',K,14)+L('M-70 -90H70',STEEL,8)+[-45,0,45].map(x=>L(`M${x} -86V80`,K,11)+L(`M${x} -86V80`,'#d9b77c',7)+L(`M${x} -86V80`,'#a97f3f',7,'stroke-dasharray="1 13"')+C(x,82,9,'#a97f3f')).join(''));
add('bench','ベンチ','gym',()=>P('M-84 2V30M84 2V30M-60 2V30M60 2V30')+R(-100,-12,200,18,5,'#58b5a0'));
add('basketcart','ボールかご','gym',()=>C(-28,-32,20,'#ee7f2d')+C(4,-38,20,COL.red)+C(32,-30,20,'#fff')+P('M-56 -26H56L48 36H-48Z','#dbe5ec')+L('M-34 -24L-30 34M-12 -24L-10 34M12 -24L10 34M34 -24L30 34M-52 4H52',K,2.5)+C(-36,46,8,K)+C(36,46,8,K));
add('stage','ステージ','gym',o=>R(-o.w/2,-60,o.w,84,4,'#d9a25f')+R(-o.w/2,24,o.w,36,4,'#9b6532')+T(0,-18,'ステージ',34),{w:560,flat:1});
add('wall','かべ','gym',()=>P('M-14 -110L14 -126V84L-14 100Z','#e9ecdf')+L('M-14 -40L14 -56M-14 30L14 14','#b9bfa8',3));
add('tabletennis','卓球台','gym',()=>P('M-84 34V62M84 34V62')+R(-100,-46,200,82,4,'#1f6f9e')+L('M-100 -5H100','#fff',2.5)+L('M0 -54V44',K,8)+L('M0 -54V44','#fff',4));
add('slope','坂道マット','gym',o=>P('M-140 -20L140 52V62H-140Z','#8a95a0')+P('M-140 -92L140 -20V52L-140 -20Z',COL[o.c])+L('M-128 -78L128 -12V38L-128 -28Z','#fff',2.5,'stroke-opacity=".55"'),{c:'blue'});

// 人
const PN = { stand:'立つ', run:'走る', hand:'手をあげる', cheer:'バンザイ', sit:'体育ずわり', dribble:'ドリブル', kick:'キック', shoot:'シュート', jump:'とびこえる', roll:'前転・後転', dive:'転がり始め', straddle:'開きゃく', handstand:'倒立', vault:'開きゃくとび', hang:'ぶら下がり', support:'つばめ' };
for (const k in PN) add('p_'+k, PN[k], 'people', o=>person(k,o.c), { c:'red' });
add('p_adult','先生','people',o=>person('adult',o.c),{c:'green'});
add('bib','ビブス','people',o=>P('M-26 -34Q-14 -28 -13 -36H-7Q0 -18 7 -36H13Q14 -28 26 -34L30 -20Q20 -14 26 2V38H-26V2Q-20 -14 -30 -20Z',COL[o.c])+(o.t?T(0,14,o.t,32,inkOn(o.c)):''),{c:'red',t:'',ask:'ビブスの番号（なくてもよい）',opt:1,max:2});
add('pin','まるい人マーク','people',o=>C(0,0,30,COL[o.c],'style="stroke:#fff;stroke-width:5"')+(o.t?T(0,0,o.t,textW(o.t,30)>46?20:32,inkOn(o.c)):''),{c:'blue',t:'A',ask:'文字（1〜3字）',opt:1,max:3});

// 矢印・しるし
add('arrow','矢印','mark',o=>arr(o),{c:'red',w:220,hit:1});
add('arrowdash','てんてん矢印','mark',o=>arr(o,1),{c:'blue',w:220,hit:1});
add('arrow2','行ったり来たり','mark',o=>arr(o,0,1),{c:'green',w:240,hit:1});
add('arrowcurve','カーブ矢印','mark',o=>curve(o,'M-90 40Q-60 -60 62 -34',88,-28,14),{c:'red'});
add('uturn','もどる矢印','mark',o=>curve(o,'M-90 -40H40A40 40 0 0 1 40 40H-62',-90,40,180),{c:'orange'});
add('zigzag','ジグザグ矢印','mark',o=>curve(o,'M-150 30L-90 -30L-30 30L30 -30L90 30L128 -8',146,-27,-45),{c:'purple'});
add('line','白線','mark',o=>L(`M${-o.w/2} 0H${o.w/2}`,COL[o.c],10),{c:'white',w:300,flat:1,hit:1});
add('fan','扇形のライン','mark',o=>{let s='';for(let i=1;i<=4;i++)s+=L(`M0 ${-90*i}A${90*i} ${90*i} 0 0 1 ${90*i} 0`,COL[o.c],i===4?8:4);return `<g transform="translate(-180 180)">${s}${L('M0 -360V0H360',COL[o.c],8)}</g>`;},{c:'white',flat:1});
add('zone','エリア（四角）','mark',o=>`<rect x="${-o.w/2}" y="${-o.h/2}" width="${o.w}" height="${o.h}" rx="16" fill="${COL[o.c]}" fill-opacity=".28" stroke="${COL[o.c]}" stroke-width="7" stroke-dasharray="22 14"/>`,{c:'yellow',w:300,h:200,flat:1});
add('zoneo','エリア（まる）','mark',o=>`<ellipse rx="${o.w/2}" ry="${o.h/2}" fill="${COL[o.c]}" fill-opacity=".28" stroke="${COL[o.c]}" stroke-width="7" stroke-dasharray="22 14"/>`,{c:'blue',w:240,h:240,flat:1});
for (let n=1;n<=8;n++) add('num'+n,`${n}ばん`,'mark',o=>C(0,0,36,COL[o.c],'style="stroke:#fff;stroke-width:6"')+T(0,0,n,48,inkOn(o.c)),{c:['red','blue','yellow','green','orange','purple','pink','black'][n-1]});
add('star','星','mark',o=>P(star(38,17),COL[o.c]),{c:'yellow'});
add('caution','注意マーク','mark',()=>P('M0 -38L42 34H-42Z',COL.yellow,'style="stroke-width:6"')+L('M0 -14V10',K,8)+`<circle cy="23" r="5" fill="${K}"/>`);
add('ng','だめマーク','mark',()=>C(0,0,33,'#fff','style="stroke:#e5383b;stroke-width:10"')+L('M-22 -22L22 22',COL.red,10));
add('ok','OKマーク','mark',()=>L('M-30 0A30 30 0 1 0 30 0A30 30 0 1 0 -30 0','#fff',20)+L('M-30 0A30 30 0 1 0 30 0A30 30 0 1 0 -30 0',COL.red,12));
add('foot','足あと','mark',o=>[[-16,8],[16,-8]].map(([x,y])=>E(x,y-9,10,15,COL[o.c])+E(x,y+16,8,8,COL[o.c])).join(''),{c:'white',flat:1});

// 文字
const ASK = '表示する文字';
add('label','文字ラベル','text',o=>label(o),{c:'white',t:'文字',ask:ASK,long:1});
add('bubble','ふき出し','text',o=>bubble(o),{c:'white',t:'がんばろう！',ask:ASK,long:1});
const PHRASES = [['ここに並ぶ','blue'],['順番待ち','yellow'],['スタート','green'],['ゴール','red'],['見る場所','purple'],['用具置き場','white'],['もどる道','orange'],['先生','white'],['ふえで集合','yellow'],['入らない','red']];

// 運動会
[['red'],['blue'],['yellow'],['green'],['purple']].forEach(([c],i)=>add('flag'+(i+1),`${i+1}位の旗`,'fes',()=>L('M-30 64V-62',K,9)+L('M-30 64V-62',WOOD,5)+P('M-26 -60H46L34 -30L46 0H-26Z',COL[c])+T(4,-30,i+1,42,inkOn(c))));
add('tent','テント','fes',o=>L('M-116 -14V84M116 -14V84M-58 -14V70M58 -14V70',K,9)+L('M-116 -14V84M116 -14V84M-58 -14V70M58 -14V70',STEEL,5)+P('M-84 -84H84L132 -20H-132Z','#fff')+P('M-132 -20H132V8H-132Z',COL[o.c])+(o.t?T(0,-50,o.t,34):''),{c:'blue',t:'本部',ask:'テントの名前',opt:1,max:7});
add('gatein','入場門','fes',o=>gate(o,o.c),{c:'red',t:'入場門',ask:'門の文字',max:6});
add('gateout','退場門','fes',o=>gate(o,o.c),{c:'green',t:'退場門',ask:'門の文字',max:6});
add('track4','トラック（4コース）','fes',o=>track(o,4),{w:1100,h:640,flat:1,hollow:1});
add('track5','トラック（5コース）','fes',o=>track(o,5),{w:1100,h:640,flat:1,hollow:1});
add('lanes','直線コース（5コース）','fes',o=>{let s=`<rect x="${-o.w/2}" y="${-o.h/2}" width="${o.w}" height="${o.h}" fill="#c9744c"/>`;for(let i=0;i<=5;i++)s+=L(`M${-o.w/2} ${-o.h/2+i*o.h/5}H${o.w/2}`,'#fff',5);for(let i=0;i<5;i++)s+=T(-o.w/2+34,-o.h/2+(i+.5)*o.h/5,i+1,Math.min(44,o.h/7),'#fff');return s+L(`M${-o.w/2+66} ${-o.h/2}V${o.h/2}M${o.w/2-40} ${-o.h/2}V${o.h/2}`,'#fff',9);},{w:1200,h:400,flat:1});
add('tamaire','玉入れのかご','fes',o=>L('M0 -60V110M-30 110H30',K,11)+L('M0 -60V110',WOOD,6)+P('M-36 -112H36L24 -52H-24Z',COL[o.c])+E(0,-112,36,9,'#fff'),{c:'red'});
add('tama','玉','fes',o=>[[-20,8],[4,14],[26,6],[-6,-8],[14,-10]].map(([x,y])=>C(x,y,13,COL[o.c])).join(''),{c:'red'});
add('oodama','大玉','fes',o=>C(0,0,62,COL[o.c])+L('M-40 -14Q-32 -42 -6 -46','#fff',8),{c:'red'});
add('tsuna','つな引きのつな','fes',o=>{const a=o.w/2;return L(`M${-a} 0H${a}`,K,17)+L(`M${-a} 0H${a}`,'#e4c58c',12)+L(`M${-a} 0H${a}`,'#a97f3f',12,'stroke-dasharray="1 20"')+R(-9,-14,18,28,3,COL.red);},{w:620,hit:1});
add('baton','バトン','fes',o=>R(-34,-8,68,16,6,COL[o.c])+L('M-22 -3H16','#fff',3),{c:'red'});
add('tape','ゴールテープ','fes',()=>L('M-80 60V-40M80 60V-40',K,11)+L('M-80 60V-40M80 60V-40',COL.red,6)+R(-80,-26,160,16,2,'#fff'));
add('mikoshi','朝礼台','fes',()=>P('M-66 -6V34M66 -6V34M66 34H100V14H66')+R(-80,-26,160,22,4,STEEL));
add('banner','万国旗','fes',o=>{const a=o.w/2,n=Math.max(4,Math.round(o.w/56));let s=L(`M${-a} -20Q0 26 ${a} -20`,K,4);const cs=['red','blue','yellow','green','orange','purple'];for(let i=0;i<n;i++){const t=(i+.5)/n,x=-a+o.w*t,y=-20+2*t*(1-t)*46;s+=P(`M${x-17} ${y}H${x+17}V${y+26}H${x-17}Z`,COL[cs[i%6]])+(i%2?`<circle cx="${x}" cy="${y+13}" r="7" fill="#fff"/>`:`<path d="M${x-15} ${y+13}H${x+15}" stroke="#fff" stroke-width="7"/>`);}return s;},{w:560});
add('mic','放送マイク','fes',()=>L('M0 -6V56M-26 56H26',K,8)+C(0,-26,20,'#5b6b7a')+L('M-16 -34H16M-19 -24H19M-14 -14H14','#dbe5ec',2.5));

// 器械運動セット（いくつかの素材のあつまり。「ばらす」で分けられる）
const q4 = (x, y, c) => [0,1,2].map(i => ['p_sit', x - i * 62, y, { c, s:.85 }]);
const SETS = {
  s_tate:['マット たてセット',[['mat',-135,0,{w:270}],['mat',135,0,{w:270}],['p_dive',-215,-34,{c:'red'}],...q4(-330,20,'red'),['arrow',0,96,{w:300,s:.8}]]],
  s_yoko:['マット よこセット',[-160,0,160].flatMap((y,i)=>[['mat',0,y,{w:270}],['p_stand',-190,y-20,{c:['red','blue','yellow'][i]}],['arrow',215,y,{w:130,s:.8}]])],
  s_zenten:['前転の場',[['mat',0,30,{w:460}],['p_dive',-160,-4,{c:'red'}],['p_roll',-10,4,{c:'red'}],['p_stand',165,-24,{c:'red'}],['label',0,-120,{t:'前転',c:'yellow',s:.8}]]],
  s_kouten:['後転の場',[['mat',0,30,{w:460}],['p_sit',-160,-6,{c:'blue',f:-1}],['p_roll',-10,4,{c:'blue',f:-1}],['p_stand',165,-24,{c:'blue'}],['label',0,-120,{t:'後転',c:'yellow',s:.8}]]],
  s_kaikyaku:['開きゃく前転の場',[['mat',0,30,{w:460}],['p_dive',-160,-4,{c:'green'}],['p_roll',-20,4,{c:'green'}],['p_straddle',155,0,{c:'green'}],['label',0,-120,{t:'開きゃく前転',c:'yellow',s:.8}]]],
  s_touritsu:['かべ倒立の場',[['wall',122,-20,{}],['mat',-20,58,{w:270}],['p_handstand',88,-6,{c:'orange'}],['p_stand',-90,0,{c:'white'}],['label',-40,-120,{t:'かべ倒立',c:'yellow',s:.8}]]],
  s_saka:['坂道の場',[['slope',-60,0,{}],['mat',205,60,{w:250}],['p_dive',-150,-78,{c:'purple'}],['p_roll',30,-14,{c:'purple'}],['label',150,-90,{t:'坂道',c:'yellow',s:.8}]]],
  s_boxtate:['跳び箱 たての場',[['mat',230,58,{w:270}],['box5',0,0,{}],['spring',-125,44,{}],['p_vault',10,-96,{c:'red'}],['p_run',-250,10,{c:'blue'}],['arrow',-255,96,{w:200,s:.8}]]],
  s_boxyoko:['跳び箱 よこの場',[['mat',190,48,{w:270}],['boxs4',0,0,{}],['spring',-95,32,{}],['p_vault',0,-86,{c:'yellow'}],['p_run',-220,0,{c:'blue'}],['arrow',-225,86,{w:200,s:.8}]]],
  s_daijou:['台上前転の場',[['mat',230,38,{w:270}],['box3',0,0,{}],['spring',-125,24,{}],['p_roll',0,-72,{c:'green'}],['p_run',-250,-10,{c:'blue'}],['label',20,-160,{t:'台上前転',c:'yellow',s:.8}]]],
  s_line:['すわって待つ列',q4(124,0,'red').concat(q4(-62,0,'red'))],
};
for (const k in SETS) add(k, SETS[k][0], k === 's_line' ? 'people' : 'set', () => SETS[k][1].map(p => itemSVG(mk(...p))).join(''), { parts:SETS[k][1] });

/* ---- 写真（先生が自分で入れる画像） ---- */
const IMG = {};                            // 写真の番号 → 画像データ
D.photo = { n:'写真', cat:'', flat:1, d:o => IMG[o.src] ? `<image x="${-o.w/2}" y="${-o.h/2}" width="${o.w}" height="${o.h}" href="${IMG[o.src]}" preserveAspectRatio="none"/>` : R(-o.w/2,-o.h/2,o.w,o.h,8,'#dfe6ea')+T(0,0,'写真がありません',30), w:600, h:400 };

/* ---- 画像素材（sozai/sozai.js の設定で、差し替え・追加する） ---- */
const picTag = (file, x, y, w, h, fill) => `<image x="${x}" y="${y}" width="${w}" height="${h}" href="sozai/${encodeURIComponent(file)}"${fill ? ' preserveAspectRatio="none"' : ''}/>`;
const noPic = (n, w = 120, h = 120) => R(-w / 2, -h / 2, w, h, 10, '#dfe6ea') + T(0, 0, n, Math.min(24, w / 6));
function lostItem(k) { D[k] = { n:'画像なし', cat:'', d:() => noPic('画像なし') }; }   // 設定から消えた素材も、保存したボードには残す
function useSozai(list, box, done) {       // box(k)：今の絵の大きさ、done()：画像の用意ができたら描き直す
  const test = (file, ok, ng) => { const im = new Image(); im.onload = () => { ok(im.naturalWidth || 1, im.naturalHeight || 1); done(); }; im.onerror = () => { console.warn('素材の画像がありません:', file); if (ng) { ng(); done(); } }; im.src = 'sozai/' + encodeURIComponent(file); };
  for (const z of list) {
    if (z.replace && Object.hasOwn(D, z.replace)) {
      const k = z.replace, d = D[k], old = d.d, b = box(k), pic = {};
      const put = (o, f) => o.w && o.h ? picTag(f, -o.w / 2, -o.h / 2, o.w, o.h, 1) : o.w ? picTag(f, -o.w / 2, b.y, o.w, b.height, 1) : picTag(f, b.x, b.y, b.width, b.height);
      d.d = o => { const f = pic[o.c] || pic.all; return f ? put(o, f) : old(o); };
      if (z.name) d.n = z.name;
      if (z.colors) for (const c in z.colors) test(z.colors[c], () => { pic[c] = z.colors[c]; });
      else if (z.file) test(z.file, () => { pic.all = z.file; d.pic = 1; });
    } else if (/^[A-Za-z0-9_-]+$/.test(z.id || '') && z.file) {
      const w = z.width || 120, d = { n:z.name || z.id, cat:CATS.some(c => c[0] === z.cat) ? z.cat : 'yard', flat:z.flat ? 1 : undefined, z:[w, w] };
      d.d = () => noPic(d.n, ...d.z); D['x_' + z.id] = d;
      test(z.file, (a, b) => { d.z = [w, w * b / a]; d.d = () => picTag(z.file, -w / 2, -d.z[1] / 2, w, d.z[1]); });
    }
  }
}

/* ---- つくる・描く ---- */
function mk(k, x, y, o = {}) {
  const d = D[k], r = { k, x, y, r:0, s:1, f:1 };
  for (const p of ['c','w','h','t']) if (d[p] !== undefined) r[p] = d[p];
  return Object.assign(r, o);
}
const tf = o => `translate(${+o.x.toFixed(1)} ${+o.y.toFixed(1)}) rotate(${+o.r.toFixed(1)}) scale(${+(o.s * o.f).toFixed(3)} ${+o.s.toFixed(3)})`;
function inner(o) { const keep = flipNow; flipNow *= o.f; const s = D[o.k].d(o); flipNow = keep; return s; }
function itemSVG(o) { return `<g transform="${tf(o)}">${inner(o)}</g>`; }

/* ---- 背景 ---- */
const wl = (d, w = 7, c = '#fff') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const full = c => `<rect width="${W}" height="${H}" fill="${c}"/>`;
const ground = (a, b) => { let s = full(a), z = 7; const rnd = () => (z = z * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) s += `<ellipse cx="${(rnd()*W).toFixed()}" cy="${(rnd()*H).toFixed()}" rx="${(6+rnd()*26).toFixed()}" ry="${(3+rnd()*7).toFixed()}" fill="${b}" opacity=".5"/>`; return s; };
const wood = () => { let s = full('#efc88f'), d = '', e = ''; for (let y = 0; y <= H; y += 50) d += `M0 ${y}H${W}`; for (let y = 0, i = 0; y < H; y += 50, i++) for (let x = (i * 137) % 260; x < W; x += 260) e += `M${x} ${y}V${y + 50}`; return s + wl(d + e, 2, '#dcae6d'); };
const trees = () => { let s = `<rect width="${W}" height="66" fill="#8cc672"/>`; for (let x = 30; x < W; x += 92) s += `<circle cx="${x}" cy="22" r="42" fill="#4f9d55"/><circle cx="${x + 44}" cy="14" r="36" fill="#66b065"/>`; return s + `<rect y="62" width="${W}" height="7" fill="#fff" opacity=".85"/>`; };
const grass = () => { let s = full('#5fb35c'); for (let x = 0; x < W; x += 200) s += `<rect x="${x}" width="100" height="${H}" fill="#6abd66"/>`; return s; };
const BG = {
  yard:['校庭',()=>ground('#ecd9ae','#d9c08a')+trees()],
  grass:['しばふ',()=>grass()+trees()],
  gym:['体育館',()=>wood()+wl(`M60 130H1540V940H60ZM800 130V940`,6,'#fff')+`<circle cx="800" cy="535" r="110" fill="none" stroke="#fff" stroke-width="6"/>`+wl('M260 220H1340V850H260Z',5,'#2f7fc4')+`<rect x="300" width="1000" height="60" fill="#9b6532"/><rect x="300" y="52" width="1000" height="14" fill="#7a4c22"/><text x="800" y="42" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="34" fill="#fff">ステージ</text>`],
  soccer:['サッカーコート',()=>grass()+wl('M86 38H1514V962H86ZM800 38V962M86 226H310V774H86M1514 226H1290V774H1514M86 375H161V625H86M1514 375H1439V625H1514M310 400A124 124 0 0 1 310 600M1290 400A124 124 0 0 0 1290 600')+'<circle cx="800" cy="500" r="124" fill="none" stroke="#fff" stroke-width="7"/><circle cx="800" cy="500" r="10" fill="#fff"/><circle cx="236" cy="500" r="8" fill="#fff"/><circle cx="1364" cy="500" r="8" fill="#fff"/>'+wl('M86 450H52V550H86M1514 450H1548V550H1514',8,'#eef')],
  basket:['バスケットコート',()=>wood()+'<rect x="72" y="373" width="302" height="254" fill="#e98a4a" opacity=".55"/><rect x="1226" y="373" width="302" height="254" fill="#e98a4a" opacity=".55"/>'+wl('M72 110H1528V890H72ZM800 110V890M72 373H374V627H72M1528 373H1226V627H1528M374 406A94 94 0 0 1 374 594M1226 406A94 94 0 0 0 1226 594M72 157H227A351 351 0 0 1 227 843H72M1528 157H1373A351 351 0 0 0 1373 843H1528')+'<circle cx="800" cy="500" r="94" fill="none" stroke="#fff" stroke-width="7"/>'+wl('M134 453V547M1466 453V547',9,K)+'<circle cx="158" cy="500" r="18" fill="none" stroke="#e5383b" stroke-width="7"/><circle cx="1442" cy="500" r="18" fill="none" stroke="#e5383b" stroke-width="7"/>'],
  volley:['バレーコート',()=>wood()+'<rect x="98" y="149" width="1404" height="702" fill="#f0a35e"/>'+wl('M98 149H1502V851H98ZM566 149V851M1034 149V851')+wl('M800 110V890',16,K)+wl('M800 110V890',9,'#fff')+wl('M800 110V890',9,'#9fb0bd').replace('/>',' stroke-dasharray="8 8"/>')+`<circle cx="800" cy="106" r="14" fill="${COL.yellow}" stroke="${K}" stroke-width="4"/><circle cx="800" cy="894" r="14" fill="${COL.yellow}" stroke="${K}" stroke-width="4"/>`],
  dodge:['ドッジボールコート',()=>ground('#ecd9ae','#d9c08a')+'<rect x="300" y="200" width="500" height="600" fill="#e5383b" opacity=".16"/><rect x="800" y="200" width="500" height="600" fill="#1f74d6" opacity=".16"/>'+wl('M90 60H1510V940H90Z',7)+wl('M300 200H1300V800H300ZM800 200V800',10)+'<circle cx="800" cy="500" r="60" fill="none" stroke="#fff" stroke-width="8"/>'],
  grid:['白紙（ます目）',()=>{let d='';for(let x=50;x<W;x+=50)d+=`M${x} 0V${H}`;for(let y=50;y<H;y+=50)d+=`M0 ${y}H${W}`;let e='';for(let x=200;x<W;x+=200)e+=`M${x} 0V${H}`;for(let y=200;y<H;y+=200)e+=`M0 ${y}H${W}`;return full('#fff')+wl(d,1.5,'#d6e2ea')+wl(e,2.5,'#b4c8d5');}],
  plain:['白紙',()=>full('#fff')],
};
const boardSVG = b => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${BG[b.bg][1]()}${b.items.map(itemSVG).join('')}</svg>`;
