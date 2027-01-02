'use strict';
/* ぴよログのデータフィードを表示する画面。
   フィードURLは秘密情報なので、コードには書かず、端末の localStorage にだけ保存する。 */
const KEY_URL = 'piyolog.feedUrl', KEY_THEME = 'piyolog.theme';
const INTERVAL = 60000, MAX_WAIT = 8 * 60000, STALE = 4 * 60000;
const $ = id => document.getElementById(id);

const store = {
  get(k){ try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v){ try { localStorage.setItem(k, v); return true; } catch { return false; } },
  del(k){ try { localStorage.removeItem(k); } catch { /* 保存できない環境 */ } }
};

const s = {
  url: '', theme: store.get(KEY_THEME) || 'auto', demo: false, settings: false,
  records: null, rangeHours: 24, okAt: 0, error: null, fails: 0,
  timer: 0, token: 0, busy: false, tried: 0, logKey: ''
};

/* ---------- 記録の種類 ---------- */
const TYPES = {
  BreastFeeding:['🤱','母乳'], Formula:['🍼','ミルク'], ExpressedBreastMilk:['🍼','搾母乳'], Pumping:['🥛','搾乳'],
  Drink:['🥤','のみもの'], Solid:['🥣','離乳食'], Snack:['🍪','おやつ'], Meal:['🍚','ごはん'],
  Sleep:['😴','寝る'], WakeUp:['☀️','起きる'], Pee:['💧','おしっこ'], Poop:['💩','うんち'],
  Temperature:['🌡️','体温'], Height:['📏','身長'], Weight:['⚖️','体重'], Head:['📏','頭囲'], Chest:['📏','胸囲'], Foot:['👣','足のサイズ'],
  Cough:['😷','せき'], Vomiting:['🤢','吐く'], Rash:['🔴','発疹'], Injury:['🩹','けが'], Medicine:['💊','くすり'], Hospital:['🏥','病院'], Vaccine:['💉','予防接種'],
  Bath:['🛁','お風呂'], Walking:['👟','さんぽ'], Teeth:['🦷','歯'], Milestone:['🌟','できた'], Memo:['📝','メモ'], Other:['▫️','その他']
};
const FEED = ['Formula', 'BreastFeeding', 'ExpressedBreastMilk'];
const POOP = {
  amount:{minimum:'ちょこっと', small:'少なめ', normal:'ふつうの量', large:'多め'},
  hardness:{diarrhea:'下痢', soft:'やわらかめ', normal:'ふつうのかたさ', hard:'かため'},
  color:{white:'白', yellow:'黄', orange:'オレンジ', brown:'茶', green:'緑', red:'赤', black:'黒'}
};
const typeOf = t => TYPES[t] || (/^Custom\d+$/.test(t) ? ['▫️', 'カスタム' + t.slice(6)] : ['▫️', 'そのほかの記録']);
const num = v => typeof v === 'number' && isFinite(v) ? v : null;
const amount = r => num(r.value && r.value.value);
const UNIT = {ml:'ml', cm:'cm', kg:'kg', celsius:'℃'};
const mins = sec => Math.max(1, Math.round(sec / 60));

function detail(r){
  const out = [], v = amount(r);
  if (r.type === 'BreastFeeding'){
    if (num(r.leftTime)) out.push('左' + mins(r.leftTime) + '分');
    if (num(r.rightTime)) out.push('右' + mins(r.rightTime) + '分');
  }
  if (r.type === 'Foot' && r.value){
    if (num(r.value.left)) out.push('左' + r.value.left + 'cm');
    if (num(r.value.right)) out.push('右' + r.value.right + 'cm');
  } else if (v !== null) out.push(v.toLocaleString('ja-JP') + (UNIT[r.value.unit] || ''));
  if (r.type === 'Poop' && r.details)
    for (const k in POOP) { const w = POOP[k][r.details[k]]; if (w) out.push(w); }
  return out.join(' ');
}

/* ---------- 時刻 ---------- */
const p2 = n => String(n).padStart(2, '0');
const hm = t => { const d = new Date(t); return d.getHours() + ':' + p2(d.getMinutes()); };
const midnight = t => new Date(t).setHours(0, 0, 0, 0);
const hmDay = (t, now) => (midnight(t) < midnight(now) ? (midnight(t) < midnight(midnight(now) - 1) ? (new Date(t).getMonth() + 1) + '/' + new Date(t).getDate() + ' ' : '昨日 ') : '') + hm(t);
function split(t, now){
  const m = Math.max(0, Math.floor((now - t) / 60000)), h = Math.floor(m / 60);
  return h ? [[h, '時間'], [m % 60, '分']] : [[m, '分']];
}
const agoText = (t, now) => split(t, now).map(x => x.join('')).join('') + '前';

