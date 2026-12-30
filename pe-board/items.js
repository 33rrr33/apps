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
  swing:{ h:[-2,-40,6], n:[-2,-18], p:[-4,10], a:[[0,-15],[14,-6],[24,-16]], b:[[-3,-15],[10,-2],[22,-12]], l:[[-2,12],[12,30],[18,50]], m:[[-6,12],[-14,31],[-22,50]] },
  throw:{ h:[6,-40,4], n:[3,-18], p:[-3,10], a:[[4,-15],[20,-14],[34,-22]], b:[[2,-15],[-16,-24],[-22,-44]], l:[[-1,12],[14,28],[24,48]], m:[[-5,12],[-14,32],[-26,48]] },
  crouch:{ h:[30,-8,30], n:[17,0], p:[-14,-8], a:[[17,4],[24,22],[27,44]], b:[[15,4],[18,24],[20,44]], l:[[-14,-4],[2,14],[-8,40]], m:[[-14,-4],[-26,18],[-46,40]] },
  dance1:{ h:[0,-40,8], n:[0,-18], p:[0,10], a:[[-9,-18],[-28,-24],[-42,-40]], b:[[9,-18],[28,-12],[44,-22]], l:[[-6,12],[-8,32],[-10,50]], m:[[6,12],[26,20],[20,40]], front:1 },
  dance2:{ h:[0,-34,-8], n:[0,-12], p:[0,14], a:[[-9,-12],[-26,-26],[-14,-46]], b:[[9,-12],[28,-2],[40,14]], l:[[-6,16],[-22,30],[-24,50]], front:1 },
  hop:{ h:[0,-46,0], n:[0,-24], p:[0,4], a:[[-9,-24],[-22,-10],[-32,2]], l:[[-6,6],[-10,24],[-7,40]], front:1 },
  ride:{ h:[2,-58,0], n:[0,-36], p:[-2,-8], a:[[2,-33],[18,-30],[34,-38]], b:[[-2,-33],[-18,-28],[-32,-34]], l:[[0,-6],[14,8],[8,28]], m:[[-2,-6],[2,16],[-6,36]] },
  stilt:{ h:[0,-60,0], n:[0,-38], p:[0,-10], a:[[-9,-38],[-19,-24],[-15,-10]], l:[[-6,-8],[-12,10],[-15,26]], front:1 },
  glide:{ h:[30,0,90], n:[13,2], p:[-18,3], a:[[14,-2],[42,-8],[70,-4]], b:[[14,4],[42,6],[70,-1]], l:[[-18,2],[-42,2],[-66,3]], m:[[-18,5],[-42,8],[-65,9]], swim:1 },
  crawl:{ h:[28,-2,70], n:[13,2], p:[-18,4], a:[[12,-2],[20,-28],[46,-26]], b:[[14,4],[42,10],[66,8]], l:[[-18,3],[-42,-2],[-64,4]], m:[[-18,5],[-40,12],[-62,16]], swim:1 },
  breast:{ h:[28,-8,50], n:[13,2], p:[-18,4], a:[[14,0],[38,-10],[56,6]], b:[[14,4],[34,18],[52,14]], l:[[-18,3],[-38,-10],[-56,4]], m:[[-18,5],[-36,16],[-54,12]], swim:1 },
  back:{ h:[30,0,-90], n:[13,2], p:[-18,3], a:[[12,0],[0,16],[-18,20]], b:[[14,-2],[0,-12],[-14,-14]], l:[[-18,2],[-42,0],[-66,2]], m:[[-18,5],[-42,8],[-65,9]], swim:1, faceUp:1 },
  ball:{ h:[18,4,120], n:[12,-8], p:[-16,-6], a:[[12,-4],[8,18],[-4,22]], b:[[12,-4],[4,20],[-8,22]], l:[[-16,-4],[4,8],[-8,26]], m:[[-16,-4],[0,8],[-12,26]], curve:[0,-26], swim:1 },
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
  if (p.swim) {                          // 水の中：水着と水泳帽
    const hd = `<g transform="translate(${p.h[0]} ${p.h[1]}) rotate(${p.h[2]})">${C(0, 0, 16, SKIN)}<circle cx="8" cy="3" r="2.3" fill="${K}"/>${P('M-16 -2A16 16 0 0 1 16 -4Z', col)}</g>`;
    const lg = l => L(pts(l), K, 16) + L(pts(l), SKIN, 10.5), w = L('M-74 22q9 -9 18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0', '#fff', 4) ;
    return arm(b) + lg(m) + lg(p.l) + L(q, K, 30) + L(q, '#2b4a86', 24) + hd + arm(p.a) + w;
  }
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
const CATS = [['body','体つくり'],['app','器械運動'],['set','器械セット'],['fix','固定施設'],['field','陸上'],['swim','水泳'],['goal','ゴール型'],['net','ネット型'],['base','ベースボール型'],['game','ゲーム・鬼遊び'],['dance','表現'],['snow','雪・氷'],['fes','運動会'],['people','人'],['mark','矢印・しるし'],['text','文字']];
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

