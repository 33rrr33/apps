// さらさらノート：保存・紙のもよう・線の形など、画面によらない土台
import { getStroke } from './lib/freehand.js';

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r2 = (v) => Math.round(v * 100) / 100;

/* ---------- 保存（この端末の中のデータベース） ---------- */
let dbp;
function openDB() {
  return (dbp ||= new Promise((ok, ng) => {
    const q = indexedDB.open('sarasara-note', 1);
    q.onupgradeneeded = () => {
      const d = q.result;
      d.createObjectStore('books', { keyPath: 'id' });
      d.createObjectStore('folders', { keyPath: 'id' });
      d.createObjectStore('pages', { keyPath: 'id' }).createIndex('nb', 'nb');
      d.createObjectStore('blobs', { keyPath: 'id' }).createIndex('nb', 'nb');
      d.createObjectStore('kv', { keyPath: 'id' });
    };
    q.onsuccess = () => ok(q.result);
    q.onerror = () => { dbp = null; ng(q.error); };
  }));
}
async function run(store, mode, fn) {
  const d = await openDB();
  return new Promise((ok, ng) => {
    const t = d.transaction(store, mode);
    const q = fn(t.objectStore(store));
    t.oncomplete = () => ok(q && q.result);
    t.onabort = t.onerror = () => ng(t.error || (q && q.error) || new Error('保存できませんでした'));
  });
}
export const db = {
  get: (s, id) => run(s, 'readonly', (o) => o.get(id)),
  all: (s) => run(s, 'readonly', (o) => o.getAll()),
  byBook: (s, nb) => run(s, 'readonly', (o) => o.index('nb').getAll(nb)),
  put: (s, v) => run(s, 'readwrite', (o) => o.put(v)),
  putMany: (s, vs) => run(s, 'readwrite', (o) => { vs.forEach((v) => o.put(v)); }),
  delMany: (s, ids) => run(s, 'readwrite', (o) => { ids.forEach((v) => o.delete(v)); }),
  delBook: (s, nb) => run(s, 'readwrite', (o) => {
    o.index('nb').openKeyCursor(IDBKeyRange.only(nb)).onsuccess = (e) => {
      const c = e.target.result; if (c) { o.delete(c.primaryKey); c.continue(); }
    };
  }),
  async eachPage(fn) {
    const d = await openDB();
    return new Promise((ok, ng) => {
      const q = d.transaction('pages').objectStore('pages').openCursor();
      q.onsuccess = () => { const c = q.result; if (!c) return ok(); fn(c.value); c.continue(); };
      q.onerror = () => ng(q.error);
    });
  },
};
export async function putBlob(nb, blob, id = uid()) {
  const buf = await blob.arrayBuffer();
  await db.put('blobs', { id, nb, type: blob.type, buf });
  return id;
}