function setText(el, t){ if (el.textContent !== t) el.textContent = t; }
function setBig(el, parts, none){
  const key = parts ? JSON.stringify(parts) : none;
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  el.classList.toggle('none', !parts);
  el.textContent = '';
  if (!parts) { el.textContent = none; return; }
  for (const [n, u] of parts){
    const sm = document.createElement('small'); sm.textContent = u;
    el.append(String(n), sm);
  }
}

/* ---------- 表示 ---------- */
const last = types => { const R = s.records || []; for (let i = R.length - 1; i >= 0; i--) if (types.includes(R[i].type)) return R[i]; return null; };

function applyTheme(now){
  const h = new Date(now).getHours();
  const dark = s.theme === 'dark' || (s.theme === 'auto' && (h >= 19 || h < 6));
  const v = dark ? 'dark' : 'light';
  if (document.documentElement.dataset.theme !== v){
    document.documentElement.dataset.theme = v;
    document.querySelector('meta[name=theme-color]').content = dark ? '#0c0f11' : '#edf1f2';
  }
  setText($('themeBtn'), '明るさ：' + {auto:'自動', light:'明るい', dark:'暗い'}[s.theme]);
  document.querySelectorAll('[data-theme-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.themeSet === s.theme));
}

function render(){
  const now = Date.now(), d = new Date(now);
  applyTheme(now);
  if ($('dash').hidden) return;
  setText($('clock'), hm(now));
  setText($('date'), (d.getMonth() + 1) + '月' + d.getDate() + '日（' + '日月火水木金土'[d.getDay()] + '）');
  renderStatus(now);

  const loaded = !!s.records;
  const none = loaded ? '記録なし' : (s.error ? '—' : '読み込み中');
  const noneSub = loaded ? 'この' + (s.rangeHours >= 48 ? Math.round(s.rangeHours / 24) + '日間' : s.rangeHours + '時間') + 'の記録がありません' : '';

  // 前回のミルク・母乳
  const f = last(FEED);
  setText($('feedKind'), f ? typeOf(f.type)[1] : 'ミルク・母乳');
  setBig($('feedAgo'), f && split(f.t, now), none);
  setText($('feedSub'), f ? hmDay(f.t, now) + '　' + (detail(f) || '量の記録なし') : noneSub);
  const o = f && last({BreastFeeding:['Formula', 'ExpressedBreastMilk'], Formula:['BreastFeeding'], ExpressedBreastMilk:['Formula', 'BreastFeeding']}[f.type]);
  setText($('feedOther'), o ? typeOf(o.type)[1] + 'は ' + agoText(o.t, now) + '（' + [hmDay(o.t, now), detail(o)].filter(Boolean).join(' ') + '）' : '');

  // 今日
  const day = midnight(now), today = (s.records || []).filter(r => r.t >= day);
  const of = t => today.filter(r => r.type === t), sum = a => a.reduce((x, r) => x + (amount(r) || 0), 0);
  const milk = of('Formula'), blank = milk.filter(r => amount(r) === null).length;
  setBig($('milkSum'), loaded && [[sum(milk).toLocaleString('ja-JP'), 'ml']], none);
  setText($('milkCount'), loaded ? milk.length + '回' : '');
  const ex = of('ExpressedBreastMilk'), bf = of('BreastFeeding');
  setText($('milkOther'), [blank && '量の記録なし ' + blank + '回', bf.length && '母乳 ' + bf.length + '回', ex.length && '搾母乳 ' + sum(ex) + 'ml・' + ex.length + '回'].filter(Boolean).join('　'));

  // おむつ
  const dp = last(['Pee', 'Poop']), pee = last(['Pee']), poop = last(['Poop']);
  setBig($('diaperAgo'), dp && split(dp.t, now), none);
  const line = r => r ? agoText(r.t, now) + '（' + hmDay(r.t, now) + '）' : (loaded ? '記録なし' : '—');
  setText($('peeAgo'), line(pee)); setText($('poopAgo'), line(poop));

  // 寝ている・起きている
  const z = last(['Sleep', 'WakeUp']), zz = z && z.type === 'Sleep';
  $('stateCard').className = 'card state' + (z ? (zz ? ' sleep' : ' awake') : '');
  setText($('stateName'), z ? (zz ? '😴 寝ています' : '☀️ 起きています') : '寝ている・起きている');
  setBig($('stateAgo'), z && split(z.t, now), none);
  setText($('stateSub'), z ? hmDay(z.t, now) + (zz ? ' に寝ました' : ' に起きました') : noneSub);

  // 今日の記録
  const key = loaded + '|' + day + '|' + JSON.stringify(today);
  if (key !== s.logKey){ s.logKey = key; renderLog(today.slice().reverse(), loaded); }
}

function renderLog(list, loaded){
  const ol = $('log'); ol.textContent = ''; ol.scrollTop = 0;
  if (!list.length){
    const li = document.createElement('li'); li.className = 'empty';
    li.textContent = loaded ? '今日の記録は、まだありません' : ''; ol.append(li); return;
  }
  for (const r of list){
    const li = document.createElement('li'), t = document.createElement('time'), box = document.createElement('div'), b = document.createElement('b');
    const [e, n] = typeOf(r.type), dt = detail(r), long = r.type === 'Poop' || r.type === 'BreastFeeding';
    t.textContent = hm(r.t);
    b.textContent = e + ' ' + n + (dt && !long ? ' ' + dt : '');
    box.append(b);
    for (const x of [long && dt, typeof r.memo === 'string' && r.memo]) if (x){ const sp = document.createElement('span'); sp.textContent = x; box.append(sp); }
    li.append(t, box); ol.append(li);
  }
}

const ERR = {
  url:'URLが使えません。期限切れか、まちがいの可能性があります。',
  many:'アクセスが多すぎるため、少し待ってから更新します。',
  big:'記録が多すぎて読み込めません。取得期間の短いURLに替えてください。',
  server:'ぴよログ側で一時的なエラーが起きています。',
  net:'通信できません。Wi-Fiを確認してください。',
  format:'ぴよログのデータの形が変わったため、読み込めません。'
};
function renderStatus(now){
  setText($('status'), s.demo ? '見本を表示中' : s.okAt ? '最終更新 ' + hm(s.okAt) : s.error ? 'まだ更新できていません' : '読み込み中');
  const needUrl = s.error === 'url' || s.error === 'big';
  const show = s.demo || !!(s.error && (needUrl || !s.okAt || now - s.okAt > STALE));
  $('banner').hidden = !show; $('dash').classList.toggle('alert', show);
  if (!show) return;
  setText($('bannerText'), s.demo ? 'これは見本です。本当の記録ではありません。' : ERR[s.error] + (s.okAt ? '表示は ' + hmDay(s.okAt, now) + ' 時点の記録です。' : ''));
  setText($('bannerBtn'), s.demo ? '設定にもどる' : needUrl ? 'URLを替える' : '今すぐ更新');
}

/* ---------- 取得 ---------- */
function parse(j){
  if (!j || j.schema_version !== 1 || !Array.isArray(j.records)) throw 'format';
  const rs = j.records.filter(r => r && typeof r.type === 'string' && typeof r.datetime === 'string')
    .map(r => ({...r, t: Date.parse(r.datetime)})).filter(r => !isNaN(r.t)).sort((a, b) => a.t - b.t);
  const h = j.range ? Math.round((Date.parse(j.range.to) - Date.parse(j.range.from)) / 3600000) : 24;
  return {rs, h: h > 0 ? h : 24};
}

async function load(){
  if (!s.url || s.demo || s.busy) return;
  clearTimeout(s.timer);
  const token = ++s.token, ac = new AbortController(), to = setTimeout(() => ac.abort(), 20000);
  s.busy = true; s.tried = Date.now();
  let err = null, got = null;
  try {
    const r = await fetch(s.url, {signal: ac.signal, cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer'});
    if (!r.ok) throw r.status === 404 ? 'url' : r.status === 429 ? 'many' : r.status === 413 ? 'big' : 'server';
    let j; try { j = await r.json(); } catch (e) { throw ac.signal.aborted ? 'net' : 'format'; }
    got = parse(j);
  } catch (e) { err = typeof e === 'string' ? e : 'net'; }
  clearTimeout(to);
  if (token !== s.token) return;            // 途中でURLが変わった
  s.busy = false; s.error = err;
  if (got){ s.records = got.rs; s.rangeHours = got.h; s.okAt = Date.now(); s.fails = 0; }
  else s.fails++;
  // 通信エラーは60秒ごと。ぴよログ側のエラーは、仕様どおり間隔をのばす
  const wait = err && err !== 'net' ? Math.min(MAX_WAIT, INTERVAL * 2 ** Math.min(s.fails - 1, 3)) + Math.random() * 10000 : INTERVAL;
  s.timer = setTimeout(load, wait);
  render();
}
function reset(){
  clearTimeout(s.timer); s.token++; s.busy = false;
  Object.assign(s, {records:null, okAt:0, error:null, fails:0, logKey:'', demo:false, tried:0});
}

/* ---------- 画面の切り替え ---------- */
const URL_RE = /https:\/\/feed\.piyolog\.com\/v1\/feed\/(24h|3d|7d|28d)\/[A-Za-z0-9._~-]+\/[A-Za-z0-9._~-]+/;
function view(){
  const dash = s.demo || (s.url && !s.settings);
  $('dash').hidden = !dash; $('setup').hidden = !!dash;
  if (!dash){
    const has = !!s.url;
    setText($('setupTitle'), has ? '設定' : 'はじめの設定');
    setText($('formTitle'), has ? 'URLを変更する' : 'URLを貼り付ける');
    $('closeBtn').hidden = !has; $('current').hidden = !has; $('demoBtn').hidden = has;
    if (has) setText($('curPeriod'), {'24h':'24時間','3d':'3日','7d':'7日','28d':'28日'}[URL_RE.exec(s.url)[1]]);
    disarm(); $('urlInput').value = ''; $('urlErr').hidden = true; scrollTo(0, 0);
  }
  render(); wake();
}
let armed = 0;
function disarm(){ clearTimeout(armed); armed = 0; setText($('delBtn'), 'URLを削除する'); }

$('urlForm').addEventListener('submit', e => {
  e.preventDefault();
  const m = URL_RE.exec($('urlInput').value.trim());
  if (!m){
    setText($('urlErr'), $('urlInput').value.trim() ? 'ぴよログのURLではないようです。「https://feed.piyolog.com/」から最後まで、全部コピーできているか確認してください。' : 'URLを貼り付けてください。');
    $('urlErr').hidden = false; return;
  }
  if (!store.set(KEY_URL, m[0])){
    setText($('urlErr'), 'このブラウザでは保存できません。プライベートモードをやめて、もう一度開いてください。');
    $('urlErr').hidden = false; return;
  }
  try { navigator.storage.persist(); } catch { /* 対応していないブラウザ */ }
  reset(); s.url = m[0]; s.settings = false; view(); load();
});
$('delBtn').addEventListener('click', () => {
  if (!armed){ setText($('delBtn'), '本当に削除する（もう一度押す）'); armed = setTimeout(disarm, 5000); return; }
  store.del(KEY_URL); reset(); s.url = ''; s.settings = false; view();
});
$('setBtn').addEventListener('click', () => { if (s.demo) reset(); s.settings = true; view(); });
$('closeBtn').addEventListener('click', () => { s.settings = false; view(); });
$('bannerBtn').addEventListener('click', () => {
  if (s.demo){ reset(); view(); }
  else if (s.error === 'url' || s.error === 'big'){ s.settings = true; view(); }
  else if (Date.now() - s.tried > 5000) load();
});
function setTheme(t){ s.theme = t; store.set(KEY_THEME, t); render(); }
$('themeBtn').addEventListener('click', () => setTheme({auto:'light', light:'dark', dark:'auto'}[s.theme]));
document.querySelectorAll('[data-theme-set]').forEach(b => b.addEventListener('click', () => setTheme(b.dataset.themeSet)));

$('demoBtn').addEventListener('click', () => {
  reset(); s.demo = true;
  const n = Date.now(), r = (m, type, x) => ({t: n - m * 60000, type, ...x}), ml = v => ({value:{value:v, unit:'ml'}});
  s.records = [r(700,'Sleep'), r(560,'WakeUp'), r(550,'Formula',ml(120)), r(545,'Pee'), r(410,'BreastFeeding',{leftTime:420, rightTime:360}), r(400,'Poop',{details:{amount:'normal', hardness:'soft', color:'yellow'}}),
    r(330,'Sleep'), r(250,'WakeUp'), r(240,'Formula',ml(140)), r(180,'Bath'), r(135,'BreastFeeding',{leftTime:300, rightTime:240}), r(85,'Formula',ml(140)), r(48,'Pee'), r(25,'Sleep')];
  view();
});

/* ---------- つけっぱなし用 ---------- */
let lock = null;
async function wake(){
  if (lock || $('dash').hidden || document.hidden || !navigator.wakeLock) return;
  try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch { lock = null; }
}
document.addEventListener('click', wake);
document.addEventListener('visibilitychange', () => { if (document.hidden) return; wake(); render(); if (Date.now() - s.tried >= INTERVAL) load(); });
addEventListener('online', () => { if (s.error === 'net') load(); });
// 記録をスクロールしたまま放置したら、いちばん新しい記録にもどす
let back = 0;
$('log').addEventListener('scroll', () => { clearTimeout(back); back = setTimeout(() => { $('log').scrollTop = 0; }, 60000); }, {passive:true});

const saved = store.get(KEY_URL);
if (saved && URL_RE.test(saved)) s.url = URL_RE.exec(saved)[0];
view(); load();
setInterval(render, 1000);
