// ノート一覧（本だな）の画面
import * as C from './core.js';
import { db, uid } from './core.js';
import { h, btn, icon, toast, dialog, confirmBox, promptBox, pop, closePop, menu, pick, seg, run, cfg, saveCfg, fmtDate } from './ui.js';
import { openBook, closeBook, isOpen, paperPicker, settings } from './editor.js';
import { importFiles, exportBook, backup, duplicateBook } from './io.js';

const COVERS = ['#27457a', '#2f6f5e', '#b5483a', '#d99a2b', '#6a4a86', '#3a3f47', '#d77f93', '#5b9bc4'];
const lib = document.getElementById('library'), grid = h('div.grid'), crumb = h('div.crumb'), found = h('div.found'), notice = h('div');
let books = [], folders = [], view = 'all', here = null, q = '', token = 0;
const search = h('input', { type: 'search', placeholder: 'ノートの名前・中の文字をさがす', 'aria-label': 'さがす', oninput: () => { q = search.value.trim(); render(); } });
const tabs = seg([['all', 'ノート'], ['fav', 'お気に入り'], ['trash', 'ごみ箱']], 'all', (v) => { view = v; render(); });
const sortB = h('button.tg', { type: 'button', onclick: (e) => pop(e.currentTarget, menu([['updated', '新しく書いた順'], ['created', '作った順'], ['title', '名前順']].map(([k, l]) => ({ label: l, on: cfg.sort === k, fn: () => { cfg.sort = k; saveCfg(); render(); } })))) }, '並べかえ ▾');
lib.append(
  h('header.lhead', {}, h('h1', {}, 'さらさらノート'), h('label.search', {}, icon('search'), search), btn('gear', '設定・控え', (e) => pop(e.currentTarget, menu([
    { icon: 'gear', label: '書きごこちの設定', fn: run(settings) }, '-',
    { icon: 'book', label: 'ぜんぶの控えを作る', fn: run(async () => { const l = books.filter((b) => !b.trashed); if (!l.length) return toast('まだノートがありません'); await backup(l, `さらさらノートの控え ${new Date().toLocaleDateString('ja-JP').replace(/\//g, '-')}`); }) },
    { icon: 'folder', label: '控えから取りこむ', fn: run(() => bring('')) }, '-', { icon: 'note', label: '保存とプライバシー', fn: run(about) }])))),
  h('div.lbar', {}, tabs, h('span.sp'), sortB), notice, crumb, grid, found);

const live = () => books.filter((b) => !b.trashed);
const order = (l) => [...l].sort(cfg.sort === 'title' ? (a, b) => a.title.localeCompare(b.title, 'ja', { numeric: true }) : (a, b) => b[cfg.sort] - a[cfg.sort]);
async function load() { [books, folders] = await Promise.all([db.all('books'), db.all('folders')]); if (here && !folders.some((f) => f.id === here)) here = null; render(); }