/* ---------- 用紙 ---------- */
export const PAPERS = { white: ['しろ', '#ffffff'], cream: ['クリーム', '#fdf7e3'], green: ['みどり', '#eaf4e8'], black: ['くろ', '#22262b'] };
export const SIZES = { a4: ['A4 たて', 595, 842], a4l: ['A4 よこ', 842, 595], b5: ['B5 たて', 516, 729], b5l: ['B5 よこ', 729, 516], sq: ['正方形', 700, 700] };
export const TEMPLATES = {
  blank: '無地', ruled: '横けい（7mm）', ruledb: '横けい（6mm）', grid: '方眼（5mm）', grid10: '方眼（10mm）', dot: 'ドット', cornell: 'コーネル式',
  tate: '縦けい', genko: '原稿用紙', eigo: '英語4線', music: '五線譜', week: '1週間', todo: 'やることリスト',
};
const MM = 72 / 25.4;
// もようを「線のかたまり」の一覧で返す。画面にもPDFにも同じものを使う
export function templatePaths(tpl, w, h, paper) {
  const dark = paper === 'black';
  const L = dark ? '#4a525c' : '#c3cfdd', S = dark ? '#7a4f52' : '#eab3ae', T = dark ? '#373d45' : '#dfe6ee';
  const out = [];
  const hl = (y, x0 = 0, x1 = w) => `M${r2(x0)} ${r2(y)}H${r2(x1)}`;
  const vl = (x, y0 = 0, y1 = h) => `M${r2(x)} ${r2(y0)}V${r2(y1)}`;
  const add = (d, stroke = L, lw = 0.7, cap) => d && out.push({ d, stroke, w: lw, cap });
  const lines = (step, top, bottom, x0, x1) => { let d = ''; for (let y = top; y <= bottom + 0.01; y += step) d += hl(y, x0, x1); return d; };
  if (tpl === 'ruled' || tpl === 'ruledb') {
    const st = (tpl === 'ruled' ? 7 : 6) * MM;
    add(lines(st, st * 3, h - st));
  } else if (tpl === 'grid' || tpl === 'grid10') {
    const st = (tpl === 'grid' ? 5 : 10) * MM; let d = '';
    const ox = (w % st) / 2, oy = (h % st) / 2;
    for (let x = ox; x <= w; x += st) d += vl(x);
    for (let y = oy; y <= h; y += st) d += hl(y);
    add(d, tpl === 'grid' ? (dark ? T : '#d3dde8') : L, 0.6);
  } else if (tpl === 'dot') {
    const st = 5 * MM; let d = '';
    for (let y = ((h % st) + st) / 2; y < h; y += st) for (let x = ((w % st) + st) / 2; x < w; x += st) d += `M${r2(x)} ${r2(y)}h0.01`;
    add(d, dark ? '#5d6671' : '#a9b7c6', 1.5, 'round');
  } else if (tpl === 'cornell') {
    const st = 7 * MM, top = st * 3, bot = h - st * 7, cue = w * 0.29;
    add(lines(st, top + st, bot - 1, cue, w)); add(vl(cue, top, bot) + hl(top) + hl(bot), S, 1.2);
  } else if (tpl === 'tate') {
    const st = 10 * MM, m = 28; let d = ''; const n = Math.floor((w - m * 2) / st), x0 = (w - n * st) / 2;
    for (let i = 0; i <= n; i++) d += vl(x0 + i * st, m, h - m);
    add(d); add(hl(m, x0, x0 + n * st) + hl(h - m, x0, x0 + n * st));
  } else if (tpl === 'genko') {
    const cols = w > h ? 20 : 10, rows = 20, gap = 0.42, mid = w > h ? 1 : 0;
    const c = Math.min((h - 70) / rows, (w - 40) / (cols * (1 + gap) + mid));
    const H = c * rows, W = c * (cols * (1 + gap) + mid), x0 = (w - W) / 2, y0 = (h - H) / 2; let d = '', b = '';
    for (let i = 0; i < cols; i++) {
      const x = x0 + i * c * (1 + gap) + (mid && i >= cols / 2 ? c : 0);
      d += vl(x, y0, y0 + H) + vl(x + c, y0, y0 + H);
      for (let j = 1; j < rows; j++) d += hl(y0 + j * c, x, x + c);
    }
    b = `M${r2(x0)} ${r2(y0)}H${r2(x0 + W)}V${r2(y0 + H)}H${r2(x0)}Z`;
    add(d, dark ? '#6b7f6c' : '#a5c7a4', 0.7); add(b, dark ? '#6b7f6c' : '#7fae7e', 1.2);
  } else if (tpl === 'eigo') {
    const g = 3.4 * MM, blk = g * 5.4;
    for (let y = 60; y + g * 3 < h - 30; y += blk) { add(hl(y, 36, w - 36) + hl(y + g, 36, w - 36) + hl(y + g * 3, 36, w - 36)); add(hl(y + g * 2, 36, w - 36), S, 1); }
  } else if (tpl === 'music') {
    const g = 6.4; let d = '';
    for (let y = 60; y + g * 4 < h - 36; y += g * 9.5) for (let i = 0; i < 5; i++) d += hl(y + i * g, 36, w - 36);
    add(d, dark ? '#79828d' : '#8d99a6', 0.7);
  } else if (tpl === 'week') {
    const m = 28, top = 72, n = 7;
    if (w > h) { const c = (w - m * 2) / n; let d = ''; for (let i = 0; i <= n; i++) d += vl(m + i * c, top, h - m); add(d + hl(top, m, w - m) + hl(h - m, m, w - m)); add(hl(top + 26, m, w - m), S, 1); }
    else { const c = (h - top - m) / n; let d = ''; for (let i = 0; i <= n; i++) d += hl(top + i * c, m, w - m); add(d); add(vl(m + 74, top, h - m), S, 1); }
  } else if (tpl === 'todo') {
    const st = 9 * MM, m = 36; let d = '', b = '';
    for (let y = 84; y < h - 30; y += st) { d += hl(y + st - 6, m + 26, w - m); b += `M${m} ${r2(y + 5)}h13v13h-13Z`; }
    add(hl(66, m, w - m), S, 1.2); add(d); add(b, dark ? '#79828d' : '#94a3b5', 1);
  }
  return out;
}

