'use strict';
/* 宿題チェック
   シールのQRの中身は「HWC-項目の記号-番号」（例 HWC-B-07）。名前は、アプリのどこにも入れない（番号だけ）。
   項目の記号が 0 のものは「番号だけシール」で、画面で選んでいる項目に入る。 */
const $ = (id) => document.getElementById(id);
const view = $('view');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const COLORS = ['#c2571a', '#2563b8', '#1d8a5b', '#8a4bb5', '#6b7280', '#b8327a', '#8a6d00', '#0e8294'];
const CODES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const KEY = 'shukudai-v1';

function fresh() {
  return {
    kids: [], // 並び順＝出席番号。いる番号は「3番」のような文字、'' は欠番
    items: [
      { id: 'A', name: '音読・リコーダーカード', emoji: '🎵', def: true, opt: false },
      { id: 'B', name: '漢字', emoji: '✏️', def: true, opt: false },
      { id: 'C', name: '算数', emoji: '🔢', def: true, opt: false },
      { id: 'D', name: '自主勉強', emoji: '💡', def: true, opt: false },
      { id: 'E', name: 'その他', emoji: '📎', def: false, opt: false }
    ],
    next: 5,   // 次に使う記号（消した項目の記号は使い回さない）
    days: {}   // 日付 → { on, memo, abs, rec:{項目:{番号:1=提出 2=おくれて提出}} }
  };
}
let db = fresh();
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.items) db = Object.assign(fresh(), s); } catch (e) {}
const noNames = (d) => { d.kids = d.kids.map((k, i) => (k ? i + 1 + '番' : '')); return d; }; // 前の版で入れた名前が残っていたら番号にする
noNames(db);
let saveFailed = false;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); saveFailed = false; }
  catch (e) { if (!saveFailed) alert('記録を保存できませんでした。端末の空きを確認し、設定から控えを書き出してください。'); saveFailed = true; }
}

/* ---------- 日付 ---------- */
const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const jp = (s) => { const d = parse(s); return (d.getMonth() + 1) + '月' + d.getDate() + '日（' + '日月火水木金土'[d.getDay()] + '）'; };
let picked = null; // null＝今日
let asLate = true; // 前の日に記録するとき△にするか
const today = () => ymd(new Date());
const cur = () => picked || today();
function setDate(s) { picked = !s || s === today() ? null : s; render(); }

/* ---------- 記録 ---------- */
let tab = 'scan', sel = null;
const kidNos = () => db.kids.map((n, i) => (n ? i + 1 : 0)).filter(Boolean);
const has = (no) => !!db.kids[no - 1];
const kid = (no) => no + '番';
const item = (id) => db.items.find((i) => i.id === id);
const color = (it) => COLORS[Math.max(0, CODES.indexOf(it.id)) % COLORS.length];
const peek = (d) => db.days[d] || {};
function day(d) { return db.days[d] || (db.days[d] = { on: {}, memo: {}, abs: {}, rec: {} }); }
const recOf = (d, id) => (peek(d).rec || {})[id] || {};
const isAbs = (d, no) => !!(peek(d).abs || {})[no];
function isOn(d, it) {
  const o = (peek(d).on || {})[it.id];
  return o !== undefined ? o : it.def || Object.keys(recOf(d, it.id)).length > 0;
}
const active = (d) => db.items.filter((it) => isOn(d, it));
const missing = (d, id) => { const r = recOf(d, id); return kidNos().filter((n) => !r[n] && !isAbs(d, n)); };
const label = (d, it) => it.name + ((peek(d).memo || {})[it.id] ? '（' + peek(d).memo[it.id] + '）' : '');
function mark(id, no, on) {
  const d = cur(), dd = day(d);
  if (!dd.rec[id]) dd.rec[id] = {};
  if (on) { dd.rec[id][no] = d < today() && asLate ? 2 : 1; dd.on[id] = true; } else delete dd.rec[id][no];
  save();
}

/* 前の日までの忘れ物（30日前まで）。だれも出していない項目・欠席・「自由」は数えない → { 番号: [{d, id}] } */
const BACK = 30;
function forgot(d) {
  const p = parse(d); p.setDate(p.getDate() - BACK);
  const min = ymd(p), out = {}, nos = kidNos();
  Object.keys(db.days).filter((x) => x < d && x >= min).sort().forEach((x) => db.items.forEach((it) => {
    if (it.opt || !isOn(x, it) || !Object.keys(recOf(x, it.id)).length) return;
    nos.forEach((n) => { if (!recOf(x, it.id)[n] && !isAbs(x, n)) (out[n] = out[n] || []).push({ d: x, id: it.id }); });
  }));
  return out;
}
const md = (d) => { const t = parse(d); return t.getMonth() + 1 + '/' + t.getDate(); };
const forgotCount = (f) => Object.values(f).reduce((s, a) => s + a.length, 0);
/* 忘れ物の一覧を box に出す。押すと「おくれて提出」になり、もう一度押すと戻る */
function forgotList(box, f, after) {
  const nos = Object.keys(f).map(Number);
  box.innerHTML = nos.length ? '<p class="sub">持ってきたら押してください。△（おくれて提出）になります。まちがえたら、もう一度押すと戻ります。' + BACK + '日前までを出しています。</p>' +
    nos.map((n) => '<div class="fg"><span>' + '<b>' + kid(n) + '</b>' + '</span><div>' + f[n].map((x) => '<button aria-pressed="false" data-fd="' + x.d + '" data-fi="' + x.id + '" data-fn="' + n + '">' + md(x.d) + ' ' + esc(item(x.id).emoji + ' ' + label(x.d, item(x.id))) + '</button>').join('') + '</div></div>').join('')
    : '<p style="margin:0">昨日までの忘れはありません 🎉</p>';
  box.querySelectorAll('[data-fd]').forEach((b) => (b.onclick = () => {
    const rec = day(b.dataset.fd).rec[b.dataset.fi], n = b.dataset.fn, on = !rec[n];
    if (on) rec[n] = 2; else delete rec[n];
    save(); b.setAttribute('aria-pressed', on); if (after) after();
  }));
}

