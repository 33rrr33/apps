/**
 * 学校ミニ 専用のGoogleのしくみ（ニッチボードとは別もの）
 *
 * 使い方（くわしくは学校ミニの ⚙ →「つなぐ」）
 *  1. script.google.com で新しいプロジェクトを作り、このコードを全部貼り付けて保存
 *  2. 上の関数の欄で「setup」を選んで ▶実行 →「許可」（カレンダー・ドライブ・AIを使う許可）
 *  3. デプロイ → 新しいデプロイ → 種類「ウェブアプリ」
 *     次のユーザーとして実行：自分 / アクセスできるユーザー：全員
 *  4. 出てきた「ウェブアプリのURL」を学校ミニの ⚙ に貼って「つなぐ」
 *
 * このコードはあなたのGoogleアカウントの中だけで動きます。
 * 下の合言葉を知っている端末（＝あなたの学校ミニ）しか使えません。
 */
const KEY = '__KEY__';
const VERSION = 1;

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
      return { v: d.v, tasks: d.tasks, cfg: cfgFlags() };
    }
    case 'schoolCal': return { events: schoolEvents(req.days || 28), cals: schoolCals() };
    case 'schoolRead': return schoolRead(req);
    case 'schoolDone': return { ok2: schoolDone(String(req.id || ''), +req.start, !!req.done) };
    case 'schoolMark': markSchool(); return {};
    case 'schoolApply': return schoolApply(req.events || [], req.tasks || [], req.by || '学校ミニ');
    case 'timetable': return { tt: timetable() };
    case 'taskAdd': return edit(function (d) { addTask(d, req.text, req.due, req.by); });
    case 'taskDone': return edit(function (d) { d.tasks.forEach(function (t) { if (t.id === req.id) { t.done = !!req.done; t.doneTs = Date.now(); } }); });
    case 'taskDel': return edit(function (d) { d.tasks = d.tasks.filter(function (t) { return t.id !== req.id; }); });
    case 'taskClear': return edit(function (d) { d.tasks = d.tasks.filter(function (t) { return !t.done; }); });
    default: throw new Error('知らない命令です：' + req.action);
  }
}

/* ===================== 最初に1回だけ ▶実行 ===================== */
// カレンダー・ドライブ・AI（ネット）を使う許可を出して、15分ごとのしごとを用意する
function setup() {
  props().deleteProperty('trig'); ensureTrigger();
  Logger.log('カレンダー：' + CalendarApp.getAllCalendars().length + '個見えます');
  Logger.log('時間割：' + (timetable() ? '見つかりました' : 'timetable-widget.json が見つかりません'));
  try { UrlFetchApp.fetch('https://www.google.com', { muteHttpExceptions: true }); } catch (e) {}
  Logger.log('準備できました。つぎは「デプロイ」→「新しいデプロイ」です');
}

/* ===================== 道具 ===================== */
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function errMsg(err) { return String((err && err.message) || err); }
function props() { return PropertiesService.getScriptProperties(); }
function prop(k) { return props().getProperty('c_' + k) || ''; }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function fmt(d, f) { return Utilities.formatDate(d, 'Asia/Tokyo', f); }

const CFG_KEYS = ['gemini_key', 'gemini_model', 'school_cals'];
function setConfig(c) {
  const pr = props();
  CFG_KEYS.forEach(function (k) {
    if (c[k] === undefined || c[k] === null) return;
    const v = String(c[k]).trim();
    if (v) pr.setProperty('c_' + k, v); else pr.deleteProperty('c_' + k);
  });
}
function cfgFlags() { return { ai: !!prop('gemini_key'), gemini_model: prop('gemini_model'), school_cals: schoolCals() }; }

/* ===================== データ（タスク） ===================== */
function blank() { return { v: 1, tasks: [] }; }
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
    return { v: d.v, tasks: d.tasks };
  } finally { lock.releaseLock(); }
}

/* ===================== 15分ごとのしごと（八幡小の予定に 🔲／⚠️） ===================== */
function ensureTrigger() {
  if (props().getProperty('trig') === '1') return;
  const has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'markSchool'; });
  if (!has) ScriptApp.newTrigger('markSchool').timeBased().everyMinutes(15).create();
  props().setProperty('trig', '1');
}