/* ---------- 線・文字・画像などの「部品」 ----------
   線   {t:'s', k:'ball'|'fountain'|'brush'|'marker', c, w, p:[x,y,筆圧,...], poly, closed, fill, dash, v, ts}
   箱   {t:'text'|'img'|'tape', x, y, w, h, r, ...}
   部品は書きかえず、変えるときは必ず新しく作る（取り消しを軽くするため）            */
const pathCache = new WeakMap(), boxCache = new WeakMap(), p2dCache = new WeakMap();
export const isOutline = (s) => (s.k === 'fountain' || s.k === 'brush') && !s.poly;

export function strokePath(s) {
  let d = pathCache.get(s);
  if (d !== undefined) return d;
  const p = s.p, n = p.length / 3; d = '';
  if (isOutline(s)) {
    const pts = []; for (let i = 0; i < p.length; i += 3) pts.push([p[i], p[i + 1], p[i + 2]]);
    const o = getStroke(pts, s.k === 'brush'
      ? { size: s.w * 2.6, thinning: 0.85, smoothing: 0.6, streamline: 0.25, simulatePressure: !!s.v, last: true, start: { taper: s.w * 2 }, end: { taper: s.w * 5 } }
      : { size: s.w * 1.5, thinning: 0.6, smoothing: 0.5, streamline: 0.15, simulatePressure: !!s.v, last: true });
    if (o.length > 2) {
      d = `M${r2(o[0][0])} ${r2(o[0][1])}Q`;
      for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length]; d += `${r2(a[0])} ${r2(a[1])} ${r2((a[0] + b[0]) / 2)} ${r2((a[1] + b[1]) / 2)} `; }
      d += 'Z';
    }
  } else if (n === 1) d = `M${r2(p[0])} ${r2(p[1])}h0.01`;
  else if (s.poly || n === 2) {
    d = `M${r2(p[0])} ${r2(p[1])}`; for (let i = 3; i < p.length; i += 3) d += `L${r2(p[i])} ${r2(p[i + 1])}`;
    if (s.closed) d += 'Z';
  } else {
    d = `M${r2(p[0])} ${r2(p[1])}`;
    for (let i = 3; i < p.length - 3; i += 3) d += `Q${r2(p[i])} ${r2(p[i + 1])} ${r2((p[i] + p[i + 3]) / 2)} ${r2((p[i + 1] + p[i + 4]) / 2)}`;
    d += `L${r2(p[p.length - 3])} ${r2(p[p.length - 2])}`;
  }
  pathCache.set(s, d); return d;
}
export const dashOf = (s) => (s.dash ? [s.w * 2.2 + 2, s.w * 2.2 + 3] : []);

