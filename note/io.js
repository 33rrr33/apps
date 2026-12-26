// 取りこみ・書き出し・控え（バックアップ）
import { db, uid, putBlob, openPdf, newPage, SIZES, shrinkImage, pageCanvas, thumbOf, templatePaths, strokePath, isOutline, dashOf, drawItem, bbox, ordered, isDark, PAPERS, loadImage, imageNow, toBlob, renderPdf, loadScript } from './core.js';
import { h, busy, dialog, toast } from './ui.js';

const safeName = (s) => (s || 'ノート').replace(/[\\/:*?"<>|\n]/g, '_').slice(0, 60);
export async function saveFile(blob, name) {
  const file = new File([blob], safeName(name), { type: blob.type });
  const down = () => { const a = h('a', { href: URL.createObjectURL(blob), download: file.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
  const can = navigator.canShare?.({ files: [file] });
  const mb = blob.size / 1048576;
  const body = h('div', {}, h('p', {}, `「${file.name}」ができました（${mb < 0.1 ? '0.1MB未満' : mb.toFixed(1) + 'MB'}）。`),
    h('div.stack', {}, can && h('button.main', { type: 'button', onclick: async () => { try { await navigator.share({ files: [file] }); d?.closeWith(true); } catch (e) { if (e.name !== 'AbortError') down(); } } }, '送る・アプリで開く'),
      h('button.' + (can ? 'sub' : 'main'), { type: 'button', onclick: () => { down(); d?.closeWith(true); } }, 'この端末に保存')));
  let d; body.closer = (x) => (d = x);
  await dialog('書き出し完了', body, { ok: null, cancel: 'とじる' });
}

/* ---------- 取りこみ ---------- */
export async function pdfToPages(nb, file, say) {
  const buf = await file.arrayBuffer(); let doc;
  try { doc = await openPdf(buf); } catch (e) { throw new Error(e?.name === 'PasswordException' ? 'パスワードつきのPDFは開けません' : /部品/.test(e?.message) ? e.message : 'このPDFは開けませんでした'); }
  const blob = await putBlob(nb, new Blob([buf], { type: 'application/pdf' })), out = [];
  for (let n = 1; n <= doc.numPages; n++) {
    say?.(`PDFを読みこみ中… ${n} / ${doc.numPages}`);
    const pg = await doc.getPage(n), v = pg.getViewport({ scale: 1 }); let txt = '';
    try { txt = (await pg.getTextContent()).items.map((i) => i.str).join('').slice(0, 20000); } catch { /* 文字が取れないPDF */ }
    out.push({ id: uid(), nb, w: v.width, h: v.height, tpl: 'blank', paper: 'white', bg: { blob, n, rot: pg.rotate }, txt, items: [] }); pg.cleanup();
  }
  doc.destroy(); return out;
}
export async function imageToPage(nb, file) {
  const s = await shrinkImage(file), p = newPage(nb, s.w > s.h ? 'a4l' : 'a4', 'blank'), k = Math.min(p.w / s.w, p.h / s.h);
  p.items = [{ t: 'img', blob: await putBlob(nb, s.blob), x: (p.w - s.w * k) / 2, y: (p.h - s.h * k) / 2, w: s.w * k, h: s.h * k, r: 0 }];
  return p;
}
export async function filesToPages(nb, files, say) {
  const out = [];
  for (const f of files) {
    if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) out.push(...(await pdfToPages(nb, f, say)));
    else if (f.type.startsWith('image/')) out.push(await imageToPage(nb, f));
    else throw new Error(`「${f.name}」は取りこめない種類のファイルです`);
  }
  return out;
}
export async function importFiles(files, folder) {
  const b = busy('読みこみ中…');
  try {
    if (files.some((f) => /\.sarasara$/i.test(f.name))) { let n = 0; for (const f of files) if (/\.sarasara$/i.test(f.name)) n += (await restore(f, folder)).length; toast(`${n}冊のノートを取りこみました`); return null; }
    const id = uid();
    try {
      const pages = await filesToPages(id, files, b.set); if (!pages.length) return null;
      await db.putMany('pages', pages);
      const book = { id, title: files[0].name.replace(/\.[^.]+$/, '') || 'ノート', folder, cover: null, pages: pages.map((p) => p.id), created: Date.now(), updated: Date.now(), size: 'a4', tpl: 'blank', paper: 'white', thumb: await thumbOf(pages[0]), audios: [] };
      await db.put('books', book); return book;
    } catch (e) { await db.delBook('blobs', id); await db.delBook('pages', id); throw e; }
  } finally { b.end(); }
}

/* ---------- PDF書き出し ---------- */
const rgb = (c) => { const n = parseInt(c.slice(1), 16); return PDFLib.rgb((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
export async function makePdf(pages, title, say) {
  if (!globalThis.PDFLib) await loadScript(new URL('lib/pdf-lib.min.js', import.meta.url).href);
  const { PDFDocument, LineCapStyle, BlendMode, degrees } = PDFLib;
  const out = await PDFDocument.create(); out.setTitle(title); out.setCreator('さらさらノート');
  const src = new Map(), jpg = new Map();
  for (const [i, P] of pages.entries()) {
    say?.(`PDFを作成中… ${i + 1} / ${pages.length}`); if (i % 4 === 3) await new Promise((r) => setTimeout(r));
    const pg = out.addPage([P.w, P.h]), at = { x: 0, y: P.h };
    const paper = P.bg ? '#ffffff' : PAPERS[P.paper]?.[1] || '#ffffff';
    if (paper !== '#ffffff') pg.drawRectangle({ x: 0, y: 0, width: P.w, height: P.h, color: rgb(paper) });
    if (P.bg) {
      try {
        if (!src.has(P.bg.blob)) src.set(P.bg.blob, PDFDocument.load((await db.get('blobs', P.bg.blob)).buf));
        const sp = (await src.get(P.bg.blob)).getPage(P.bg.n - 1), c = sp.getCropBox();
        const em = await out.embedPage(sp, { left: c.x, bottom: c.y, right: c.x + c.width, top: c.y + c.height }), r = (((P.bg.rot || 0) % 360) + 360) % 360;
        const pos = { 0: [0, 0], 90: [0, P.h], 180: [P.w, P.h], 270: [P.w, 0] }[r];
        pg.drawPage(em, { x: pos[0], y: pos[1], width: r % 180 ? P.h : P.w, height: r % 180 ? P.w : P.h, rotate: degrees(-r) });
      } catch { // 特殊なPDFは絵として入れる
        const im = await out.embedJpg(await (await toBlob(await renderPdf(P.bg, 2.5), 'image/jpeg', 0.9)).arrayBuffer()); pg.drawImage(im, { x: 0, y: 0, width: P.w, height: P.h });
      }
    } else for (const o of templatePaths(P.tpl, P.w, P.h, P.paper)) pg.drawSvgPath(o.d, { ...at, borderColor: rgb(o.stroke), borderWidth: o.w, borderLineCap: o.cap ? LineCapStyle.Round : LineCapStyle.Butt });
    const dark = isDark(P);
    for (const it of ordered(P.items)) {
      if (it.t === 's') {
        const d = strokePath(it), c = rgb(it.c); if (!d) continue;
        if (isOutline(it)) { pg.drawSvgPath(d, { ...at, color: c }); continue; }
        if (it.fill) pg.drawSvgPath(d, { ...at, color: c, opacity: 0.22 });
        const mk = it.k === 'marker' ? { borderOpacity: dark ? 0.45 : 0.55, blendMode: dark ? BlendMode.Normal : BlendMode.Multiply } : {};
        pg.drawSvgPath(d, { ...at, borderColor: c, borderWidth: it.w, borderLineCap: LineCapStyle.Round, borderDashArray: it.dash ? dashOf(it) : undefined, ...mk });
        continue;
      }
      let im, m = 0; const rec = it.t === 'img' && (jpg.get(it.blob) || (await db.get('blobs', it.blob)));
      if (it.t === 'img') {
        if (!rec) continue;
        if (!rec.em) { jpg.set(it.blob, rec); rec.em = rec.type === 'image/jpeg' ? await out.embedJpg(rec.buf) : await out.embedPng(rec.buf); }
        im = rec.em;
      } else {
        m = it.bg ? 8 : 0; const k = 3, c = document.createElement('canvas'); c.width = Math.ceil((it.w + m * 2) * k); c.height = Math.ceil((it.h + m * 2) * k);
        const x = c.getContext('2d'); x.scale(k, k); drawItem(x, { ...it, x: m, y: m, r: 0 }, { img: imageNow }); im = await out.embedPng(await (await toBlob(c, 'image/png')).arrayBuffer());
      }
      const W = it.w + m * 2, H = it.h + m * 2, r = it.r || 0, cx = it.x + it.w / 2, cy = it.y + it.h / 2, co = Math.cos(r), si = Math.sin(r);
      pg.drawImage(im, { x: cx - (W / 2) * co - (H / 2) * si, y: P.h - (cy - (W / 2) * si + (H / 2) * co), width: W, height: H, rotate: degrees((-r * 180) / Math.PI) });
    }
  }
  say?.('仕上げ中…');
  return new Blob([await out.save()], { type: 'application/pdf' });
}
export async function exportPdf(pages, title) { const b = busy('PDFを作成中…'); let r; try { r = await makePdf(pages, title, b.set); } finally { b.end(); } await saveFile(r, title + '.pdf'); }
export async function exportPng(P, title) { const b = busy('画像を作成中…'); let r; try { r = await toBlob(await pageCanvas(P, 2.5), 'image/png'); } finally { b.end(); } await saveFile(r, title + '.png'); }
export async function exportBook(bk) { const m = new Map((await db.byBook('pages', bk.id)).map((p) => [p.id, p])); await exportPdf(bk.pages.map((i) => m.get(i)).filter(Boolean), bk.title); }

/* ---------- 控え（.sarasara ファイル：1行に1件） ---------- */
const b64 = (buf) => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 32766) s += btoa(String.fromCharCode(...a.subarray(i, i + 32766))); return s; };
const unb64 = (s) => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; };
export async function backup(books, name) {
  const b = busy('控えを作成中…'); let r;
  try {
    const parts = [JSON.stringify({ k: 'head', v: 1, date: Date.now() }) + '\n'], put = (k, v) => parts.push(new Blob([JSON.stringify({ k, v }) + '\n']));
    if (books.length > 1) (await db.all('folders')).forEach((f) => put('folder', f));
    for (const [i, bk] of books.entries()) {
      b.set(`控えを作成中… ${i + 1} / ${books.length}冊`); put('book', bk);
      (await db.byBook('pages', bk.id)).filter((p) => bk.pages.includes(p.id)).forEach((p) => put('page', p));
      (await db.byBook('blobs', bk.id)).forEach((x) => put('blob', { ...x, buf: b64(x.buf) }));
    }
    r = new Blob(parts, { type: 'application/octet-stream' });
  } finally { b.end(); }
  await saveFile(r, name + '.sarasara');
}
export async function restore(file, folder) { // 今あるノートは消さず、新しいノートとして足す
  const ids = new Map(), nid = (o) => { if (!ids.has(o)) ids.set(o, uid()); return ids.get(o); }, books = [], folders = [];
  const line = async (s) => {
    if (!s) return; const { k, v } = JSON.parse(s);
    if (k === 'folder') folders.push({ ...v, id: nid(v.id), parent: v.parent ? nid(v.parent) : folder });
    else if (k === 'book') books.push({ ...v, id: nid(v.id), pages: v.pages.map(nid), folder: v.folder, audios: (v.audios || []).map((a) => ({ ...a, blob: nid(a.blob) })) });
    else if (k === 'page') await db.put('pages', remapPage(v, nid));
    else if (k === 'blob') await db.put('blobs', { ...v, id: nid(v.id), nb: nid(v.nb), buf: unb64(v.buf) });
  };
  try {
    // 大きなファイルでも落ちないよう少しずつ読む
    const rd = file.stream().getReader(), dec = new TextDecoder(); let bits = [], first = true;
    for (;;) {
      const { done, value } = await rd.read(); const t = done ? dec.decode() : dec.decode(value, { stream: true }), seg = t.split('\n');
      for (let i = 0; i < seg.length; i++) { bits.push(seg[i]); if (i < seg.length - 1 || done) { const s = bits.join(''); bits = []; if (first) { if (JSON.parse(s).k !== 'head') throw 0; first = false; } else await line(s); } }
      if (done) break;
    }
  } catch (e) { for (const b of books) { await db.delBook('pages', b.id); await db.delBook('blobs', b.id); } if (e?.name === 'QuotaExceededError') throw e; throw new Error('このファイルは控えとして読めませんでした'); }
  const known = new Set(folders.map((f) => f.id));
  folders.forEach((f) => { if (f.parent !== folder && !known.has(f.parent)) f.parent = folder; });
  books.forEach((b) => { const f = b.folder && ids.get(b.folder); b.folder = known.has(f) ? f : folder; });
  await db.putMany('folders', folders); await db.putMany('books', books); return books;
}
const remapPage = (p, nid) => ({ ...p, id: nid(p.id), nb: nid(p.nb), bg: p.bg && { ...p.bg, blob: nid(p.bg.blob) }, items: p.items.map((i) => (i.blob ? { ...i, blob: nid(i.blob) } : i)) });
export async function duplicateBook(bk) {
  const ids = new Map(), nid = (o) => { if (!ids.has(o)) ids.set(o, uid()); return ids.get(o); };
  for (const x of await db.byBook('blobs', bk.id)) await db.put('blobs', { ...x, id: nid(x.id), nb: nid(bk.id) });
  await db.putMany('pages', (await db.byBook('pages', bk.id)).filter((p) => bk.pages.includes(p.id)).map((p) => remapPage(p, nid)));
  await db.put('books', { ...bk, id: nid(bk.id), title: bk.title + ' のコピー', pages: bk.pages.map(nid), audios: (bk.audios || []).map((a) => ({ ...a, blob: nid(a.blob) })), created: Date.now(), updated: Date.now() });
}