/* ===================== AI（Gemini） ===================== */
function gemini(key, model, sys, promptText, schema, extraParts) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(key);
  const body = { systemInstruction: { parts: [{ text: sys }] }, contents: [{ role: 'user', parts: (extraParts || []).concat([{ text: promptText }]) }],
    generationConfig: { temperature: 0.3, responseMimeType: 'application/json', responseSchema: schema } };
  let res;
  for (let i = 0; i < 3; i++) {
    res = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true });
    const c = res.getResponseCode();
    if (c === 200) break;
    if (c === 429 || c >= 500) { Utilities.sleep(2000 * (i + 1)); continue; }
    throw new Error('AIエラー ' + c + '（モデル名やキーを確認してください）');
  }
  if (res.getResponseCode() !== 200) throw new Error('AIが混んでいます。少ししてからもう一度');
  const j = JSON.parse(res.getContentText());
  const txt = j.candidates[0].content.parts.filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ''; }).join('');
  return JSON.parse(txt.replace(/^```(?:json)?\s*|\s*```$/g, ''));
}

/* ===================== 予定・時間割・タスク ===================== */
// 表示するカレンダー：名前に含まれる文字（name）と、画面での呼び名（label）
function schoolCals() {
  try { const a = JSON.parse(prop('school_cals')); if (a && a.length) return a; } catch (e) {}
  return [{ name: '八幡小', label: '八幡小' }, { name: '候補', label: '候補' }, { name: 'RK', label: 'R' }];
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
// 写真・録音・文字を読んで「予定」と「タスク」に分ける（まだ入れない。画面で確かめてから schoolApply）
function schoolRead(req) {
  const key = prop('gemini_key'); if (!key) throw new Error('AIの鍵（Gemini APIキー）が設定されていません（学校ミニの ⚙ で設定）');
  const cals = schoolCals();
  const labels = cals.map(function (c) { return c.label; });
  const parts = [];
  (req.files || []).forEach(function (f) { if (f && f.data) parts.push({ inline_data: { mime_type: String(f.mime || 'image/jpeg'), data: String(f.data) } }); });
  const text = String(req.text || '').trim();
  if (!parts.length && !text) throw new Error('写真・音声・文字のどれかを入れてください');
  const now = new Date();
  const d = load();
  const open = d.tasks.filter(function (t) { return !t.done; }).slice(0, 30).map(function (t) { return '・' + t.text; }).join('\n');
  const sys = [
    'あなたは小学校の先生の秘書です。写真（行事予定表・プリント・板書・メモなど）、録音、文字から、「予定」と「タスク（やること）」を取り出して振り分けます。',
    'きょうは ' + fmt(now, 'yyyy年M月d日(E) HH:mm') + '（日本時間）。年が書いていない日付は、きょう以降で一番近い日にします（学年は4月はじまり。1〜3月は来年のことが多い）。',
    '予定 = 日時が決まっている出来事（行事、会議、出張、懇談、授業参観など）。タスク = 自分がやること（提出、準備、作成、連絡、購入、確認など）。締め切りのあるやることはタスクにして due に締め切り日。',
    'カレンダー（cal）は次から選ぶ：',
    cals.map(function (c, i) { return '・「' + c.label + '」' + (i === 0 ? '：学校の行事予定（学校全体の行事・学年行事）' : i === 1 ? '：まだ決まっていない予定・候補・仮の予定・「〜かも」' : '：R本人の予定（個人の用事・出張・会議など）'); }).join('\n'),
    'どれか迷うとき、はっきりしないときは cal を空文字にします（あとで本人に聞きます）。',
    'title は短く（例「運動会」「学年会」）。時刻がなければ start と end は空文字（終日）。複数日の行事は日ごとに分けず、最初の日にして title に「〜M/D」を付ける。',
    '録音のときは transcript に文字起こし。写真のときは transcript は空でよい。',
    'すでにある未完了タスク（同じものは入れない）：\n' + (open || 'なし'),
    'say には本人への一言（何を見つけたか、聞きたいこと）を短く日本語で。'
  ].join('\n');
  const schema = { type: 'object', properties: {
    transcript: { type: 'string' }, say: { type: 'string' },
    events: { type: 'array', items: { type: 'object', properties: {
      title: { type: 'string' }, date: { type: 'string', description: 'YYYY-MM-DD' }, start: { type: 'string', description: 'HH:mm か空' },
      end: { type: 'string', description: 'HH:mm か空' }, where: { type: 'string' }, cal: { type: 'string', enum: labels.concat(['']) } },
      required: ['title', 'date', 'start', 'end', 'cal'] } },
    tasks: { type: 'array', items: { type: 'object', properties: { text: { type: 'string' }, due: { type: 'string', description: 'YYYY-MM-DD か空' } }, required: ['text', 'due'] } }
  }, required: ['transcript', 'say', 'events', 'tasks'] };
  const o = gemini(key, prop('gemini_model') || 'gemini-3.6-flash', sys, text ? 'メモ・話した内容：' + text : 'この内容から予定とタスクを取り出してください。', schema, parts);
  return { read: o, labels: labels };
}
function schoolApply(events, tasks, by) {
  const cals = schoolCals(), done = [], errs = [];
  events.forEach(function (ev) {
    const title = String(ev.title || '').trim(), date = String(ev.date || '');
    if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const sc = cals.filter(function (c) { return c.label === ev.cal; })[0];
    if (!sc) { errs.push('「' + title + '」入れるカレンダーが決まっていません'); return; }
    const list = calsFor(sc.name);
    const own = list.filter(function (c) { try { return c.isOwnedByMe(); } catch (e) { return false; } });
    const order = own.concat(list.filter(function (c) { return own.indexOf(c) < 0; }));
    if (!order.length) { errs.push('「' + sc.name + '」という名前のカレンダーが見つかりません'); return; }
    const day = Utilities.parseDate(date + ' 00:00', 'Asia/Tokyo', 'yyyy-MM-dd HH:mm');
    let ok = false, dup = false, lastErr = '';
    for (let i = 0; i < order.length && !ok; i++) {
      const c = order[i];
      try {
        if (c.getEventsForDay(day).some(function (x) { return splitMark(x.getTitle()).title === title; })) { dup = true; ok = true; break; }
        const mk = (sc === cals[0]) ? MARK_TODO + ' ' : '';
        if (ev.start) {
          const st = Utilities.parseDate(date + ' ' + ev.start, 'Asia/Tokyo', 'yyyy-MM-dd HH:mm');
          let en = ev.end ? Utilities.parseDate(date + ' ' + ev.end, 'Asia/Tokyo', 'yyyy-MM-dd HH:mm') : new Date(st.getTime() + 3600e3);
          if (en <= st) en = new Date(st.getTime() + 3600e3);
          c.createEvent(mk + title, st, en, ev.where ? { location: String(ev.where) } : {});
        } else c.createAllDayEvent(mk + title, day);
        ok = true;
      } catch (e) { lastErr = errMsg(e); }
    }
    const when = fmt(day, 'M/d(E)') + (ev.start ? ' ' + ev.start : '');
    if (dup) done.push('（もう入っていました）' + when + '「' + title + '」');
    else if (ok) done.push('📅 ' + sc.label + '　' + when + '「' + title + '」');
    else errs.push('「' + title + '」を「' + sc.label + '」に入れられませんでした（書きこめないカレンダーかもしれません）');
  });
  let r = null;
  const tk = tasks.filter(function (t) { return String(t.text || '').trim(); });
  if (tk.length) r = edit(function (d) { tk.slice().reverse().forEach(function (t) { addTask(d, t.text, t.due, by); done.push('✅ タスク「' + String(t.text).trim() + '」' + (t.due ? '（' + t.due.slice(5).replace('-', '/') + 'まで）' : '')); }); });
  return Object.assign({ done: done, errors: errs }, r || {});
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
    return true;
  }
  throw new Error('予定が見つかりませんでした');
}