export function bbox(it) {
  let b = boxCache.get(it); if (b) return b;
  if (it.t === 's') {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const p = it.p;
    for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
    const m = it.w * (it.k === 'brush' ? 1.5 : it.k === 'fountain' ? 1 : 0.6) + 1;
    b = [x0 - m, y0 - m, x1 + m, y1 + m];
  } else {
    const c = Math.abs(Math.cos(it.r || 0)), s = Math.abs(Math.sin(it.r || 0)), W = (it.w * c + it.h * s) / 2 + 2, H = (it.w * s + it.h * c) / 2 + 2;
    const cx = it.x + it.w / 2, cy = it.y + it.h / 2; b = [cx - W, cy - H, cx + W, cy + H];
  }
  boxCache.set(it, b); return b;
}
export const union = (bs) => bs.reduce((a, b) => (a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b), null);
export const hits = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

export const FONT = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans JP",sans-serif';
export const TPAD = 6, TLH = 1.45;
let mctx;
export function textLines(it) {
  mctx ||= document.createElement('canvas').getContext('2d');
  mctx.font = `${it.b ? 700 : 400} ${it.size}px ${FONT}`;
  const max = it.w - TPAD * 2, out = [];
  for (const para of it.text.split('\n')) {
    let line = '';
    for (const tok of para.match(/[\x21-\x7e]+|[\s\S]/gu) || []) {
      if (mctx.measureText(line + tok).width <= max) { line += tok; continue; }
      if (line) { out.push(line); line = ''; }
      for (const ch of tok) { if (line && mctx.measureText(line + ch).width > max) { out.push(line); line = ''; } line += ch; }
    }
    out.push(line);
  }
  return out;
}
export const withTextHeight = (it) => ({ ...it, h: Math.max(textLines(it).length * it.size * TLH + TPAD * 2, it.minH || 0) });