function render() {
  const t = ++token; found.replaceChildren(); let fs = [], bs;
  if (q) { const k = norm(q); fs = folders.filter((f) => norm(f.name).includes(k)); bs = live().filter((b) => norm(b.title).includes(k)); setTimeout(() => t === token && deep(k, t).catch(console.error), 250); }
  else if (view === 'fav') bs = live().filter((b) => b.fav); else if (view === 'trash') bs = books.filter((b) => b.trashed);
  else { fs = folders.filter((f) => (f.parent || null) === here); bs = live().filter((b) => (known(b.folder) ? b.folder : null) === here); }
  crumb.replaceChildren(...(q ? [h('span', {}, `「${q}」の検索結果`)] : view === 'trash' ? [h('span', {}, 'ごみ箱のノートは30日で消えます'), books.some((b) => b.trashed) && h('button.tg', { type: 'button', onclick: run(emptyTrash) }, '空にする')] : view === 'all' && here ? [h('button', { type: 'button', onclick: () => go(null) }, 'ノート'), ...trail(here).flatMap((f) => ['›', h('button', { type: 'button', onclick: () => go(f.id) }, f.name)])] : []).filter(Boolean));
  const adding = view === 'all' && !q;
  grid.replaceChildren(...[adding && h('button.card.new', { type: 'button', onclick: (e) => newMenu(e.currentTarget) }, h('span.cov', {}, icon('add')), h('span.nm', {}, '新しく作る')),
    ...fs.sort((a, b) => a.name.localeCompare(b.name, 'ja', { numeric: true })).map(folderCard), ...order(bs).map(bookCard)].filter(Boolean));
  if (!grid.children.length) grid.append(h('p.empty' + (q ? '.q' : ''), {}, q ? '名前に合うノートはありません' : view === 'fav' ? '☆をつけたノートがここに並びます' : 'ごみ箱は空です'));
  else if (adding && !here && !books.length && !fs.length) found.append(h('div.first', {}, h('h2', {}, 'ペンをとって、すぐ書けます'), h('p', {}, '白いノートのほか、PDFのプリントや写真を取りこんで、その上に書きこめます。'), h('div.row', {}, h('button.main', { type: 'button', onclick: run(quick) }, 'いますぐ書く'), h('button.sub', { type: 'button', onclick: run(() => bring('application/pdf,image/*')) }, 'PDF・写真を開く'))));
}
const known = (f) => folders.some((x) => x.id === f), go = (id) => { here = id; view = 'all'; render(); };
const trail = (id) => { const o = []; let f; while ((f = folders.find((x) => x.id === id)) && !o.includes(f)) { o.unshift(f); id = f.parent; } return o; };
const norm = (s) => (s || '').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96)).replace(/\s+/g, '');
async function deep(k, t) { // ページの中の文字（打った文字とPDFの文字）
  const m = new Map(live().map((b) => [b.id, b])), out = [];
  await db.eachPage((p) => { const b = m.get(p.nb); if (!b || out.length > 60) return; const n = b.pages.indexOf(p.id); if (n < 0) return; const s = norm(p.items.filter((i) => i.t === 'text').map((i) => i.text).join(' ') + ' ' + (p.txt || '')), i = s.indexOf(k); if (i >= 0) out.push({ b, p: p.id, n, a: s.slice(Math.max(0, i - 14), i), z: s.slice(i + k.length, i + k.length + 34) }); });
  if (t !== token) return; found.replaceChildren(h('h2', {}, out.length ? `ページの中（${out.length > 60 ? '60以上' : out.length}件）` : 'ページの中には見つかりませんでした'), h('p.hint', {}, '打った文字とPDFの文字をさがします。手がきの文字は対象外です。'),
    ...out.sort((a, b) => b.b.updated - a.b.updated || a.n - b.n).map((r) => h('button.hit', { type: 'button', onclick: () => open(r.b.id, r.p) }, h('b', {}, `${r.b.title}　${r.n + 1}ページ`), h('span', {}, '…' + r.a, h('mark', {}, k), r.z + '…'))));
}
function bookCard(b) {
  const c = b.cover ? h('span.cov.cloth', { style: `--c:${b.cover}` }, h('span.lab', {}, b.title)) : h('span.cov.sheet', {}, b.thumb ? h('img', { src: b.thumb, alt: '', loading: 'lazy' }) : '');
  return h('div.card', {}, h('button.op', { type: 'button', 'aria-label': `${b.title}を開く`, onclick: () => (b.trashed ? pop(c, bookMenu(b)) : open(b.id)) }, c, h('span.nm', {}, b.fav ? '★ ' : '', b.title), h('span.dt', {}, `${fmtDate(b.updated)}・${b.pages.length}ページ`)), btn('more', `${b.title}のメニュー`, (e) => pop(e.currentTarget, bookMenu(b))));
}
function folderCard(f) {
  const n = live().filter((b) => b.folder === f.id).length + folders.filter((x) => x.parent === f.id).length;
  return h('div.card', {}, h('button.op', { type: 'button', onclick: () => { search.value = q = ''; tabs.firstChild.click(); go(f.id); } }, h('span.cov.fold', {}, icon('folder')), h('span.nm', {}, f.name), h('span.dt', {}, `${n}こ`)), btn('more', `${f.name}のメニュー`, (e) => pop(e.currentTarget, menu([
    { label: '名前を変える', icon: 'pen', fn: run(async () => { const t = await promptBox('フォルダの名前', f.name); if (t) { await db.put('folders', { ...f, name: t }); load(); } }) }, { label: '別の場所へ移す', icon: 'folder', fn: run(async () => { const to = await where(f.id); if (to !== null) { await db.put('folders', { ...f, parent: to || null }); load(); } }) },
    { label: 'フォルダを削除', icon: 'trash', danger: true, fn: run(async () => {
      const ids = [f.id]; for (let i = 0; i < ids.length; i++) folders.forEach((x) => x.parent === ids[i] && !ids.includes(x.id) && ids.push(x.id)); const bs = live().filter((b) => ids.includes(b.folder));
      if (!(await confirmBox('フォルダを削除しますか？', bs.length ? `中のノート${bs.length}冊はごみ箱に入ります（30日間は戻せます）。` : '中にノートはありません。', '削除'))) return; await db.putMany('books', bs.map((b) => ({ ...b, trashed: Date.now() }))); await db.delMany('folders', ids); load();
    }) }]))));
}
const upd = async (b, m) => { await db.put('books', { ...b, ...m }); await load(); };
const bookMenu = (b) => menu(b.trashed ? [{ label: '元に戻す', icon: 'undo', fn: run(async () => { await upd(b, { trashed: undefined }); toast('ノートを戻しました'); }) }, { label: '完全に削除', icon: 'trash', danger: true, fn: run(async () => { if (await confirmBox('完全に削除しますか？', `「${b.title}」は元に戻せなくなります。`, '完全に削除')) { await wipe(b); load(); } }) }]
  : [{ label: b.fav ? 'お気に入りから外す' : 'お気に入りに入れる', icon: 'star', fn: run(() => upd(b, { fav: !b.fav })) }, { label: '名前・表紙を変える', icon: 'pen', fn: run(() => editBook(b)) }, { label: 'フォルダへ移す', icon: 'folder', fn: run(async () => { const to = await where(); if (to !== null) await upd(b, { folder: to || null }); }) }, { label: '複製', icon: 'pages', fn: run(async () => { await duplicateBook(b); load(); }) }, '-',
    { label: 'PDFにする', icon: 'file', fn: run(() => exportBook(b)) }, { label: '控えのファイルを作る', icon: 'book', fn: run(() => backup([b], b.title)) }, '-', { label: 'ごみ箱に入れる', icon: 'trash', danger: true, fn: run(async () => { await upd(b, { trashed: Date.now() }); toast('ごみ箱に入れました', ['元に戻す', run(() => upd(b, { trashed: undefined }))]); }) }]);
