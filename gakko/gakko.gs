/**
 * 学校ミニ 専用のGoogleのしくみ（ニッチボードとは別もの）
 *
 * 使い方（くわしくは学校ミニの ⚙ →「つなぐ」）
 *  1. script.google.com で新しいプロジェクトを作り、このコードを全部貼り付けて保存
 *  2. 上の関数の欄で「setup」を選んで ▶実行 →「許可」（カレンダー・ドライブを使う許可）
 *  3. デプロイ → 新しいデプロイ → 種類「ウェブアプリ」
 *     次のユーザーとして実行：自分 / アクセスできるユーザー：全員
 *  4. 出てきた「ウェブアプリのURL」を学校ミニの ⚙ に貼って「つなぐ」
 *
 * このコードはあなたのGoogleアカウントの中だけで動きます。
 * 下の合言葉を知っている端末（＝あなたの学校ミニ）しか使えません。
 */
const KEY = '__KEY__';
const VERSION = 2;

/* ===================== 入口 ===================== */
function doGet() { return out({ ok: true, app: 'gakko', version: VERSION, msg: '学校ミニのしくみは動いています' }); }

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: 'bad request' }); }
  if (!req || req.token !== KEY) return out({ ok: false, error: '合言葉がちがいます' });
  try {
    ensureTrigger();
    return out(Object.assign({ ok: true }, route(req)));
  } catch (err) {
    return out({ ok: false, error: errMsg(err) });
  }
}

function route(req) {
  switch (req.action) {
    case 'ping': return { app: 'gakko', version: VERSION, cfg: cfgFlags() };
    case 'setConfig': setConfig(req.cfg || {}); return { cfg: cfgFlags() };
    case 'state': {
      const d = load();
      if (req.v && req.v === d.v) return { unchanged: true, v: d.v };
      return { v: d.v, tasks: d.tasks, done: d.done, cfg: cfgFlags() };
    }
    case 'schoolCal': return { events: schoolEvents(req.days || 28), cals: schoolCals() };
    case 'schoolDone': {
      const r = schoolDone(String(req.id || ''), +req.start, !!req.done);
      // おわったもの：チェックした日時とタイトルを残す（はずしたら消す）
      return edit(function (d) {
        d.done = d.done.filter(function (x) { return !(x.id === r.id && x.start === r.start); });
        if (req.done) d.done.unshift({ id: r.id, start: r.start, allDay: r.allDay, title: r.title, ts: Date.now() });
        if (d.done.length > 500) d.done = d.done.slice(0, 500);
      });
    }
    case 'schoolMark': markSchool(); return {};
    case 'timetable': return { tt: timetable() };
    case 'taskAdd': return edit(function (d) { addTask(d, req.text, req.due, req.by); });
    case 'taskDone': return edit(function (d) { d.tasks.forEach(function (t) { if (t.id === req.id) { t.done = !!req.done; t.doneTs = Date.now(); } }); });
    case 'taskDel': return edit(function (d) { d.tasks = d.tasks.filter(function (t) { return t.id !== req.id; }); });
    case 'taskClear': return edit(function (d) { d.tasks = d.tasks.filter(function (t) { return !t.done; }); });
    default: throw new Error('知らない命令です：' + req.action);
  }
}

/* ===================== 最初に1回だけ ▶実行 ===================== */
// カレンダー・ドライブを使う許可を出して、15分ごとのしごとを用意する
function setup() {
  props().deleteProperty('trig'); ensureTrigger();
  Logger.log('カレンダー：' + CalendarApp.getAllCalendars().length + '個見えます');
  Logger.log('時間割：' + (timetable() ? '見つかりました' : 'timetable-widget.json が見つかりません'));
  Logger.log('準備できました。つぎは「デプロイ」→「新しいデプロイ」です');
}

/* ===================== 道具 ===================== */
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function errMsg(err) { return String((err && err.message) || err); }
function props() { return PropertiesService.getScriptProperties(); }
function prop(k) { return props().getProperty('c_' + k) || ''; }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function fmt(d, f) { return Utilities.formatDate(d, 'Asia/Tokyo', f); }

const CFG_KEYS = ['school_cals'];
function setConfig(c) {
  const pr = props();
  CFG_KEYS.forEach(function (k) {
    if (c[k] === undefined || c[k] === null) return;
    const v = String(c[k]).trim();
    if (v) pr.setProperty('c_' + k, v); else pr.deleteProperty('c_' + k);
  });
}
function cfgFlags() { return { school_cals: schoolCals() }; }