// env: {dark, img(id)=>描ける画像か null, dim(it)=>薄くするか}
export function drawItem(ctx, it, env) {
  ctx.save();
  if (env.dim && env.dim(it)) ctx.globalAlpha = 0.14;
  if (it.t === 's') {
    let P = p2dCache.get(it); if (!P) p2dCache.set(it, (P = new Path2D(strokePath(it))));
    if (it.k === 'marker') { if (env.dark) ctx.globalAlpha *= 0.45; else { ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha *= 0.55; } }
    if (isOutline(it)) { ctx.fillStyle = it.c; ctx.fill(P); }
    else {
      if (it.fill) { ctx.save(); ctx.globalAlpha *= 0.22; ctx.fillStyle = it.c; ctx.fill(P); ctx.restore(); }
      ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = it.w; ctx.strokeStyle = it.c; ctx.setLineDash(dashOf(it)); ctx.stroke(P);
    }
  } else {
    ctx.translate(it.x + it.w / 2, it.y + it.h / 2); ctx.rotate(it.r || 0); ctx.translate(-it.w / 2, -it.h / 2);
    if (it.t === 'img') {
      const im = env.img(it.blob);
      if (im) ctx.drawImage(im, 0, 0, it.w, it.h); else { ctx.fillStyle = 'rgba(128,140,155,.18)'; ctx.fillRect(0, 0, it.w, it.h); }
    } else if (it.t === 'tape') {
      if (it.open) { ctx.globalAlpha *= 0.16; ctx.fillStyle = it.c; ctx.fillRect(0, 0, it.w, it.h); ctx.globalAlpha *= 5; ctx.strokeStyle = it.c; ctx.lineWidth = 0.8; ctx.setLineDash([4, 3]); ctx.strokeRect(0, 0, it.w, it.h); }
      else {
        ctx.fillStyle = it.c; ctx.fillRect(0, 0, it.w, it.h); ctx.beginPath(); ctx.rect(0, 0, it.w, it.h); ctx.clip();
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.beginPath();
        for (let x = -it.h; x < it.w; x += 11) { ctx.moveTo(x, it.h); ctx.lineTo(x + it.h, 0); } ctx.stroke();
      }
    } else {
      if (it.bg) { ctx.save(); ctx.shadowColor = 'rgba(30,40,60,.25)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2; ctx.fillStyle = it.bg; ctx.fillRect(0, 0, it.w, it.h); ctx.restore(); }
      ctx.fillStyle = it.c; ctx.font = `${it.b ? 700 : 400} ${it.size}px ${FONT}`; ctx.textBaseline = 'middle';
      textLines(it).forEach((l, i) => ctx.fillText(l, TPAD, TPAD + (i + 0.5) * it.size * TLH));
    }
  }
  ctx.restore();
}

// 倍率s・回転rot を中心(cx,cy)で行い、(dx,dy)だけ動かす
export function transformItem(it, { s = 1, rot = 0, cx = 0, cy = 0, dx = 0, dy = 0 }) {
  const c = Math.cos(rot) * s, n = Math.sin(rot) * s;
  const f = (x, y) => [r2(cx + (x - cx) * c - (y - cy) * n + dx), r2(cy + (x - cx) * n + (y - cy) * c + dy)];
  if (it.t === 's') {
    const p = it.p.slice(); for (let i = 0; i < p.length; i += 3) [p[i], p[i + 1]] = f(p[i], p[i + 1]);
    return { ...it, p, w: r2(it.w * s) };
  }
  const [mx, my] = f(it.x + it.w / 2, it.y + it.h / 2), w = it.w * s, h = it.h * s;
  const o = { ...it, x: mx - w / 2, y: my - h / 2, w, h, r: (it.r || 0) + rot };
  if (it.size) { o.size = it.size * s; if (it.minH) o.minH = it.minH * s; }
  return o;
}

const segDist = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};
export function hitItem(it, x, y, tol) {
  const b = bbox(it); if (x < b[0] - tol || x > b[2] + tol || y < b[1] - tol || y > b[3] + tol) return false;
  if (it.t !== 's') {
    const cx = it.x + it.w / 2, cy = it.y + it.h / 2, c = Math.cos(-(it.r || 0)), s = Math.sin(-(it.r || 0));
    return Math.abs((x - cx) * c - (y - cy) * s) <= it.w / 2 + tol && Math.abs((x - cx) * s + (y - cy) * c) <= it.h / 2 + tol;
  }
  const p = it.p, R = it.w / 2 + tol;
  if (p.length === 3) return Math.hypot(p[0] - x, p[1] - y) <= R;
  for (let i = 0; i < p.length - 3; i += 3) if (segDist(x, y, p[i], p[i + 1], p[i + 3], p[i + 4]) <= R) return true;
  if (it.closed) { const n = p.length - 3; return segDist(x, y, p[n], p[n + 1], p[0], p[1]) <= R; }
  return false;
}
// 消しゴムが (ax,ay)-(bx,by) を半径rで通ったとき。さわっていなければ null、さわれば残りの線の一覧
export function eraseStroke(it, ax, ay, bx, by, r) {
  const b = bbox(it), R = r + it.w * 0.3;
  if (Math.max(ax, bx) + R < b[0] || Math.min(ax, bx) - R > b[2] || Math.max(ay, by) + R < b[1] || Math.min(ay, by) - R > b[3]) return null;
  const src = it.closed ? it.p.concat(it.p.slice(0, 3)) : it.p, step = Math.max(1, r / 2.5), out = [];
  let cur = [], touched = false;
  const put = (x, y, q) => {
    if (segDist(x, y, ax, ay, bx, by) <= R) { touched = true; if (cur.length) out.push(cur); cur = []; }
    else cur.push(r2(x), r2(y), q);
  };
  for (let i = 0; i < src.length; i += 3) {
    if (i) {
      const x0 = src[i - 3], y0 = src[i - 2], d = Math.hypot(src[i] - x0, src[i + 1] - y0), n = Math.floor(d / step);
      // 遠い部分は点を増やさない
      if (n > 0 && segsNear(x0, y0, src[i], src[i + 1], ax, ay, bx, by, R + step)) for (let k = 1; k <= n; k++) { const t = k / (n + 1); put(x0 + (src[i] - x0) * t, y0 + (src[i + 1] - y0) * t, src[i - 1] + (src[i + 2] - src[i - 1]) * t); }
    }
    put(src[i], src[i + 1], src[i + 2]);
  }
  if (!touched) return null;
  if (cur.length) out.push(cur);
  return out.filter((p) => p.length > 3).map((p) => ({ ...it, p, closed: undefined, fill: undefined }));
}
function segsNear(x0, y0, x1, y1, ax, ay, bx, by, R) {
  return !(Math.max(x0, x1) < Math.min(ax, bx) - R || Math.min(x0, x1) > Math.max(ax, bx) + R || Math.max(y0, y1) < Math.min(ay, by) - R || Math.min(y0, y1) > Math.max(ay, by) + R);
}
export function inPoly(x, y, q) {
  let c = false;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) c = !c;
  return c;
}