/* ---------- 音とお知らせ ---------- */
let ac;
function beep(kind) {
  if (!ac) return;
  const t = ac.currentTime;
  ({ ok: [[1320, 0, .09]], done: [[784, 0, .14], [1047, .14, .14], [1568, .28, .3]], ng: [[220, 0, .25]] })[kind].forEach(([f, s, l]) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = f; o.connect(g); g.connect(ac.destination);
    g.gain.setValueAtTime(.18, t + s); g.gain.exponentialRampToValueAtTime(.001, t + s + l);
    o.start(t + s); o.stop(t + s + l);
  });
}
function unlockSound() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} }
let toastT;
function toast(s) { const t = $('toast'); t.textContent = s; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 3200); }

/* ---------- QRを読む係 ---------- */
let worker, seq = 0, workerBad = false;
const waiting = new Map();
function getWorker() {
  if (worker) return worker;
  workerBad = false;
  worker = new Worker('worker.js');
  const fail = () => {
    if (workerBad) return;
    workerBad = true; worker = null; stopCam();
    waiting.forEach((f) => f(null)); waiting.clear();
    toast('読み取りの準備ができませんでした。電波のある所で開き直してください');
  };
  worker.onmessage = (e) => {
    if (e.data.fatal) return fail();
    const f = waiting.get(e.data.id);
    if (f) { waiting.delete(e.data.id); f(e.data.codes); }
  };
  worker.onerror = fail;
  return worker;
}
function decode(canvas) {
  const w = canvas.width, h = canvas.height;
  const buf = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data.buffer;
  return new Promise((ok) => { const id = ++seq, k = getWorker(); waiting.set(id, ok); k.postMessage({ id, buf, w, h }, [buf]); });
}

const muted = new Map(); // 取り消した直後のシールが、写ったままでまた入るのを防ぐ
let lastWarn = 0;
function warn(s) { if (Date.now() - lastWarn > 3000) { lastWarn = Date.now(); toast(s); beep('ng'); } }
/* 読めたQRを記録に入れる。code.state に 'new' / 'had' / 'bad' をつけて返す */
function take(codes) {
  const added = [];
  codes.forEach((c) => {
    const m = /^HWC-([A-Z0])-(\d+)$/.exec(c.text);
    if (!m) { c.state = 'bad'; return warn('このアプリのシールではないQRがあります'); }
    const it = m[1] === '0' ? item(sel) : item(m[1]), no = +m[2];
    if (!it) { c.state = 'bad'; return warn('設定で消した項目のシールです'); }
    if (!has(no)) { c.state = 'bad'; return warn(no + '番は、クラスの番号に入っていません'); }
    if (m[1] === '0') db.free = true; // 番号だけシールを使っている
    c.no = no; c.it = it;
    const key = it.id + no;
    if (muted.has(key)) {
      if (Date.now() - muted.get(key) < 2500) { muted.set(key, Date.now()); c.state = 'bad'; return; }
      muted.delete(key);
    }
    if (recOf(cur(), it.id)[no]) { c.state = 'had'; return; }
    mark(it.id, no, true); c.state = 'new';
    const a = (peek(cur()).abs || {}); if (a[no]) { delete a[no]; save(); } // 出したなら欠席ではない
    added.push(c);
  });
  if (added.length) {
    const full = [...new Set(added.map((c) => c.it.id))].filter((id) => !missing(cur(), id).length);
    beep(full.length ? 'done' : 'ok');
    if (full.length) toast('🎉 ' + full.map((id) => item(id).name).join('・') + '　全員そろいました');
    if (tab === 'scan') { drawSide(); flash(added); }
  }
  return added;
}