/* ===================== データ（タスク） ===================== */
function blank() { return { v: 1, tasks: [], done: [] }; }
function load() {
  const cache = CacheService.getScriptCache();
  const c = cache.get('data');
  if (c) { try { return JSON.parse(c); } catch (e) {} }
  const all = props().getProperties();
  const n = +(all.d_n || 0);
  let s = '';
  for (let i = 0; i < n; i++) s += all['d_' + i] || '';
  let d;
  try { d = s ? JSON.parse(s) : blank(); } catch (e) { d = blank(); }
  const b = blank(); for (const k in b) if (d[k] === undefined) d[k] = b[k];
  try { cache.put('data', JSON.stringify(d), 600); } catch (e) {}
  return d;
}
function save(d) {
  d.v = (d.v || 0) + 1;
  const s = JSON.stringify(d);
  const pr = props();
  const old = +(pr.getProperty('d_n') || 0);
  const parts = {}; let n = 0;
  for (let i = 0; i < s.length; i += 2500) parts['d_' + (n++)] = s.slice(i, i + 2500);
  parts.d_n = String(n);
  pr.setProperties(parts);
  for (let i = n; i < old; i++) pr.deleteProperty('d_' + i);
  try { CacheService.getScriptCache().put('data', s, 600); } catch (e) {}
}
function edit(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    CacheService.getScriptCache().remove('data');
    const d = load(); fn(d); save(d);
    return { v: d.v, tasks: d.tasks, done: d.done };
  } finally { lock.releaseLock(); }
}

/* ===================== 15分ごとのしごと（八幡小の予定に 🔲／⚠️） ===================== */
function ensureTrigger() {
  if (props().getProperty('trig') === '1') return;
  const has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'markSchool'; });
  if (!has) ScriptApp.newTrigger('markSchool').timeBased().everyMinutes(15).create();
  props().setProperty('trig', '1');
}

/* ===================== 予定・時間割・タスク ===================== */
// 表示するカレンダー：名前に含まれる文字（name）と、画面での呼び名（label）
function schoolCals() {
  try { const a = JSON.parse(prop('school_cals')); if (a && a.length) return a; } catch (e) {}
  return [{ name: '八幡小', label: '八幡小' }];
}
// 時間割：Googleドライブの「timetable-widget.json」（iPhoneウィジェット用と同じもの）を読む
function timetable() {
  const ca = CacheService.getScriptCache(), hit = ca.get('tt');
  if (hit) return JSON.parse(hit);
  const it = DriveApp.getFilesByName('timetable-widget.json');
  let f = null;
  while (it.hasNext()) { const x = it.next(); if (x.isTrashed()) continue; if (!f || x.getLastUpdated() > f.getLastUpdated()) f = x; }
  if (!f) return null;
  const j = JSON.parse(f.getBlob().getDataAsString('UTF-8'));
  try { ca.put('tt', JSON.stringify(j), 600); } catch (e) {}
  return j;
}
// GASの画面で一度だけ ▶実行 して「許可」を押す（ドライブを読む許可）
function timetableTest() { Logger.log(JSON.stringify(timetable())); }
function calsFor(name) {
  const k = String(name || '').toUpperCase(); if (!k) return [];
  return CalendarApp.getAllCalendars().filter(function (c) { return c.getName().toUpperCase().indexOf(k) >= 0; });
}
function schoolEvents(days) {
  const s = new Date(); s.setHours(0, 0, 0, 0);
  const e = new Date(s.getTime() + Math.min(days, 120) * 864e5);
  const res = [], seen = {};
  schoolCals().forEach(function (sc, gi) {
    calsFor(sc.name).forEach(function (c) {
      let evs; try { evs = c.getEvents(s, e); } catch (err) { return; }
      evs.forEach(function (ev) {
        const k = gi + '|' + ev.getId() + '|' + ev.getStartTime().getTime(); if (seen[k]) return; seen[k] = 1;
        const sp = splitMark(ev.getTitle());
        res.push({ title: sp.title, st: gi === 0 ? (sp.mark === MARK_DONE ? 'done' : (sp.mark === MARK_LATE || ev.getEndTime().getTime() < Date.now() ? 'past' : 'todo')) : '',
          id: ev.getId(), start: ev.getStartTime().getTime(), end: ev.getEndTime().getTime(), allDay: ev.isAllDayEvent(),
          g: gi, cal: c.getName(), where: ev.getLocation() || '' });
      });
    });
  });
  res.sort(function (a, b) { return a.start - b.start || a.g - b.g; });
  return res.slice(0, 300);
}
function addTask(d, text, due, by) {
  const t = String(text || '').trim(); if (!t) throw new Error('タスクが空です');
  d.tasks.unshift({ id: uid(), text: t.slice(0, 200), due: /^\d{4}-\d{2}-\d{2}$/.test(due || '') ? due : '', ts: Date.now(), by: by || '', done: false });
  if (d.tasks.length > 200) d.tasks = d.tasks.slice(0, 200);
}
/* ----- 八幡小の予定：タイトルの先頭に状態の絵文字を1個だけ（Muse と共通のルール） -----
   🔲 まだ ／ ⚠️ 時間は過ぎたが終わった確認がまだ ／ ✅ 終わった
   ・✅ にするのは、学校ミニでチェックした時（と、Muse で本人が「終わった」と答えた時）だけ。時間が過ぎただけでは ✅ にしない
   ・記録は Google カレンダーのタイトルだけ。付け替えは先頭の絵文字1個だけを置きかえる
   ・自動で付け替えるのは、きょう以降の予定だけ（過去の予定はさわらない） */