/* ---------- 図形 ---------- */
export const flat = (pts) => pts.flatMap(([x, y]) => [r2(x), r2(y), 0.5]);
export function ellipsePts(cx, cy, a, b) { const o = []; for (let i = 0; i < 72; i++) { const t = (i / 72) * Math.PI * 2; o.push([cx + a * Math.cos(t), cy + b * Math.sin(t)]); } return o; }
export function snapAngle(x0, y0, x1, y1, deg = 4) {
  const a = Math.atan2(y1 - y0, x1 - x0), q = Math.PI / 4, k = Math.round(a / q) * q;
  if (Math.abs(a - k) > (deg * Math.PI) / 180) return [x1, y1];
  const l = Math.hypot(x1 - x0, y1 - y0); return [x0 + l * Math.cos(k), y0 + l * Math.sin(k)];
}
function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const a = pts[0], b = pts[pts.length - 1]; let m = 0, k = 0;
  for (let i = 1; i < pts.length - 1; i++) { const d = segDist(pts[i][0], pts[i][1], a[0], a[1], b[0], b[1]); if (d > m) { m = d; k = i; } }
  return m > eps ? rdp(pts.slice(0, k + 1), eps).slice(0, -1).concat(rdp(pts.slice(k), eps)) : [a, b];
}
// 手がきの線を、直線・丸・三角・四角・多角形・折れ線に整える。わからなければ null
export function recognize(p) {
  const pts = []; for (let i = 0; i < p.length; i += 3) pts.push([p[i], p[i + 1]]);
  if (pts.length < 2) return null;
  let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), D = Math.hypot(x1 - x0, y1 - y0);
  if (D < 8) return null;
  const s = pts[0], e = pts[pts.length - 1], chord = Math.hypot(e[0] - s[0], e[1] - s[1]);
  const dev = Math.max(...pts.map((q) => segDist(q[0], q[1], s[0], s[1], e[0], e[1])));
  if (chord > L * 0.88 && dev < chord * 0.08) return { kind: 'line', pts: [s, snapAngle(...s, ...e)] };
  if (chord < L * 0.2) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let a = (x1 - x0) / 2, b = (y1 - y0) / 2;
    const err = pts.reduce((t, q) => t + Math.abs(Math.hypot((q[0] - cx) / (a || 1), (q[1] - cy) / (b || 1)) - 1), 0) / pts.length;
    if (err < 0.085) { if (Math.abs(a - b) < Math.max(a, b) * 0.14) a = b = (a + b) / 2; return { kind: 'ellipse', closed: true, pts: ellipsePts(cx, cy, a, b) }; }
    // 始点からいちばん遠い点で2つに分けて角をさがす
    let k = 0, m = 0; pts.forEach((q, i) => { const d = Math.hypot(q[0] - s[0], q[1] - s[1]); if (d > m) { m = d; k = i; } });
    let c = rdp(pts.slice(0, k + 1), D * 0.075).slice(0, -1).concat(rdp(pts.slice(k).concat([s]), D * 0.075).slice(0, -1));
    c = c.filter((q, i) => { const w = c[(i + 1) % c.length]; return Math.hypot(q[0] - w[0], q[1] - w[1]) > D * 0.12; });
    c = c.filter((q, i) => { const u = c[(i + c.length - 1) % c.length], w = c[(i + 1) % c.length]; return segDist(q[0], q[1], u[0], u[1], w[0], w[1]) > D * 0.05; });
    if (c.length < 3 || c.length > 8) return null;
    if (c.length === 4) {
      const ok = c.every((q, i) => { const w = c[(i + 1) % 4], t = (Math.abs(Math.atan2(w[1] - q[1], w[0] - q[0])) * 180) / Math.PI % 90; return t < 14 || t > 76; });
      if (ok) { let X1 = x1, Y1 = y1; const W = x1 - x0, H = y1 - y0; if (Math.abs(W - H) < Math.max(W, H) * 0.08) { X1 = x0 + (W + H) / 2; Y1 = y0 + (W + H) / 2; } return { kind: 'rect', closed: true, pts: [[x0, y0], [X1, y0], [X1, Y1], [x0, Y1]] }; }
    }
    return { kind: 'poly', closed: true, pts: c };
  }
  const c = rdp(pts, D * 0.06);
  return c.length >= 3 && c.length <= 6 ? { kind: 'open', pts: c } : null;
}
export function arrowPts(x0, y0, x1, y1, w) {
  const a = Math.atan2(y1 - y0, x1 - x0), l = Math.min(10 + w * 2.5, Math.hypot(x1 - x0, y1 - y0) * 0.6);
  const h = (t) => [x1 - l * Math.cos(a + t), y1 - l * Math.sin(a + t)];
  return [[x0, y0], [x1, y1], h(0.5), [x1, y1], h(-0.5)];
}