/* ---------- カメラ ---------- */
let stream = null, loopNo = 0, wake = null;
let paused = false; // 「とめる」を押したときだけ true。それ以外は自動でカメラがつく
let facing = 'user'; // user＝画面がわ（子どもが見せる） environment＝うしろがわ（机のノートをまとめて）
try { if (localStorage.getItem('shukudai-cam') === 'environment') facing = 'environment'; } catch (e) {}
document.addEventListener('pointerdown', unlockSound); // 音は一度画面にさわると鳴るようになる
async function startCam() {
  paused = false;
  if (!navigator.mediaDevices) return toast('この画面ではカメラを使えません。「写真から」を使ってください');
  const my = ++loopNo;
  try {
    getWorker();
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: facing }, width: { ideal: 2560 }, height: { ideal: 1440 } } });
    if (my !== loopNo || tab !== 'scan') return s.getTracks().forEach((t) => t.stop());
    stream = s;
    s.getVideoTracks()[0].onended = () => { if (my === loopNo) { stopCam(); startCam(); } };
  } catch (e) {
    if (my !== loopNo) return;
    drawCam();
    return toast(e.name === 'NotAllowedError' ? 'カメラが許可されていません。ブラウザの設定でカメラを「許可」にしてください' : 'カメラを開けませんでした。「写真から」も使えます');
  }
  try { wake = await navigator.wakeLock.request('screen'); } catch (e) {}
  if (my !== loopNo) return;
  drawCam();
  const v = $('video'), over = $('over'), grab = document.createElement('canvas'), g = grab.getContext('2d', { willReadFrequently: true });
  v.srcObject = stream;
  await v.play().catch(() => {});
  if (my !== loopNo) return;
  // 画面がわのカメラは、鏡のように左右を返して見せる
  const set = stream.getVideoTracks()[0].getSettings(), flip = (set.facingMode || facing) === 'user';
  v.style.transform = flip ? 'scaleX(-1)' : '';
  let held = [], heldAt = 0;
  while (my === loopNo) {
    if ($('dateIn').value !== cur()) return render(); // つけたまま日付が変わったとき
    const t0 = Date.now();
    if (v.videoWidth) {
      $('cam').classList.toggle('tall', v.videoHeight > v.videoWidth); // 縦長の映像なら、わくも縦長にする
      const k = Math.min(1, 2560 / Math.max(v.videoWidth, v.videoHeight));
      grab.width = Math.round(v.videoWidth * k); grab.height = Math.round(v.videoHeight * k);
      g.drawImage(v, 0, 0, grab.width, grab.height);
      const codes = await decode(grab);
      if (my !== loopNo || !codes) return;
      take(codes);
      over.width = grab.width; over.height = grab.height;
      if (flip) codes.forEach((c) => c.p.forEach((q) => (q[0] = grab.width - q[0])));
      if (codes.length) { held = codes; heldAt = Date.now(); }
      paint(over, codes.length || Date.now() - heldAt > 1200 ? codes : held); // シールが見えなくなっても、少しの間は残す
      const good = codes.filter((c) => c.no).length;
      const had = codes.find((c) => c.state === 'had');
      if (Date.now() > sayUntil) say(good > 1 ? good + '枚 うつっています' : had ? kid(had.no) + '　' + had.it.name + ' は出ています' : 'シールをここに見せてください');
    }
    await new Promise((r) => setTimeout(r, Math.max(20, 110 - (Date.now() - t0))));
  }
}
let sayUntil = 0;
function say(t, big) { const e = $('say'); if (!e) return; e.textContent = t; e.classList.toggle('big', !!big); if (big) sayUntil = Date.now() + 1800; }
/* いま読めた人を大きく出して、番号の欄を光らせる */
function flash(added) {
  say(added.length === 1 ? '○ ' + kid(added[0].no) + '　' + added[0].it.name : '○ ' + added.length + '枚 読みとりました', true);
  let first;
  added.forEach((c) => { const b = view.querySelector('#side [data-c="' + c.it.id + '"][data-n="' + c.no + '"]'); if (b) { b.classList.add('hit'); b.parentNode.classList.add('hitrow'); first = first || b; } });
  if (first) first.scrollIntoView({ block: 'center' });
}
/* 読めたQRを四角で囲み、その上に「3番 漢字」と書く */
function paint(cv, codes) {
  const x = cv.getContext('2d'), live = cv.id === 'over';
  const box = $('cam'), bw = (box && box.clientWidth) || 430, bh = (box && box.clientHeight) || 300;
  const px = 1 / Math.min(bw / cv.width, bh / cv.height); // 画面の1pxが、映像では何pxか
  const many = codes.filter((c) => c.no).length > 6; // たくさん並べたときは、重ならないよう絵文字で短く
  const tags = [];
  codes.forEach((c) => {
    x.beginPath(); c.p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath();
    x.lineJoin = 'round';
    x.lineWidth = 7 * px; x.strokeStyle = '#fff'; x.stroke();
    x.lineWidth = 4 * px; x.strokeStyle = c.no ? '#0fae5b' : '#ff6a2b'; x.stroke();
    if (c.no) tags.push(c);
  });
  tags.forEach((c) => {
    const xs = c.p.map((q) => q[0]), ys = c.p.map((q) => q[1]), l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), b = Math.max(...ys);
    const text = many ? c.no + (c.it.emoji || c.it.name.slice(0, 1)) : c.no + '番 ' + c.it.name;
    let f = many ? Math.min(13 * px, Math.sqrt(cv.width * cv.height / tags.length) * .24) : Math.min(24 * px, Math.max(15 * px, (r - l) * .32));
    x.font = '800 ' + f + 'px ' + FONT;
    const room = cv.width - 16 * px, w0 = x.measureText(text).width;
    if (w0 + f > room) { f *= room / (w0 + f); x.font = '800 ' + f + 'px ' + FONT; }
    const w = x.measureText(text).width + f * .8, h = f * 1.5, gap = many ? f * .3 : 6 * px;
    const left = Math.min(cv.width - w - 4 * px, Math.max(4 * px, (l + r - w) / 2));
    let top = t - h - gap;
    if (top < (live && !many ? 50 * px : 2 * px)) top = Math.min(cv.height - h - 2 * px, b + gap); // 上に場所がないときは下に書く
    x.fillStyle = '#0b7a40'; x.fillRect(left, top, w, h);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, left + w / 2, top + h / 2 + f * .04);
  });
}
function stopCam() {
  loopNo++;
  if (stream) stream.getTracks().forEach((t) => t.stop());
  if (wake) wake.release().catch(() => {});
  stream = wake = null;
  if (tab === 'scan' && $('cam')) drawCam();
}
addEventListener('resize', () => { if (tab === 'scan') drawSide(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopCam();
  else if (tab === 'scan' && !paused && db.kids.length) render();
  else if (!picked && $('dateIn').value !== today() && ['scan', 'list'].includes(tab) && db.kids.length) render(); // 日付が変わっていたら今日に合わせる
});

/* 写真：そのままの大きさ → 半分の大きさ の順に2回さがす */
async function readPhotos(files) {
  unlockSound();
  let n = 0, seen = 0, bad = 0;
  for (const [i, f] of files.entries()) {
    toast('写真を読んでいます… ' + (i + 1) + '/' + files.length);
    try {
      const img = new Image(), url = URL.createObjectURL(f);
      img.src = url; await img.decode();
      const all = new Map();
      const k = Math.min(1, 4032 / Math.max(img.naturalWidth, img.naturalHeight));
      let shown;
      for (const s of [k, k / 2]) {
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height);
        const codes = await decode(c);
        if (!codes) throw 0;
        codes.forEach((q) => { if (!all.has(q.text)) all.set(q.text, { text: q.text, p: q.p.map((a) => a.map((b) => b * (k / 2) / s)) }); });
        shown = c;
      }
      URL.revokeObjectURL(url);
      const codes = [...all.values()];
      n += take(codes).length; seen += codes.filter((c) => c.no).length;
      if (tab === 'scan' && !stream) { paint(shown, codes); shown.style.objectFit = 'contain'; drawCam(shown); }
    } catch (e) { bad++; }
  }
  toast(bad ? bad + '枚の写真を読めませんでした（新しく ' + n + '人分を記録）' : seen ? seen + '枚のシールを確認。新しく ' + n + '枚を記録しました' : 'シールが見つかりませんでした。近づいて撮ってみてください');
}