const wipe = async (b) => { await db.delBook('pages', b.id); await db.delBook('blobs', b.id); await db.delMany('books', [b.id]); };
async function emptyTrash() { const l = books.filter((b) => b.trashed); if (await confirmBox('ごみ箱を空にしますか？', `${l.length}冊のノートは元に戻せなくなります。`, '空にする')) { for (const b of l) await wipe(b); load(); } }
async function where(not) { // 移し先をえらぶ。やめたら null、いちばん上なら ''
  const bad = (f) => trail(f.id).some((x) => x.id === not); let d; const go2 = (v) => h('button', { type: 'button', onclick: () => d.closeWith({ v }) }, icon(v ? 'folder' : 'book'), v ? trail(v).map((f) => f.name).join(' › ') : 'いちばん上（ノート）');
  const b = h('div.menu.list', {}, go2(''), folders.filter((f) => !bad(f)).map((f) => go2(f.id))); b.closer = (x) => (d = x); const r = await dialog('どこへ移しますか？', b, { ok: null }); return r ? r.v : null;
}

/* ---------- 作る ---------- */
const newMenu = (a) => pop(a, menu([{ icon: 'bolt', label: 'すぐ書く（クイックノート）', fn: run(quick) }, { icon: 'book', label: 'ノートを作る', fn: run(create) }, { icon: 'file', label: 'PDF・写真を取りこむ', fn: run(() => bring('application/pdf,image/*')) }, '-', { icon: 'folder', label: 'フォルダを作る', fn: run(async () => { const n = await promptBox('フォルダの名前', '', '作る'); if (n) { await db.put('folders', { id: uid(), name: n, parent: here }); load(); } }) }]));
async function make(o) { const id = uid(), p = C.newPage(id, o.size, o.tpl, o.paper), n = Date.now(); await db.put('pages', p); await db.put('books', { id, folder: here, pages: [p.id], created: n, updated: n, audios: [], thumb: await C.thumbOf(p), ...o }); open(id); }
const quick = () => { const d = new Date(); return make({ title: `メモ ${d.getMonth() + 1}月${d.getDate()}日 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`, cover: null, size: 'a4', tpl: 'ruled', paper: 'white' }); };
function coverPick(v) { const g = h('div.covs'), d = () => g.replaceChildren(...[null, ...COVERS].map((c) => h('button' + (c ? '.cloth' : '.none'), { type: 'button', 'aria-label': c ? '表紙の色 ' + c : '表紙なし', 'aria-pressed': String(v.cover === c), style: c ? `--c:${c}` : '', onclick: () => { v.cover = c; d(); } }, c ? '' : '1ページ目を表示'))); d(); return g; }
async function create() {
  const v = { cover: COVERS[books.length % COVERS.length], size: 'a4', tpl: 'ruled', paper: 'white' }, t = h('input', { type: 'text', maxLength: 80, placeholder: '例：国語 5年', 'aria-label': 'ノートの名前' }), pp = h('div', {}, paperPicker(v));
  if (!(await dialog('ノートを作る', h('div.make', {}, h('b', {}, '名前'), t, h('b', {}, '表紙'), coverPick(v), h('b', {}, '大きさ'), seg(Object.entries(C.SIZES).map(([k, s]) => [k, s[0]]), v.size, (s) => { v.size = s; pp.replaceChildren(paperPicker(v, s)); }), h('b', {}, '用紙'), pp), { wide: true, ok: '作る' }))) return;
  await make({ ...v, title: t.value.trim() || '新しいノート' });
}
async function editBook(b) { const v = { cover: b.cover || null }, t = h('input', { type: 'text', maxLength: 80, value: b.title, 'aria-label': 'ノートの名前' }); if (await dialog('名前・表紙を変える', h('div.make', {}, h('b', {}, '名前'), t, h('b', {}, '表紙'), coverPick(v)), { ok: '変える' })) await upd(b, { title: t.value.trim() || b.title, cover: v.cover }); }
async function bring(accept, files) { files ||= await pick(accept, true); if (!files.length) return; const b = await importFiles(files, here); await load(); if (b) open(b.id); }
lib.addEventListener('dragover', (e) => e.preventDefault()); lib.addEventListener('drop', run(async (e) => { e.preventDefault(); await bring('', [...e.dataTransfer.files]); }));
const about = () => dialog('保存とプライバシー', h('div', {}, h('p', {}, 'ノートは、この端末のブラウザの中だけに保存されます。書いた内容をインターネットに送ることはありません。'), h('p', {}, 'ただし、マイクのボタンで文字起こしをするときは、声がブラウザの会社（GoogleやAppleなど）へ送られることがあります。'), h('p', {}, 'そのため、別の端末とは自動でそろいません。ブラウザのデータを消すと、ノートも消えます。'), h('p', {}, '大切なノートは、ときどき「ぜんぶの控えを作る」でファイルにして、iCloudやGoogleドライブなどに入れておくと安心です。別の端末でも、そのファイルを「控えから取りこむ」と同じノートを開けます。')), { ok: 'とじる', cancel: null });