/* ---------- スタンプ ---------- */
export function hanamaru(cx, cy, R) { // 花丸：うず巻き＋花びら
  const p = [], N = 90;
  for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI * 2 * 2.6 - Math.PI / 2, r = R * (0.08 + (0.6 * i) / N); p.push(cx + r * Math.cos(t), cy + r * Math.sin(t), 0.5); }
  const q = []; for (let i = 0; i <= 160; i++) { const t = (i / 160) * Math.PI * 2, r = R * (0.72 + 0.26 * Math.abs(Math.sin(t * 4))); q.push(cx + r * Math.cos(t), cy + r * Math.sin(t), 0.5); }
  const s = { t: 's', k: 'ball', c: '#e03131', w: R * 0.07 };
  return [{ ...s, p: p.map(r2) }, { ...s, p: q.map(r2), poly: 1 }];
}

/* ---------- PDFを読む ---------- */
let pdfjsP;
export const loadScript = (src) => new Promise((ok, ng) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ng(new Error('部品を読みこめませんでした。電波のあるところでもう一度おためしください。')); document.head.append(s); });
const url = (p) => new URL(p, import.meta.url).href;
export async function openPdf(buf) {
  await (pdfjsP ||= loadScript(url('lib/pdf.min.js')).catch((e) => { pdfjsP = null; throw e; }));
  const lib = globalThis.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = url('lib/pdf.worker.min.js');
  return lib.getDocument({ data: new Uint8Array(buf.slice(0)), isEvalSupported: false, cMapUrl: url('lib/cmaps/'), cMapPacked: true, standardFontDataUrl: url('lib/standard_fonts/') }).promise;
}
const docs = new Map(), imgs = new Map();
export function pdfDoc(blobId) {
  if (!docs.has(blobId)) { const p = db.get('blobs', blobId).then((b) => { if (!b) throw new Error('PDFが見つかりません'); return openPdf(b.buf); }); p.catch(() => docs.delete(blobId)); docs.set(blobId, p); }
  return docs.get(blobId);
}
let chain = Promise.resolve();
export function renderPdf(bg, scale, wanted) { // 1枚ずつ順番に描く。もう画面にないページはとばす
  const job = chain.then(async () => {
    if (wanted && !wanted()) return null;
    const pg = await (await pdfDoc(bg.blob)).getPage(bg.n), vp = pg.getViewport({ scale }), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(vp.width)); c.height = Math.max(1, Math.round(vp.height));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: x, viewport: vp }).promise; pg.cleanup(); return c;
  });
  chain = job.catch(() => {}); return job;
}
/* ---------- 画像 ---------- */
export const imageNow = (id) => { const v = imgs.get(id); return v && v.im; };
export function loadImage(id) {
  let v = imgs.get(id);
  if (!v) {
    v = { im: null }; imgs.set(id, v);
    v.p = db.get('blobs', id).then((b) => b && fileToImage(new Blob([b.buf], { type: b.type }))).then((im) => (v.im = im)).catch(() => { imgs.delete(id); });
  }
  return v.p;
}
export function freeMedia() { docs.forEach((p) => p.then((d) => d.destroy()).catch(() => {})); docs.clear(); imgs.forEach((v) => v.im && URL.revokeObjectURL(v.im.src)); imgs.clear(); }
export async function fileToImage(f) {
  const u = URL.createObjectURL(f), im = new Image(); im.src = u;
  try { await im.decode(); } catch { URL.revokeObjectURL(u); throw new Error('この画像は開けませんでした'); }
  return im;
}
export const toBlob = (c, type, q) => new Promise((ok, ng) => c.toBlob((b) => (b ? ok(b) : ng(new Error('画像を作れませんでした'))), type, q));
export async function shrinkImage(file, max = 2200) { // 大きい写真は小さくして保存
  const im = await fileToImage(file), k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(im.src);
  const png = /png|gif|webp|svg/.test(file.type);
  return { blob: await toBlob(c, png ? 'image/png' : 'image/jpeg', 0.88), w: c.width, h: c.height };
}