/* ---------- 画面：よみとる ---------- */
function drawCam(photo) {
  const c = $('cam');
  if (!c) return;
  if (stream) {
    c.innerHTML = '<video id="video" playsinline muted></video><canvas id="over"></canvas><div class="tools"><button id="torch" hidden>ライト</button><button id="swap">カメラ切りかえ</button><button id="stop">とめる</button></div><div class="say" id="say">準備しています…</div>';
    $('stop').onclick = () => { paused = true; stopCam(); };
    $('swap').onclick = () => { facing = facing === 'user' ? 'environment' : 'user'; try { localStorage.setItem('shukudai-cam', facing); } catch (e) {} stopCam(); startCam(); };
    const tr = stream.getVideoTracks()[0], cap = tr.getCapabilities ? tr.getCapabilities() : {};
    if (cap.torch) { let on = false; $('torch').hidden = false; $('torch').onclick = () => tr.applyConstraints({ advanced: [{ torch: (on = !on) }] }).catch(() => {}); }
  } else {
    c.innerHTML = '<div class="start"><button class="btn" id="go">📷 カメラをつける</button><p>シールを見せると、番号に○がつきます。<br>何冊でもいっしょに読みとります。</p></div>';
    if (photo) {
      c.firstChild.remove(); c.append(photo);
      c.insertAdjacentHTML('beforeend', '<div class="tools"><button id="go">📷 カメラにもどる</button></div>');
    }
    $('go').onclick = startCam;
  }
}
function pickSel() { const a = active(cur()); if (!a.some((i) => i.id === sel)) sel = a.length ? a[0].id : null; }
function drawSide() {
  const s = $('side'); if (!s) return;
  pickSel();
  const d = cur(), its = active(d), nos = kidNos(), fgn = forgotCount(forgot(d));
  const fb = $('fgBtn'); fb.textContent = '昨日までの忘れ ' + fgn + '件'; fb.hidden = !fgn; // 忘れがある日だけボタンを出す
  const top = s.scrollTop;
  document.body.style.setProperty('--n', its.length || 5);
  const cell = (it, n, ab) => {
    const r = recOf(d, it.id)[n];
    const t = r === 2 ? ['y l', '<small>△</small>', 'おくれて提出'] : r ? ['y', '', '提出'] : ab ? ['z', '<small>休</small>', '欠席'] : it.opt ? ['z', '', 'まだ（自由）'] : ['x', '', 'まだ'];
    return '<button class="' + t[0] + '" data-c="' + it.id + '" data-n="' + n + '" aria-label="' + esc(kid(n) + ' ' + it.name + ' ' + t[2]) + '"><i>' + n + '</i>' + t[1] + '</button>';
  };
  $('leg').innerHTML = its.map((it) => {
    const miss = missing(d, it.id).length, base = nos.filter((n) => recOf(d, it.id)[n] || !isAbs(d, n)).length, st = ' style="--c:' + color(it) + '"';
    const inner = '<span>' + esc(it.emoji + ' ' + label(d, it)) + (db.free && it.id === sel ? '<em>番号だけシール</em>' : '') + '</span><span class="k">' + (base - miss) + '<small>/' + base + (base && !miss ? ' 🎉' : '') + '</small></span>';
    // 「番号だけシール」を使うときだけ、押して入れ先をえらべる
    return db.free ? '<button class="bh" data-sel="' + it.id + '" aria-pressed="' + (it.id === sel) + '"' + st + '>' + inner + '</button>' : '<div class="bh"' + st + '>' + inner + '</div>';
  }).join('');
  s.innerHTML = its.length ? '<div class="nums"><div class="rk rh">' + its.map((it) => '<span class="hd" style="--c:' + color(it) + '">' + esc(it.emoji || it.name.slice(0, 1)) + '</span>').join('') + '</div>' +
    nos.map((n) => { const ab = isAbs(d, n); return '<div class="rk">' + its.map((it) => cell(it, n, ab)).join('') + '</div>'; }).join('') + '</div>'
    : '<div class="panel">今日の宿題がえらばれていません。「設定」→「一覧」の下でえらべます。</div>';
  s.scrollTop = top;
  $('leg').querySelectorAll('[data-sel]').forEach((b) => (b.onclick = () => { sel = b.dataset.sel; drawSide(); toast('番号だけのシールは「' + item(sel).name + '」に入ります'); }));
  s.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => {
    const id = b.dataset.c, no = +b.dataset.n, had = !!recOf(d, id)[no];
    mark(id, no, !had); if (had) muted.set(id + no, Date.now()); else muted.delete(id + no);
    drawSide();
  }));
}
function vScan() {
  view.innerHTML = '<div class="scan"><div class="camside"><div class="cam" id="cam"></div><div class="leg" id="leg"></div><div class="row" style="margin-top:10px"><label class="btn file">🖼️ 写真から<input type="file" id="photo" accept="image/*" multiple></label><button class="btn" id="fgBtn"></button><button class="btn setBtn2" data-tab="set">⚙️ 設定</button></div><p class="sub hint">赤はまだの人です。マスを押すと、手でも○をつけたり消したりできます。</p></div><div id="side"></div></div>';
  drawCam(); drawSide();
  if (!paused) startCam();
  $('fgBtn').onclick = () => { forgotList($('fgBody'), forgot(cur()), drawSide); $('fgDlg').showModal(); };
  $('photo').onchange = async (e) => { const f = [...e.target.files]; e.target.value = ''; if (f.length) { paused = true; stopCam(); await readPhotos(f); } };
}