/* ---------- 画面の行き来 ---------- */
const parse = () => { const p = new URLSearchParams(location.hash.slice(1)); return p.get('b') ? { b: p.get('b'), p: p.get('p') } : null; };
function open(id, p) { history.pushState(null, '', `#b=${id}${p ? '&p=' + p : ''}`); route(); }
const route = run(async () => {
  closePop(); document.querySelectorAll('dialog[open]').forEach((d) => d.close()); const r = parse();
  if (isOpen()) await closeBook();
  if (r) { lib.hidden = true; try { await openBook(r.b, r.p); } catch (e) { lib.hidden = false; history.replaceState(null, '', location.pathname); await load(); throw e; } } else { lib.hidden = false; await load(); }
});
addEventListener('popstate', route);
(async () => {
  const r = parse(); if (r) { const x = location.hash; history.replaceState(null, '', location.pathname); history.pushState(null, '', x); }
  try { for (const b of await db.all('books')) if (b.trashed && Date.now() - b.trashed > 30 * 864e5) await wipe(b); await route(); }
  catch (e) { console.error(e); grid.replaceChildren(h('p.empty', {}, 'この開き方ではノートを保存できません。プライベートブラウズをやめて、もう一度開いてください。')); lib.hidden = false; return; }
  navigator.storage?.persist?.().catch(() => {});
  const ios = /iPad|iPhone/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1), alone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if (ios && !alone && !localStorage.getItem('sarasara-tip')) notice.append(h('div.tip', {}, h('p', {}, h('b', {}, '書きはじめる前に、ホーム画面に追加してください。'), 'Safariのままだと、しばらく開かないときにノートが消えることがあります。共有ボタン →「ホーム画面に追加」です。Safariで書いたノートは、追加したアプリには引きつがれません。'), btn('close', 'とじる', () => { notice.replaceChildren(); localStorage.setItem('sarasara-tip', '1'); })));
  if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('./sw.js').catch(() => {});
})();