/* ---------- ページを描く ---------- */
export function drawPaper(ctx, P, bgCanvas) {
  ctx.fillStyle = P.bg ? '#fff' : PAPERS[P.paper]?.[1] || '#fff'; ctx.fillRect(0, 0, P.w, P.h);
  if (P.bg) { if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0, P.w, P.h); return; }
  if (!P._tp || P._tpk !== P.tpl + P.paper + P.w) { P._tp = templatePaths(P.tpl, P.w, P.h, P.paper).map((o) => ({ ...o, path: new Path2D(o.d) })); P._tpk = P.tpl + P.paper + P.w; }
  for (const o of P._tp) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.w; ctx.lineCap = o.cap || 'butt'; ctx.stroke(o.path); }
  ctx.lineCap = 'butt';
}
export const isDark = (P) => !P.bg && P.paper === 'black';
export const ordered = (items) => (items.some((i) => i.t === 'tape') ? items.filter((i) => i.t !== 'tape').concat(items.filter((i) => i.t === 'tape')) : items);
export async function pageCanvas(P, scale) { // 画像・サムネイル用に1ページを描く
  await Promise.all(P.items.filter((i) => i.t === 'img').map((i) => loadImage(i.blob)));
  const bg = P.bg ? await renderPdf(P.bg, scale).catch(() => null) : null;
  const c = document.createElement('canvas'); c.width = Math.round(P.w * scale); c.height = Math.round(P.h * scale);
  const x = c.getContext('2d'); x.scale(scale, scale); drawPaper(x, P, bg);
  for (const it of ordered(P.items)) drawItem(x, it, { dark: isDark(P), img: imageNow });
  return c;
}
export const pageRec = (P) => ({ id: P.id, nb: P.nb, w: P.w, h: P.h, tpl: P.tpl, paper: P.paper, bg: P.bg, txt: P.txt, mark: P.mark, items: P.items });
export const newPage = (nb, size = 'a4', tpl = 'ruled', paper = 'white') => ({ id: uid(), nb, w: SIZES[size][1], h: SIZES[size][2], tpl, paper, items: [] });
export const thumbOf = async (P) => (await pageCanvas(P, 260 / P.w)).toDataURL('image/jpeg', 0.75);