// ---- 学習指導要領（体育）の運動に合わせた道具 ----
add('stilts','竹馬','body',()=>[-20,20].map(x=>L(`M${x} -78V76`,K,11)+L(`M${x} -78V76`,'#8fb84d',7)+L(`M${x} -40h.1M${x} 0h.1M${x} 60h.1`,'#5f8330',8)+R(x-13,34,26,11,3,WOOD)).join(''));
add('can','足場の低い竹馬','body',o=>[-26,26].map(x=>L(`M${x-14} 10Q${x} -110 ${x+14} 10`,K,3)+R(x-19,8,38,30,4,COL[o.c])+E(x,8,19,7,'#fff')).join(''),{c:'red'});
add('unicycle','一輪車','body',o=>L('M0 28V-34',K,11)+L('M0 28V-34',COL[o.c],6)+P('M-24 -42Q0 -30 24 -44L22 -34Q0 -20 -22 -32Z',K)+C(0,32,34,'none','style="stroke-width:9"')+L('M0 32V0M0 32L28 48M0 32L-28 48M0 32L28 16M0 32L-28 16',STEEL,2.5)+C(0,32,6,STEEL)+L('M0 32L14 46H24',K,5),{c:'red'});
add('stick','体操棒','body',o=>L('M-74 0H74',K,14)+L('M-74 0H74',COL[o.c],9),{c:'red',hit:1});
add('bigball','大きなボール','body',o=>C(0,0,52,COL[o.c])+L('M-36 -12Q-28 -36 -6 -40','#fff',7),{c:'purple'});
add('carton','段ボール箱','body',()=>P('M-46 -16H46V44H-46Z','#cf9f62')+P('M-46 -16L-62 -36H30L46 -16Z','#e3ba80')+L('M0 -16V44',"#b07f42",9)+L('M0 -16L-14 -36',"#c99a5c",9));
add('paper','新聞紙','body',()=>R(-46,-32,92,64,2,'#f4f4ee')+T(-18,-20,'新聞',14)+L('M-38 -6H-4M-38 4H-4M-38 14H-4M-38 24H-4M6 -20H38M6 -10H38','#9aa5ad',3)+R(6,0,32,24,1,'#c5cdd2'));
add('towel','タオル','body',o=>P('M-56 -18Q-20 -30 8 -18T56 -20V18Q20 28 -8 18T-56 20Z',COL[o.c])+L('M-44 -18V16M44 -22V16','#fff',5),{c:'blue'});
add('gom','ゴムひも','body',o=>{const a=o.w/2;return L(`M${-a} 46V-40M${a} 46V-40M${-a-16} 46H${-a+16}M${a-16} 46H${a+16}`,K,10)+L(`M${-a} 46V-40M${a} 46V-40`,'#fff',5)+L(`M${-a} -14H${a}`,K,7)+L(`M${-a} -14H${a}`,COL[o.c],4);},{c:'pink',w:220});
add('step','台','app',()=>P('M-60 -20L-44 -44H76L60 -20Z','#f2cf98')+R(-60,-20,120,44,3,WOOD)+P('M60 -20L76 -44V2L60 24Z',WOOD2));
add('jungle','ジャングルジム','fix',()=>{let d='';for(const x of [-84,-42,0,42,84])d+=`M${x} 84V${Math.abs(x)>60?-14:-84}`;for(const y of [84,42,-14])d+=`M-84 ${y}H84`;for(const y of [-50,-84])d+=`M-42 ${y}H42`;return L(d,K,12)+L(d,COL.yellow,7)+L('M-84 -14H84M-42 -84H42',COL.red,7);});
add('untei','雲梯','fix',()=>{let d='M-130 70V-30Q0 -90 130 -30V70M-130 -48Q0 -110 130 -48',e='';for(let i=0;i<=8;i++){const t=i/8,x=-130+260*t,y=-30-120*t*(1-t);e+=`M${x} ${y}V${y-18}`;}return L(d+e,K,11)+L(e,STEEL,5)+L(d,COL.blue,6);});
add('poles','登り棒','fix',()=>L('M-100 88V-88H100V88',K,15)+L('M-100 88V-88H100V88',COL.green,9)+[-60,-20,20,60].map(x=>L(`M${x} -84V88`,K,10)+L(`M${x} -84V88`,STEEL,6)).join(''));
add('tire','タイヤ','fix',o=>P('M-40 34V0A40 40 0 0 1 40 0V34H18V2A18 18 0 0 0 -18 2V34Z',COL[o.c])+L('M-29 -14L-22 -8M0 -40V-30M29 -14L22 -8',K,4),{c:'black'});
add('slide','すべり台','fix',()=>L('M-70 80V-50M-34 80V-50M-70 60H-34M-70 34H-34M-70 8H-34M-70 -18H-34',K,10)+L('M-70 80V-50M-34 80V-50M-70 60H-34M-70 34H-34M-70 8H-34M-70 -18H-34',COL.blue,5)+P('M-74 -50H-20Q10 -40 30 20T92 66V80H76Q24 72 6 20T-28 -34H-74Z',COL.yellow));
add('pad','鉄棒の補助パッド','app',o=>L('M-80 0H80',K,12)+L('M-80 0H80',STEEL,7)+R(-34,-13,68,26,12,COL[o.c])+L('M-20 -5H20','#fff',3),{c:'blue'});
add('belt','補助ベルト','app',o=>L('M-44 -30H44M-30 -30Q-34 40 0 40T30 -30',K,14)+L('M-30 -30Q-34 40 0 40T30 -30',COL[o.c],9)+L('M-44 -30H44',STEEL,8),{c:'green'});
add('gomhurdle','ゴムハードル','field',o=>L('M-46 38H-22M46 38H22M-36 38V-24M36 38V-24',K,9)+L('M-36 38V-24M36 38V-24','#fff',5)+L('M-36 -18H36',K,8)+L('M-36 -18H36',COL[o.c],5),{c:'pink'});
add('boxhurdle','段ボールハードル','field',()=>P('M-50 -26H50V34H-50Z','#cf9f62')+P('M-50 -26L-40 -38H60L50 -26Z','#e3ba80')+P('M50 -26L60 -38V22L50 34Z','#b07f42'));
add('ringbaton','リングバトン','field',o=>L('M-22 0A22 22 0 1 0 22 0A22 22 0 1 0 -22 0',K,15)+L('M-22 0A22 22 0 1 0 22 0A22 22 0 1 0 -22 0',COL[o.c],9),{c:'blue'});
add('blocks','スタートブロック','field',()=>L('M-60 22H56',K,13)+L('M-60 22H56',STEEL,7)+P('M-46 16L-20 -22L-6 -14L-22 16Z',COL.red)+P('M6 16L32 -22L46 -14L30 16Z',COL.red));
add('zonetk','ふみ切りゾーン','field',o=>R(-o.w/2,-o.h/2,o.w,o.h,2,'#fff')+`<rect x="${-o.w/2+6}" y="${-o.h/2+6}" width="${o.w-12}" height="${o.h-12}" fill="${COL[o.c]}" opacity=".55"/>`,{c:'yellow',w:60,h:150,flat:1});
add('gomjump','ゴムの高とび','field',o=>L('M-90 70V-50M90 70V-50M-106 70H-74M106 70H74',K,11)+L('M-90 70V-50M90 70V-50','#fff',6)+L('M-90 -10Q0 0 90 -10',K,7)+L('M-90 -10Q0 0 90 -10',COL[o.c],4)+[-45,0,45].map(x=>P(`M${x-6} -5h12l-3 22h-6z`,COL[o.c])).join(''),{c:'pink'});
add('measure','メジャー','field',()=>C(-20,0,32,COL.orange)+C(-20,0,12,'#fff')+R(-6,18,86,14,2,'#fff')+L('M10 20V26M24 20V29M38 20V26M52 20V29M66 20V26',K,2.5));
add('gun','スタートの旗','field',o=>L('M-24 52L4 -50',K,9)+L('M-24 52L4 -50',WOOD,5)+P('M4 -50L62 -36L48 6L-8 -6Z',COL[o.c]),{c:'red'});
// 水泳
add('kick','ビート板','swim',o=>P('M-28 44V-14Q-28 -46 0 -46T28 -14V44Z',COL[o.c])+L('M-16 32V-12Q-16 -32 0 -34','#fff',4,'opacity=".7"'),{c:'blue'});
add('pull','プルブイ','swim',o=>R(-40,-28,34,56,16,COL[o.c])+R(6,-28,34,56,16,COL[o.c])+R(-14,-8,28,16,3,K),{c:'yellow'});
add('helper','こしのヘルパー','swim',o=>L('M-58 0Q0 34 58 0',K,9)+L('M-58 0Q0 34 58 0','#fff',5)+[-26,0,26].map(x=>R(x-12,-4+(26-Math.abs(x))*.25,24,28,8,COL[o.c])).join(''),{c:'orange'});
add('waterring','水中の輪','swim',o=>E(0,0,46,30,'none','style="stroke-width:14"')+`<ellipse rx="46" ry="30" fill="none" stroke="${COL[o.c]}" stroke-width="8"/>`+L('M-14 42q7 -7 14 0t14 0','#fff',4),{c:'pink'});
add('stone','石拾いの石','swim',()=>[[-24,8,COL.red],[8,14,COL.yellow],[28,0,COL.green],[-4,-12,COL.blue]].map(([x,y,c])=>E(x,y,15,11,c)+L(`M${x-6} ${y-4}h5`,'#fff',3)).join(''));
add('lane','コースロープ','swim',o=>{const a=o.w/2;return L(`M${-a} 0H${a}`,K,17)+L(`M${-a} 0H${a}`,'#fff',12)+L(`M${-a} 0H${a}`,COL[o.c],12,'stroke-dasharray="1 32"')+L(`M${-a+16} 0H${a}`,COL.blue,12,'stroke-dasharray="1 64"');},{c:'red',w:420,hit:1});
add('floor','水中の台','swim',()=>L('M-80 -10V40M80 -10V40M-30 -10V40M30 -10V40',K,11)+L('M-80 -10V40M80 -10V40M-30 -10V40M30 -10V40','#fff',6)+R(-96,-32,192,26,5,COL.red)+L('M-80 -20H80','#fff',3,'stroke-dasharray="8 10"'));
add('goggle','ゴーグル','swim',o=>L('M-54 -4H54',K,8)+E(-22,0,21,15,COL[o.c])+E(22,0,21,15,COL[o.c])+L('M-30 -5Q-24 -9 -18 -8M14 -5Q20 -9 26 -8','#fff',3),{c:'blue'});
add('swimcap','水泳ぼう','swim',o=>P('M-42 24Q-46 -36 0 -36T42 24Q0 10 -42 24Z',COL[o.c])+L('M-26 2Q-22 -20 -6 -24','#fff',5),{c:'red'});
add('vest','ライフジャケット','swim',o=>P('M-34 -40H-14Q0 -10 14 -40H34L40 40H-40Z',COL[o.c])+L('M0 -20V40',K,4)+L('M-36 0H36M-38 20H38',K,7)+R(-8,-5,16,10,2,'#fff')+R(-8,15,16,10,2,'#fff'),{c:'orange'});
add('ladderpool','プールのはしご','swim',()=>{const d='M-24 60V-30Q-24 -56 -48 -52M24 60V-30Q24 -56 0 -52M-24 0H24M-24 22H24M-24 44H24';return L(d,K,12)+L(d,STEEL,7);});
// ボール運動・ゲーム
add('softvolley','ソフトバレーボール','net',o=>C(0,0,32,COL[o.c])+L('M0 0Q-6 -20 -22 -24M0 0Q18 -8 32 0M0 0Q-2 20 -14 28M0 0Q-18 4 -31 -4M0 0Q14 14 18 27M0 0Q8 -18 6 -31','#fff',3),{c:'yellow'});
add('handball','ハンドボール','goal',()=>C(0,0,23,'#3c8fd0')+P('M0 -11L11 -3L7 10H-7L-11 -3Z',COL.yellow)+L('M0 -11V-22M11 -3L22 -8M7 10L13 19M-7 10L-13 19M-11 -3L-22 -8',K,3));
add('football','フラッグフットボール','goal',()=>P('M-42 0Q-24 -26 0 -26T42 0Q24 26 0 26T-42 0Z','#a4562c')+L('M-14 -8H14M-8 -13V-3M0 -13V-3M8 -13V-3','#fff',3)+L('M-28 -17Q-22 0 -28 17M28 -17Q22 0 28 17','#fff',5));
add('tag','タグ（こしのベルト）','goal',o=>E(0,-18,52,16,'none','style="stroke-width:13"')+`<ellipse cy="-18" rx="52" ry="16" fill="none" stroke="#fff" stroke-width="7"/>`+P('M-48 -12H-34L-30 46H-52Z',COL[o.c])+P('M34 -12H48L52 46H30Z',COL[o.c]),{c:'red'});
add('portdai','ポートボール台','goal',()=>P('M-46 -26L-34 -44H46L34 -26Z','#fbe3bf')+P('M-46 -26H34L42 34H-54Z',WOOD)+P('M34 -26L46 -44L56 14L42 34Z',WOOD2));
add('portman','ポートボールのゴールマン','goal',o=>`<g transform="translate(0 58)">${D.portdai.d()}</g><g transform="translate(-2 -34)">${person('cheer',o.c)}</g>`,{c:'red'});
add('handgoal','ハンドボールゴール','goal',()=>goalFront(170,112)+L('M-85 56V-56H85V56',COL.red,8,'stroke-dasharray="16 22"'));
add('target','まと','game',()=>C(0,0,46,COL.red)+C(0,0,31,'#fff')+C(0,0,16,COL.red));
add('targetstand','まとの台','game',()=>P('M-46 -56H46V24H-46Z','#fff')+C(0,-16,30,COL.blue)+C(0,-16,18,'#fff')+C(0,-16,8,COL.red)+L('M-32 24L-42 62M32 24L42 62',K,8));
add('pins','たおすまと','game',()=>[[-30,0],[30,0],[0,8]].map(([x,y])=>P(`M${x-7} ${y-34}Q${x} ${y-48} ${x+7} ${y-34}Q${x+5} ${y-20} ${x+13} ${y}Q${x+15} ${y+24} ${x+9} ${y+32}H${x-9}Q${x-15} ${y+24} ${x-13} ${y}Q${x-5} ${y-20} ${x-7} ${y-34}Z`,'#fff')+L(`M${x-5} ${y-24}H${x+5}`,COL.red,5)).join(''));
add('treasure','宝','game',()=>P('M-44 -8Q-44 -40 0 -40T44 -8Z',COL.yellow)+R(-46,-8,92,44,5,'#b06c33')+L('M-26 -8V36M26 -8V36',COL.yellow,6)+R(-9,-14,18,20,4,COL.yellow)+C(0,-4,3,K));
add('hachi','はちまき','game',o=>P('M-52 -10H34V10H-52Z',COL[o.c])+P('M34 -6L62 -26L66 -12L40 4ZM34 4L64 14L58 28L36 10Z',COL[o.c]),{c:'red'});
add('racket','ラケット','net',o=>L('M0 18V66',K,14)+L('M0 18V66',COL[o.c],9)+E(0,-22,31,40,'#fff')+mesh(-20,-48,40,52,8,'#9fb0bd',1.6)+`<ellipse cy="-22" rx="31" ry="40" fill="none" stroke="${COL[o.c]}" stroke-width="6"/>`+`<ellipse cy="-22" rx="34.500" ry="43.500" fill="none" stroke="${K}" stroke-width="2.500"/>`,{c:'red'});
add('badracket','バドミントンラケット','net',o=>L('M0 0V72',K,8)+L('M0 46V72',COL[o.c],10)+E(0,-34,25,33,'#fff')+mesh(-16,-58,32,48,7,'#9fb0bd',1.4)+`<ellipse cy="-34" rx="25" ry="33" fill="none" stroke="${COL[o.c]}" stroke-width="5"/>`,{c:'blue'});
add('shuttle','シャトル','net',()=>P('M-24 -34L0 -26L24 -34L10 16H-10Z','#fff')+L('M-12 -28L-5 14M12 -28L5 14M0 -26V14M-17 -8H17',K,2)+P('M-11 16H11Q11 32 0 32T-11 16Z',COL.red));
add('tennisball','テニスボール','net',()=>C(0,0,18,'#cfe04a')+L('M-13 -12Q-2 0 -13 12M13 -12Q2 0 13 12','#fff',3));
add('gomnet','低いネット','net',o=>{const a=o.w/2;return mesh(-a,-14,o.w,34,o.w/Math.round(o.w/13),K,1.6)+L(`M${-a} -14H${a}`,K,10)+L(`M${-a} -14H${a}`,'#fff',6)+L(`M${-a} 28V-20M${a} 28V-20M${-a-12} 28H${-a+12}M${a-12} 28H${a+12}`,K,9);},{w:300});
add('softball','ソフトボール','base',()=>C(0,0,21,'#fff')+L('M-14 -14Q-3 0 -14 14M14 -14Q3 0 14 14',COL.red,3,'stroke-dasharray="1 6"')+L('M-14 -14Q-3 0 -14 14M14 -14Q3 0 14 14',COL.red,1.5));
add('fatbat','太いバット','base',o=>P('M-58 -6H-26Q-6 -22 20 -22H48Q66 -22 66 0T48 22H20Q-6 22 -26 6H-58Z',COL[o.c])+R(-68,-9,28,18,5,K),{c:'red'});
add('homebase','ホームベース','base',()=>P('M-28 -26H28V6L0 30L-28 6Z','#fff'));
add('glove','グローブ','base',()=>P('M-30 40Q-46 10 -36 -10Q-40 -40 -26 -42Q-16 -42 -14 -26Q-14 -52 0 -52Q12 -52 12 -28Q16 -48 28 -44Q38 -38 32 -14Q52 -22 52 -4Q50 24 26 40Z','#c8793c')+L('M-14 -26V-4M12 -28V-4M30 -14L24 4',K,3)+C(0,14,15,'#fff'));
// 表現
add('player','音楽プレーヤー','dance',()=>L('M-34 -28V-44H34V-28',K,8)+R(-64,-28,128,62,10,'#e4574c')+C(-36,4,20,'#fff')+C(36,4,20,'#fff')+C(-36,4,8,K)+C(36,4,8,K)+R(-12,-16,24,16,2,'#fff'));
add('speaker','スピーカー','dance',()=>R(-34,-56,68,112,8,'#46525d')+C(0,-28,14,'#dbe5ec')+C(0,18,24,'#dbe5ec')+C(0,18,9,K));
add('drum','たいこ','dance',()=>P('M-46 -26H46Q58 6 46 38H-46Q-58 6 -46 -26Z','#b4472f')+E(0,-26,46,15,'#fff6e2')+L('M-42 -8h.1M-20 -2h.1M0 0h.1M20 -2h.1M42 -8h.1',K,6)+L('M-18 -30L-54 -62M18 -30L54 -62',K,9)+L('M-18 -30L-54 -62M18 -30L54 -62',WOOD,5));
add('tambourine','タンブリン','dance',()=>C(0,0,42,COL.yellow)+C(0,0,32,'#fff6e2')+[0,1,2,3,4,5].map(i=>`<g transform="rotate(${i*60})">${R(-9,-43,18,9,3,STEEL)}</g>`).join(''));
add('naruko','なるこ','dance',()=>`<g transform="rotate(-18)">${L('M0 10V56',K,13)+L('M0 10V56',COL.red,8)+P('M-34 -24Q0 -40 34 -24V14Q0 24 -34 14Z',COL.red)+R(-24,-22,12,30,3,COL.yellow)+R(-6,-24,12,32,3,K)+R(12,-22,12,30,3,COL.yellow)}</g>`);
add('ponpon','ポンポン','dance',o=>{let d='';for(let i=0;i<22;i++){const a=i*Math.PI/11,r=i%2?44:36;d+=`M0 0L${(Math.cos(a)*r).toFixed(1)} ${(Math.sin(a)*r).toFixed(1)}`;}return L(d,K,12)+L(d,COL[o.c],8)+C(0,0,9,COL[o.c]);},{c:'pink'});
add('cloth','ぬの','dance',o=>P('M-62 -28Q-30 -48 0 -28T62 -30Q50 0 64 28Q30 44 0 28T-60 34Q-48 2 -62 -28Z',COL[o.c])+L('M-30 -30Q-22 0 -30 28M24 -26Q32 0 24 28','#fff',3,'opacity=".7"'),{c:'purple'});
add('fan2','おうぎ','dance',o=>P('M0 40L-62 -12A74 74 0 0 1 62 -12Z',COL[o.c])+L('M0 40L-34 -34M0 40L0 -48M0 40L34 -34','#fff',3)+C(0,38,5,COL.yellow),{c:'red'});
// 雪・氷
add('ski','スキー','snow',o=>[-14,14].map(x=>P(`M${x-7} 74V-58Q${x-7} -80 ${x+2} -84Q${x+7} -74 ${x+7} -58V74Z`,COL[o.c])+R(x-9,-6,18,30,4,K)).join('')+[-40,40].map(x=>L(`M${x} -60V72`,K,7)+L(`M${x} -60V72`,STEEL,3)+E(x,60,9,4,'none')).join(''),{c:'red'});
add('skate','スケートぐつ','snow',o=>P('M-34 -42H2V-14Q30 -10 36 14V20H-34Z',COL[o.c])+L('M4 -30L-8 -30M6 -20L-6 -20M12 -10L2 -4','#fff',4)+L('M-24 22V32M22 22V32',K,6)+L('M-40 34H36Q46 34 46 26',K,8)+L('M-40 34H36Q46 34 46 26','#e8eef2',4),{c:'white'});
add('sled','そり','snow',o=>P('M-70 -10Q-64 18 -40 18H52Q74 16 74 -14L62 -14Q58 0 46 0H-54Q-60 -2 -60 -12Z',COL[o.c])+L('M70 -14Q96 -30 88 -44',K,4),{c:'blue'});
add('snowball','雪玉','snow',()=>C(-20,10,17,'#fff')+C(18,10,17,'#fff')+C(-1,-14,17,'#fff')+L('M-28 6q3 -6 8 -6M10 6q3 -6 8 -6M-9 -18q3 -6 8 -6','#b5cfe0',3));
add('snowman','雪だるま','snow',()=>C(0,24,38,'#fff')+C(0,-28,27,'#fff')+C(-9,-32,3,K)+C(9,-32,3,K)+L('M-9 -20Q0 -13 9 -20')+P('M-18 -48L-12 -76H14L18 -48Z',COL.red));