/* ---------- 画面：一覧 ---------- */
async function copy(s) {
  try { await navigator.clipboard.writeText(s); toast('コピーしました'); } catch (e) { prompt('コピーしてください', s); }
}
function vList() {
  const d = cur(), its = active(d);
  view.innerHTML = '<div class="scroll"><table><thead><tr><th>番号</th>' + its.map((it) => '<th style="--c:' + color(it) + '">' + esc(it.emoji) + '<br>' + esc(label(d, it)) + '</th>').join('') + '</tr></thead><tbody>' +
    kidNos().map((n) => { const ab = isAbs(d, n); return '<tr><th><button data-abs="' + n + '" class="' + (ab ? 'absent' : '') + '">' + kid(n) + (ab ? '（欠席）' : '') + '</button></th>' + its.map((it) => { const r = recOf(d, it.id)[n]; const t = r === 2 ? ['late', '△', 'おくれて提出'] : r ? ['ok', '○', '提出'] : ab ? ['late', '－', '欠席'] : ['no', '', 'まだ']; return '<td class="' + t[0] + '"><button data-c="' + it.id + '" data-n="' + n + '" aria-label="' + esc(kid(n) + ' ' + it.name + ' ' + t[2]) + '">' + t[1] + '</button></td>'; }).join('') + '</tr>'; }).join('') +
    '</tbody></table></div><p class="sub">○提出　△おくれて提出（あとの日に記録）　色つきはまだ。マスを押すと変えられます。番号を押すと欠席になり、「まだ」に数えません。</p><div class="row" style="margin-bottom:14px"><button class="btn main" id="cp">まだの人をコピー</button></div>' +
    '<div class="panel"><h2>昨日までの忘れ</h2><div id="fgList"></div></div><div class="panel"><h2>この日の宿題</h2><div class="checks">' + db.items.map((it) => '<label><input type="checkbox" data-on="' + it.id + '"' + (isOn(d, it) ? ' checked' : '') + '>' + esc(it.emoji + ' ' + it.name) + '</label>' + (isOn(d, it) ? '<input type="text" data-memo="' + it.id + '" aria-label="' + esc(it.name) + 'のメモ" placeholder="メモ（例：ドリル12ページ）" value="' + esc((peek(d).memo || {})[it.id] || '') + '">' : '')).join('') + '</div></div>';
  view.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { mark(b.dataset.c, +b.dataset.n, !recOf(d, b.dataset.c)[b.dataset.n]); keep(vList); }));
  const fg = forgot(d); forgotList($('fgList'), fg);
  view.querySelectorAll('[data-abs]').forEach((b) => (b.onclick = () => { const a = day(d).abs, n = b.dataset.abs; if (a[n]) delete a[n]; else a[n] = 1; save(); keep(vList); }));
  view.querySelectorAll('[data-on]').forEach((b) => (b.onchange = () => { day(d).on[b.dataset.on] = b.checked; save(); keep(vList); }));
  view.querySelectorAll('[data-memo]').forEach((b) => (b.onchange = () => { day(d).memo[b.dataset.memo] = b.value.trim(); save(); keep(vList); }));
  $('cp').onclick = () => copy(jp(d) + ' まだの人\n' + its.map((it) => { const m = missing(d, it.id); return '■' + label(d, it) + '：' + (m.length ? m.map(kid).join('、') : '全員提出'); }).join('\n') + (forgotCount(forgot(d)) ? '\n\n昨日までの忘れ\n' + Object.entries(forgot(d)).map(([n, a]) => kid(+n) + '：' + a.map((x) => md(x.d) + ' ' + item(x.id).name).join('、')).join('\n') : ''));
}
function keep(f) { const s = view.querySelector('.scroll'), x = s ? s.scrollLeft : 0, y = scrollY; f(); const t = view.querySelector('.scroll'); if (t) t.scrollLeft = x; scrollTo(0, y); }