const MARK_TODO = '🔲', MARK_LATE = '⚠️', MARK_DONE = '✅';
const MARK_RE = /^(?:\s*(?:🔲|⚠️|⚠|✅|⬜|⌛)\uFE0F?)+\s*/; // 古い ⬜・⌛ や、重なってしまったものもまとめて読む
function splitMark(t) {
  t = String(t || '');
  const m = t.match(MARK_RE);
  if (!m) return { mark: '', title: t };
  const first = m[0].trim().charAt(0) === '✅' ? MARK_DONE : (m[0].trim().indexOf('⚠') === 0 || m[0].trim().indexOf('⌛') === 0 ? MARK_LATE : MARK_TODO);
  return { mark: first, title: t.slice(m[0].length) };
}
function withMark(mark, t) { return mark + ' ' + splitMark(t).title; }
function schoolCalList() { const sc = schoolCals()[0]; return sc ? calsFor(sc.name) : []; }
function todayStart() { return Utilities.parseDate(fmt(new Date(), 'yyyy-MM-dd') + ' 00:00', 'Asia/Tokyo', 'yyyy-MM-dd HH:mm'); }
function markSchool() {
  const now = Date.now(), s = todayStart(), e = new Date(s.getTime() + 180 * 864e5);
  schoolCalList().forEach(function (c) {
    let evs; try { evs = c.getEvents(s, e); } catch (err) { return; }
    evs.forEach(function (ev) {
      if (ev.getStartTime().getTime() < s.getTime()) return; // きのう以前に始まったものはさわらない
      const old = ev.getTitle(), sp = splitMark(old);
      const want = sp.mark === MARK_DONE ? MARK_DONE : (ev.getEndTime().getTime() < now ? MARK_LATE : MARK_TODO);
      const nt = want + ' ' + sp.title;
      if (nt === old) return;
      try { ev.setTitle(nt); } catch (err) { /* 書きこめないカレンダー */ }
    });
  });
}
// 学校ミニでチェックしたら ✅、はずしたら 🔲 か ⚠️ に戻す（すぐタイトルに書く）
function schoolDone(id, start, done) {
  if (!id) throw new Error('予定がわかりません');
  const day = new Date(start || Date.now()), s = new Date(day.getTime() - 864e5), e = new Date(day.getTime() + 2 * 864e5);
  const list = schoolCalList();
  for (let i = 0; i < list.length; i++) {
    let evs; try { evs = list[i].getEvents(s, e); } catch (err) { continue; }
    const ev = evs.filter(function (x) { return x.getId() === id && (!start || x.getStartTime().getTime() === start); })[0] || evs.filter(function (x) { return x.getId() === id; })[0];
    if (!ev) continue;
    const mk = done ? MARK_DONE : (ev.getEndTime().getTime() < Date.now() ? MARK_LATE : MARK_TODO);
    try { ev.setTitle(withMark(mk, ev.getTitle())); } catch (err) { throw new Error('このカレンダーには書きこめません（見るだけの共有かもしれません）'); }
    return { id: id, start: ev.getStartTime().getTime(), allDay: ev.isAllDayEvent(), title: splitMark(ev.getTitle()).title };
  }
  throw new Error('予定が見つかりませんでした');
}