// 人
const PN = { stand:'立つ', run:'走る', hand:'手をあげる', cheer:'バンザイ', sit:'体育ずわり', dribble:'ドリブル', kick:'キック', shoot:'シュート', jump:'とびこえる', roll:'前転・後転', dive:'転がり始め', straddle:'開きゃく', handstand:'倒立', vault:'開きゃくとび', hang:'ぶら下がり', support:'つばめ', throw:'投げる', swing:'打つ', crouch:'スタート', hop:'なわとび', dance1:'おどる', dance2:'おどる', glide:'け伸び', crawl:'クロール', breast:'平泳ぎ', back:'背浮き', ball:'だるま浮き' };
for (const k in PN) add('p_'+k, PN[k], 'people', o=>person(k,o.c), { c:'red' });
D.p_hop.d = o => L('M-32 2Q-60 -104 0 -96T32 2',K,6)+L('M-32 2Q-60 -104 0 -96T32 2',COL.yellow,3)+person('hop',o.c);
D.p_swing.d = o => person('swing',o.c)+`<g transform="translate(24 -16) rotate(-58) translate(44 0) scale(.75)">${D.bat.d()}</g>`;
add('p_ride','一輪車に乗る','people',o=>`<g transform="translate(0 30)">${D.unicycle.d({c:'blue'})}</g>`+person('ride',o.c),{c:'red'});
add('p_stilt','竹馬に乗る','people',o=>[-18,18].map(x=>L(`M${x} -66V72`,K,10)+L(`M${x} -66V72`,'#8fb84d',6)).join('')+person('stilt',o.c)+[-18,18].map(x=>R(x-10,30,20,8,2,WOOD)).join(''),{c:'red'});
add('p_kickboard','ビート板で泳ぐ','people',o=>`<g transform="translate(76 0) rotate(90) scale(.8 .7)">${D.kick.d({c:'yellow'})}</g>`+person('glide',o.c),{c:'red'});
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
  s_zenten:['前転の場',[['mat',0,30,{w:460}],['p_dive',-160,-4,{c:'red'}],['p_roll',-10,4,{c:'red'}],['p_stand',165,-24,{c:'red'}]]],
  s_kouten:['後転の場',[['mat',0,30,{w:460}],['p_sit',-160,-6,{c:'blue',f:-1}],['p_roll',-10,4,{c:'blue',f:-1}],['p_stand',165,-24,{c:'blue'}]]],
  s_kaikyaku:['開きゃく前転の場',[['mat',0,30,{w:460}],['p_dive',-160,-4,{c:'green'}],['p_roll',-20,4,{c:'green'}],['p_straddle',155,0,{c:'green'}]]],
  s_touritsu:['かべ倒立の場',[['wall',122,-20,{}],['mat',-20,58,{w:270}],['p_handstand',88,-6,{c:'orange'}],['p_stand',-90,0,{c:'white'}]]],
  s_saka:['坂道の場',[['slope',-60,0,{}],['mat',205,60,{w:250}],['p_dive',-150,-78,{c:'purple'}],['p_roll',30,-14,{c:'purple'}]]],
  s_boxtate:['跳び箱 たての場',[['mat',230,58,{w:270}],['box5',0,0,{}],['spring',-125,44,{}],['p_vault',10,-96,{c:'red'}],['p_run',-250,10,{c:'blue'}],['arrow',-255,96,{w:200,s:.8}]]],
  s_boxyoko:['跳び箱 よこの場',[['mat',190,48,{w:270}],['boxs4',0,0,{}],['spring',-95,32,{}],['p_vault',0,-86,{c:'yellow'}],['p_run',-220,0,{c:'blue'}],['arrow',-225,86,{w:200,s:.8}]]],
  s_daijou:['台上前転の場',[['mat',230,38,{w:270}],['box3',0,0,{}],['spring',-125,24,{}],['p_roll',0,-72,{c:'green'}],['p_run',-250,-10,{c:'blue'}]]],
  s_line:['すわって待つ列',q4(124,0,'red').concat(q4(-62,0,'red'))],
};
for (const k in SETS) add(k, SETS[k][0], k === 's_line' ? 'people' : 'set', () => SETS[k][1].map(p => itemSVG(mk(...p))).join(''), { parts:SETS[k][1] });