/* ---------- 画面：記録 ---------- */
let from = null, to = null;
function vSum() {
  const t = new Date(), a = from || ymd(new Date(t.getFullYear(), t.getMonth(), 1)), b = to || today();
  const st = {}, count = {}, ds = Object.keys(db.days).filter((d) => d >= a && d <= b).sort();
  kidNos().forEach((n) => (st[n] = {}));
  db.items.forEach((it) => {
    const used = ds.filter((d) => isOn(d, it) && Object.keys(recOf(d, it.id)).length);
    count[it.id] = used.length;
    kidNos().forEach((n) => {
      const c = (st[n][it.id] = { ok: 0, late: 0, no: 0 });
      used.forEach((d) => { const r = recOf(d, it.id)[n]; if (r === 2) c.late++; else if (r) c.ok++; else if (!isAbs(d, n)) c.no++; });
    });
  });
  const its = db.items.filter((it) => count[it.id]);
  const lack = (n) => its.reduce((s, it) => s + (it.opt ? 0 : st[n][it.id].no), 0);
  view.innerHTML = '<div class="panel"><div class="row"><input type="date" id="from" aria-label="はじめの日" value="' + a + '"><span>から</span><input type="date" id="to" aria-label="おわりの日" value="' + b + '"></div></div>' +
    (its.length ? '<div class="scroll"><table><thead><tr><th>番号</th><th>出していない<br>合計</th>' + its.map((it) => '<th style="--c:' + color(it) + '">' + esc(it.emoji + ' ' + it.name) + '<br>' + count[it.id] + '回</th>').join('') + '</tr></thead><tbody>' +
      kidNos().map((n) => '<tr><th style="padding:8px 10px">' + kid(n) + '</th><td class="num' + (lack(n) ? ' no' : '') + '"><b>' + lack(n) + '</b></td>' + its.map((it) => { const c = st[n][it.id]; return '<td class="num">' + (it.opt ? '<span class="ok">提出 ' + (c.ok + c.late) + '</span>' : (c.no || '<span class="sub">0</span>') + (c.late ? ' <span class="sub">△' + c.late + '</span>' : '')) + '</td>'; }).join('') + '</tr>').join('') +
      '</tbody></table></div><p class="sub">数字は「出していない回数」、△は「おくれて提出」の回数です。「自由」の項目は出した回数を出し、合計に入れません。だれも出していない日は数えません。</p><button class="btn main" id="csv">表をファイルに保存（Excel用）</button>'
      : '<div class="panel">この期間の記録はまだありません。</div>');
  $('from').onchange = (e) => { from = e.target.value || null; vSum(); };
  $('to').onchange = (e) => { to = e.target.value || null; vSum(); };
  if (its.length) $('csv').onclick = () => {
    const q = (s) => '"' + (/^[=+\-@]/.test(s) ? "'" : '') + String(s).replace(/"/g, '""') + '"';
    const rows = [['番号', '出していない合計'].concat(...its.map((it) => [it.name + ' 提出', it.name + ' おくれて', it.name + ' 出していない']))];
    kidNos().forEach((n) => rows.push([n, lack(n)].concat(...its.map((it) => { const c = st[n][it.id]; return [c.ok, c.late, c.no]; }))));
    give(new Blob(['\ufeff' + rows.map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' }), '宿題_' + a + '_' + b + '.csv');
  };
}
async function give(blob, name) {
  const f = new File([blob], name, { type: blob.type });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) {
    try { return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

/* ---------- 画面：シール ---------- */
const MM = 300 / 25.4;
const SHEETS = {
  s44: { name: '44面シール（小・48.3×25.4mm）', c: 4, r: 11, w: 48.3, h: 25.4, x: 8.4, y: 8.8 },
  s24: { name: '24面シール（中・70×33.9mm）', c: 3, r: 8, w: 70, h: 33.9, x: 0, y: 12.9 },
  cut: { name: 'ふつうの紙に印刷して切る（大・90×45mm）', c: 2, r: 6, w: 90, h: 45, x: 15, y: 13.5, line: true }
};
const FONT = '"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif';
/* 枠に入る大きさをさがして書く（長いときは2行） */
function fit(x, text, left, top, w, h, max) {
  const ch = [...text];
  for (let s = max; s > 8; s -= 1) {
    x.font = '700 ' + s + 'px ' + FONT;
    const lines = [''];
    ch.forEach((c) => { if (x.measureText(lines[lines.length - 1] + c).width > w) lines.push(c); else lines[lines.length - 1] += c; });
    if (lines.length * s * 1.15 <= h && lines.length <= 2) return lines.forEach((l, i) => x.fillText(l, left, top + h / 2 + (i - (lines.length - 1) / 2) * s * 1.15));
  }
}
function sticker(x, L, S) {
  const w = S.w * MM, h = S.h * MM, X = L.x, Y = L.y;
  if (S.line) { x.strokeStyle = '#bbb'; x.lineWidth = 2; x.strokeRect(X, Y, w, h); }
  const q = qrcode(1, 'M'); q.addData(L.code, 'Alphanumeric'); q.make();
  const n = q.getModuleCount(), m = Math.floor((h - 6 * MM) / n), side = m * n, qx = Math.round(X + 4 * MM), qy = Math.round(Y + (h - side) / 2);
  x.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect(qx + c * m, qy + r * m, m, m);
  const tx = qx + side + 3.6 * MM, tw = X + w - tx - 2.6 * MM, th = h - 6 * MM, ty = Y + 3 * MM;
  x.textBaseline = 'middle'; x.textAlign = 'left';
  x.fillStyle = L.color; x.fillRect(tx, ty, tw, th * .36);
  x.fillStyle = '#fff'; fit(x, L.title, tx + 1 * MM, ty, tw - 2 * MM, th * .36, th * .24);
  x.fillStyle = '#111'; fit(x, L.no + '番', tx, ty + th * .38, tw, th * .6, th * .5);
}
/* 画像を1ページ1枚でならべたPDFをつくる（A4・余白ゼロ、大きさがずれない） */
function pdf(jpgs, w, h) {
  const enc = new TextEncoder(), parts = [], off = []; let len = 0;
  const put = (b) => { if (typeof b === 'string') b = enc.encode(b); parts.push(b); len += b.length; };
  const obj = (n, f) => { off[n] = len; put(n + ' 0 obj\n'); f(); put('\nendobj\n'); };
  put('%PDF-1.4\n');
  obj(1, () => put('<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None>>>>'));
  obj(2, () => put('<</Type/Pages/Count ' + jpgs.length + '/Kids[' + jpgs.map((_, i) => 3 + i * 3 + ' 0 R').join(' ') + ']>>'));
  jpgs.forEach((j, i) => {
    const p = 3 + i * 3, s = 'q 595.28 0 0 841.89 0 0 cm /I Do Q';
    obj(p, () => put('<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ' + (p + 2) + ' 0 R>>>>/Contents ' + (p + 1) + ' 0 R>>'));
    obj(p + 1, () => put('<</Length ' + s.length + '>>stream\n' + s + '\nendstream'));
    obj(p + 2, () => { put('<</Type/XObject/Subtype/Image/Width ' + w + '/Height ' + h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + j.length + '>>stream\n'); put(j); put('\nendstream'); });
  });
  const x = len;
  put('xref\n0 ' + off.length + '\n0000000000 65535 f \n' + off.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer<</Size ' + off.length + '/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF');
  return new Blob(parts, { type: 'application/pdf' });
}
function parseNos(s, all) {
  const out = new Set();
  s.normalize('NFKC').split(/[,、\s]+/).filter(Boolean).forEach((p) => { const m = /^(\d+)(?:[-~〜ー](\d+))?$/.exec(p); if (m) for (let i = +m[1]; i <= Math.min(+(m[2] || m[1]), 999); i++) out.add(i); });
  return all ? [...out] : kidNos().filter((n) => out.has(n));
}
let made = null;
function vPrint() {
  made = null;
  view.innerHTML = '<div class="panel"><h2>ノートに貼るシールを作る</h2><p class="sub">項目ごとのシールをそれぞれのノートに貼ると、いろいろなノートが混ざっていても自動で分かれます。</p><div class="checks">' +
    db.items.map((it) => '<label><input type="checkbox" data-p="' + it.id + '" checked>' + esc(it.emoji + ' ' + it.name) + '</label>').join('') +
    '<label><input type="checkbox" data-p="0">番号だけ（読みとる画面でえらんだ項目に入る）</label></div>' +
    '<label class="f">用紙<select id="sheet">' + Object.entries(SHEETS).map(([k, s]) => '<option value="' + k + '">' + s.name + '</option>').join('') + '</select></label>' +
    '<label class="f">ならべ方<select id="order"><option value="item">項目ごと（先生が貼るとき）</option><option value="kid">子どもごと（切って配るとき）</option></select></label>' +
    '<label class="f">作る人の番号（空なら全員）<input type="text" id="who" placeholder="例：3, 12, 20-25"></label>' +
    '<label class="f">何枚目のシールから印刷するか（使いかけの用紙のとき）<input type="number" id="skip" min="1" value="1" inputmode="numeric"></label>' +
    '<button class="btn main" id="mk">シールを作る</button></div><div id="out"></div>';
  $('mk').onclick = make;
}
async function make() {
  const ids = [...view.querySelectorAll('[data-p]:checked')].map((e) => e.dataset.p);
  const who = $('who').value.trim(), nos = who ? parseNos(who) : kidNos(), S = SHEETS[$('sheet').value], per = S.c * S.r;
  if (!ids.length) return toast('項目をえらんでください');
  if (!nos.length) return toast('その番号は、クラスの番号に入っていません');
  if (ids.includes('0')) { db.free = true; save(); }
  const skip = Math.min(per, Math.max(1, parseInt($('skip').value, 10) || 1)) - 1;
  const one = (id, no) => { const it = item(id); return { no, code: 'HWC-' + id + '-' + String(no).padStart(2, '0'), title: it ? it.name : '宿題', color: it ? color(it) : '#333333' }; };
  const list = $('order').value === 'item' ? ids.flatMap((i) => nos.map((n) => one(i, n))) : nos.flatMap((n) => ids.map((i) => one(i, n)));
  const pages = Math.ceil((skip + list.length) / per), jpgs = [], btn = $('mk');
  btn.disabled = true;
  try {
    const cv = document.createElement('canvas'), x = cv.getContext('2d');
    for (let p = 0; p < pages; p++) {
      btn.textContent = '作っています… ' + (p + 1) + '/' + pages;
      cv.width = 2480; cv.height = 3508; x.fillStyle = '#fff'; x.fillRect(0, 0, 2480, 3508);
      for (let i = 0; i < per; i++) {
        const L = list[p * per + i - skip]; if (!L) continue;
        L.x = (S.x + (i % S.c) * S.w) * MM; L.y = (S.y + Math.floor(i / S.c) * S.h) * MM;
        sticker(x, L, S);
      }
      const b = await new Promise((r) => cv.toBlob(r, 'image/jpeg', .92));
      jpgs.push(new Uint8Array(await b.arrayBuffer()));
    }
    cv.width = cv.height = 1;
    if (!$('out')) return;
    made = pdf(jpgs, 2480, 3508);
    $('out').innerHTML = '<div class="panel"><h2>できました（' + list.length + '枚・A4 ' + pages + 'ページ）</h2><p class="sub">印刷するときは、大きさを「100%」「実際のサイズ」にしてください。先にふつうの紙で試して、位置を確かめるのがおすすめです。</p><button class="btn main" id="dl">印刷用のファイル（PDF）を開く・保存</button><div class="prev">' + jpgs.map((_, i) => '<img alt="' + (i + 1) + 'ページ目">').join('') + '</div></div>';
    $('out').querySelectorAll('img').forEach((im, i) => { im.src = URL.createObjectURL(new Blob([jpgs[i]], { type: 'image/jpeg' })); im.onload = () => URL.revokeObjectURL(im.src); });
    $('dl').onclick = () => give(made, '宿題シール.pdf');
    $('out').scrollIntoView({ behavior: 'smooth' });
  } catch (e) { toast('シールを作れませんでした。項目を減らして試してください'); }
  finally { btn.disabled = false; btn.textContent = 'シールを作る'; }
}

/* ---------- 画面：設定 ---------- */
function rosterHtml(first) {
  const n = db.kids.length || 30, gap = db.kids.map((k, i) => (k ? 0 : i + 1)).filter(Boolean).join(', ');
  return '<div class="panel"><h2>' + (first ? 'はじめに、クラスの人数を入れます' : 'クラスの番号') + '</h2>' +
    (first ? '<ol class="sub"><li>人数を入れる</li><li>「シール」で印刷して、ノートに貼る</li><li>「よみとる」で、シールを見せる</li></ol>' : '') +
    '<label class="f">最後の出席番号<input type="number" id="num" min="1" max="99" value="' + n + '" inputmode="numeric"></label>' +
    '<label class="f">いない番号（あれば）<input type="text" id="gap" placeholder="例：4, 17" value="' + gap + '"></label>' +
    '<button class="btn main" id="numGo">' + (first ? 'この人数で始める' : '保存') + '</button>' +
    '<p class="sub" style="margin:12px 0 0">名前は使いません。記録はこの端末の中だけに保存され、インターネットには送られません。</p></div>';
}
function wireRoster() {
  $('numGo').onclick = () => {
    const n = parseInt($('num').value, 10), gap = parseNos($('gap').value, true), first = !db.kids.length;
    if (!(n >= 1 && n <= 99)) return toast('番号は1から99で入れてください');
    const a = Array.from({ length: n }, (_, i) => (gap.includes(i + 1) ? '' : i + 1 + '番'));
    if (!a.some(Boolean)) return toast('いない番号を見直してください');
    if (kidNos().some((k) => !a[k - 1]) && !confirm('なくなる番号があります。保存しますか？')) return;
    db.kids = a; save(); toast(kidNos().length + '人で保存しました');
    if (first) tab = 'print';
    render();
  };
}
function vSet() {
  view.innerHTML = '<div class="menu"><button class="btn" data-tab="list">✅ 一覧・前の日</button><button class="btn" data-tab="sum">📊 記録の集計</button><button class="btn" data-tab="print">🏷️ シールを作る</button></div>' + rosterHtml(false) +
    '<div class="panel"><h2>宿題の項目</h2>' + db.items.map((it) => '<div class="item"><input type="text" data-e="' + it.id + '" aria-label="絵文字" value="' + esc(it.emoji) + '" style="text-align:center"><input type="text" data-nm="' + it.id + '" aria-label="項目の名前" value="' + esc(it.name) + '"><button class="x" data-del="' + it.id + '" aria-label="' + esc(it.name) + 'を消す">✕</button><div class="checks"><label><input type="checkbox" data-def="' + it.id + '"' + (it.def ? ' checked' : '') + '>毎日ある</label><label><input type="checkbox" data-opt="' + it.id + '"' + (it.opt ? ' checked' : '') + '>自由（出さなくてもよい）</label></div></div>').join('') +
    '<button class="btn" id="add">＋ 項目をふやす</button></div>' +
    '<div class="panel"><h2>記録の控え</h2><p class="sub">端末の買いかえや、ブラウザのデータを消したときのために、ときどき書き出しておくと安心です。</p><div class="row"><button class="btn" id="exp">控えを書き出す</button><label class="btn file">控えから戻す<input type="file" id="imp" accept=".json,application/json"></label><button class="btn danger" id="wipe">記録だけ全部消す</button></div></div>';
  wireRoster();
  const on = (a, f) => view.querySelectorAll('[data-' + a + ']').forEach((e) => { e.onchange = () => { f(item(e.dataset[a]), e); save(); }; });
  on('e', (it, e) => (it.emoji = e.value.trim()));
  on('nm', (it, e) => { if (e.value.trim()) it.name = e.value.trim(); else e.value = it.name; });
  on('def', (it, e) => (it.def = e.checked));
  on('opt', (it, e) => (it.opt = e.checked));
  view.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => { const it = item(b.dataset.del); if (confirm('「' + it.name + '」を消しますか？ この項目の記録は見られなくなり、貼ってあるシールも使えなくなります。')) { db.items = db.items.filter((i) => i !== it); save(); keep(vSet); } }));
  $('add').onclick = () => { if (db.next >= CODES.length) return toast('これ以上ふやせません'); db.items.push({ id: CODES[db.next++], name: '新しい項目', emoji: '📘', def: true, opt: false }); save(); keep(vSet); };
  $('exp').onclick = () => give(new Blob([JSON.stringify(db)], { type: 'application/json' }), '宿題チェックの控え_' + today() + '.json');
  $('imp').onchange = async (e) => {
    try {
      const s = JSON.parse(await e.target.files[0].text());
      const okItems = Array.isArray(s.items) && s.items.every((i) => /^[A-Z]$/.test(i.id) && typeof i.name === 'string' && typeof i.emoji === 'string');
      if (!okItems || !Array.isArray(s.kids) || !s.kids.every((k) => typeof k === 'string') || !s.days || typeof s.days !== 'object') throw 0;
      if (confirm('いまの番号と記録を、控えの内容に入れかえますか？')) { db = noNames(Object.assign(fresh(), s)); save(); toast('控えから戻しました'); render(); }
    } catch (x) { toast('控えのファイルではないようです'); }
    e.target.value = '';
  };
  $('wipe').onclick = () => { if (confirm('これまでの提出の記録をすべて消しますか？（番号と項目は残ります）')) { db.days = {}; save(); toast('記録を消しました'); } };
}

/* ---------- 全体 ---------- */
function render() {
  if (stream) stopCam();
  const first = !db.kids.length;
  if (tab === 'scan') picked = null; // よみとる画面は、いつも今日の1日分だけ
  $('prevDay').hidden = $('nextDay').hidden = $('dateIn').hidden = tab === 'scan';
  document.body.classList.toggle('wide', !first && tab === 'scan');
  const sub = ['list', 'sum', 'print'].includes(tab); // 設定の中の画面
  $('ttl').hidden = !first && tab !== 'scan';
  $('back').hidden = first || tab === 'scan'; $('back').textContent = sub ? '← 設定' : '← よみとる'; $('back').dataset.tab = sub ? 'set' : 'scan';
  $('gear').hidden = first || tab !== 'scan'; $('gear').dataset.tab = 'set';
  $('cam2').hidden = first || !sub; $('cam2').dataset.tab = 'scan';
  $('date').hidden = first || !['scan', 'list'].includes(tab);
  $('dateText').textContent = (picked ? '' : '今日 ') + jp(cur()); $('dateIn').value = cur(); $('dateIn').max = today();
  $('nextDay').disabled = !picked; $('nextDay').style.opacity = picked ? 1 : .3;
  $('past').hidden = $('date').hidden || !picked;
  $('pastText').textContent = jp(cur()) + 'の分に記録します。';
  $('late').checked = asLate;
  if (first) { view.innerHTML = rosterHtml(true); wireRoster(); return; }
  ({ scan: vScan, list: vList, sum: vSum, print: vPrint, set: vSet })[tab]();
}
function go(t) { stopCam(); tab = t; render(); scrollTo(0, 0); }
document.addEventListener('click', (e) => { const b = e.target.closest('button[data-tab]'); if (b) go(b.dataset.tab); });
const move = (n) => { const d = parse(cur()); d.setDate(d.getDate() + n); if (ymd(d) <= today()) setDate(ymd(d)); };
$('prevDay').onclick = () => move(-1);
$('nextDay').onclick = () => move(1);
$('dateIn').onchange = (e) => { const v = e.target.value; setDate(v && v <= today() ? v : null); };
$('fgClose').onclick = () => $('fgDlg').close();
$('late').onchange = (e) => (asLate = e.target.checked);
render();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