/* ---- 写真（先生が自分で入れる画像） ---- */
const IMG = {};                            // 写真の番号 → 画像データ
D.photo = { n:'写真', cat:'', flat:1, d:o => IMG[o.src] ? `<image x="${-o.w/2}" y="${-o.h/2}" width="${o.w}" height="${o.h}" href="${IMG[o.src]}" preserveAspectRatio="none"/>` : R(-o.w/2,-o.h/2,o.w,o.h,8,'#dfe6ea')+T(0,0,'写真がありません',30), w:600, h:400 };

/* ---- 分類ごとに出す素材（学習指導要領・体育の領域に合わせる） ---- */
const TOOLS = 'tablet camera board watch whistle score';
const LISTS = {
  body:'rope longrope hoop can stilts unicycle stick ball bigball carton paper towel gom ladder marker cone beam tsuna step p_hop p_ride p_stilt',
  app:'mat matlong matthick slope box3 box4 box5 box6 box8 boxs3 boxs4 boxs5 boxs6 spring step bar bar3 pad belt beam rokuboku climb wall handl handr feet stage gom '+TOOLS,
  set:Object.keys(SETS).filter(k=>k!=='s_line').join(' '),
  fix:'bar bar3 jungle untei poles rokuboku slide tire beam sand pad',
  field:'baton ringbaton hurdle minihurdle gomhurdle boxhurdle sand zonetk highjump gomjump matthick hoop blocks gun tape lanes track4 track5 cone marker ladder measure '+TOOLS,
  swim:'kick pull helper waterring stone ball lane floor goggle swimcap vest ladderpool watch whistle board tablet p_glide p_kickboard p_crawl p_breast p_back p_ball',
  goal:'soccer basket handball football rugby ball goal handgoal minigoal goaltop hoopgoal portdai portman tag hoop cone marker bib basketcart '+TOOLS,
  net:'softvolley volley ball net badnet gomnet racket badracket shuttle tennisball tabletennis cone marker bib basketcart '+TOOLS,
  base:'softball smallball ball tee bat fatbat racket glove base homebase fan hoop cone marker bib '+TOOLS,
  game:'ball smallball bigball target targetstand pins treasure tag hachi hoop carton minigoal gomnet cone marker bib basketcart score whistle',
  dance:'player speaker drum tambourine naruko ponpon cloth fan2 hoop paper tablet board p_dance1 p_dance2',
  snow:'ski skate sled snowball snowman cone whistle',
  fes:'flag1 flag2 flag3 flag4 flag5 tent gatein gateout track4 track5 lanes tamaire tama oodama tsuna baton ringbaton hachi tape mikoshi banner mic gun bench drum ponpon',
};
/* 場所ごとに、先に出す分類 */
const COMMON = ['people','mark','text'];
const PLACE = {
  gym:['app','set','body','goal','net','game','dance'], yard:['field','fix','body','goal','base','game','fes'], pool:['swim'],
  grass:['goal','base','field','body','game'], track:['field','fes'], soccer:['goal'], basket:['goal'], volley:['net'], dodge:['game'], diamond:['base'],
  snow:['snow'],
};
const catsOf = bg => (PLACE[bg] || CATS.map(c => c[0]).filter(c => !COMMON.includes(c))).concat(COMMON);
const itemsOf = c => c === 'all' ? Object.keys(D).filter(k => D[k].cat) : [...(LISTS[c] ? LISTS[c].split(' ') : Object.keys(D).filter(k => D[k].cat === c)), ...Object.keys(D).filter(k => k.startsWith('x_') && LISTS[c] && D[k].cat === c)];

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
      const w = z.width || 120, d = { n:z.name || z.id, cat:CATS.some(c => c[0] === z.cat) ? z.cat : 'body', flat:z.flat ? 1 : undefined, z:[w, w] };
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
  gym:0,
  yard:['校庭',()=>ground('#ecd9ae','#d9c08a')+trees()],
  pool:['プール',()=>{let t='';for(let x=0;x<=W;x+=50)t+=`M${x} 0V${H}`;for(let y=0;y<=H;y+=50)t+=`M0 ${y}H${W}`;let s=full('#e6ddca')+wl(t,2,'#d3c7ae')+`<rect x="100" y="140" width="1400" height="720" rx="8" fill="#4bb4e0" stroke="#fff" stroke-width="16"/>`;
    for(let i=0;i<6;i++){const y=200+i*120;s+=wl(`M170 ${y}H1430M170 ${y-22}V${y+22}M1430 ${y-22}V${y+22}`,9,'#2b86b8')+`<rect x="52" y="${y-26}" width="42" height="52" rx="5" fill="#fff" stroke="${K}" stroke-width="3"/><text x="73" y="${y+10}" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="28" fill="${K}">${i+1}</text>`;}
    for(let i=1;i<6;i++){const y=140+i*120;s+=wl(`M108 ${y}H1492`,10,'#fff')+wl(`M108 ${y}H1492`,10,'#e5383b').replace('/>',' stroke-dasharray="22 22"/>');}
    return s;}],
  grass:['しばふ',()=>grass()+trees()],
  gym:['体育館',()=>wood()+wl(`M60 130H1540V940H60ZM800 130V940`,6,'#fff')+`<circle cx="800" cy="535" r="110" fill="none" stroke="#fff" stroke-width="6"/>`+wl('M260 220H1340V850H260Z',5,'#2f7fc4')+`<rect x="300" width="1000" height="60" fill="#9b6532"/><rect x="300" y="52" width="1000" height="14" fill="#7a4c22"/><text x="800" y="42" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="34" fill="#fff">ステージ</text>`],
  track:['トラック',()=>ground('#ecd9ae','#d9c08a')+trees()+`<g transform="translate(800 550)">${track({w:1480,h:820},4)}</g>`],
  soccer:['サッカーコート',()=>grass()+wl('M86 38H1514V962H86ZM800 38V962M86 226H310V774H86M1514 226H1290V774H1514M86 375H161V625H86M1514 375H1439V625H1514M310 400A124 124 0 0 1 310 600M1290 400A124 124 0 0 0 1290 600')+'<circle cx="800" cy="500" r="124" fill="none" stroke="#fff" stroke-width="7"/><circle cx="800" cy="500" r="10" fill="#fff"/><circle cx="236" cy="500" r="8" fill="#fff"/><circle cx="1364" cy="500" r="8" fill="#fff"/>'+wl('M86 450H52V550H86M1514 450H1548V550H1514',8,'#eef')],
  basket:['バスケットコート',()=>wood()+'<rect x="72" y="373" width="302" height="254" fill="#e98a4a" opacity=".55"/><rect x="1226" y="373" width="302" height="254" fill="#e98a4a" opacity=".55"/>'+wl('M72 110H1528V890H72ZM800 110V890M72 373H374V627H72M1528 373H1226V627H1528M374 406A94 94 0 0 1 374 594M1226 406A94 94 0 0 0 1226 594M72 157H227A351 351 0 0 1 227 843H72M1528 157H1373A351 351 0 0 0 1373 843H1528')+'<circle cx="800" cy="500" r="94" fill="none" stroke="#fff" stroke-width="7"/>'+wl('M134 453V547M1466 453V547',9,K)+'<circle cx="158" cy="500" r="18" fill="none" stroke="#e5383b" stroke-width="7"/><circle cx="1442" cy="500" r="18" fill="none" stroke="#e5383b" stroke-width="7"/>'],
  volley:['バレーコート',()=>wood()+'<rect x="98" y="149" width="1404" height="702" fill="#f0a35e"/>'+wl('M98 149H1502V851H98ZM566 149V851M1034 149V851')+wl('M800 110V890',16,K)+wl('M800 110V890',9,'#fff')+wl('M800 110V890',9,'#9fb0bd').replace('/>',' stroke-dasharray="8 8"/>')+`<circle cx="800" cy="106" r="14" fill="${COL.yellow}" stroke="${K}" stroke-width="4"/><circle cx="800" cy="894" r="14" fill="${COL.yellow}" stroke="${K}" stroke-width="4"/>`],
  dodge:['ドッジボールコート',()=>ground('#ecd9ae','#d9c08a')+'<rect x="300" y="200" width="500" height="600" fill="#e5383b" opacity=".16"/><rect x="800" y="200" width="500" height="600" fill="#1f74d6" opacity=".16"/>'+wl('M90 60H1510V940H90Z',7)+wl('M300 200H1300V800H300ZM800 200V800',10)+'<circle cx="800" cy="500" r="60" fill="none" stroke="#fff" stroke-width="8"/>'],
  diamond:['ベースボール型',()=>ground('#ecd9ae','#d9c08a')+`<path d="M800 930L180 310A877 877 0 0 1 1420 310Z" fill="#6abd66" opacity=".55"/>`+wl('M800 930L180 310A877 877 0 0 1 1420 310Z',8)+wl('M800 930L1040 690L800 450L560 690Z',5)+[[1040,690],[800,450],[560,690]].map(([x,y])=>`<rect x="-20" y="-20" width="40" height="40" fill="#fff" stroke="${K}" stroke-width="3" transform="translate(${x} ${y}) rotate(45)"/>`).join('')+`<path d="M776 902H824V924L800 946L776 924Z" fill="#fff" stroke="${K}" stroke-width="3"/><circle cx="800" cy="700" r="34" fill="none" stroke="#fff" stroke-width="5"/>`],
  snow:['雪・氷',()=>full('#f2f8fc')+`<path d="M0 0H1600V210Q1350 90 1100 190T560 170T0 230Z" fill="#a9d3ec"/><path d="M0 230Q280 110 560 170T1100 190T1600 210V270Q1300 180 1060 250T520 240T0 300Z" fill="#dcebf5"/><ellipse cx="1130" cy="720" rx="380" ry="190" fill="#bfe3f3" stroke="#8fc4de" stroke-width="6"/>`+wl('M900 690q70 -50 160 -20M1120 800q110 20 210 -50',5,'#fff')],
  grid:['白紙（ます目）',()=>{let d='';for(let x=50;x<W;x+=50)d+=`M${x} 0V${H}`;for(let y=50;y<H;y+=50)d+=`M0 ${y}H${W}`;let e='';for(let x=200;x<W;x+=200)e+=`M${x} 0V${H}`;for(let y=200;y<H;y+=200)e+=`M0 ${y}H${W}`;return full('#fff')+wl(d,1.5,'#d6e2ea')+wl(e,2.5,'#b4c8d5');}],
  plain:['白紙',()=>full('#fff')],
};
const boardSVG = b => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${BG[b.bg][1]()}${b.items.map(itemSVG).join('')}</svg>`;
