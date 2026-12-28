/**
 * ニッチボード × Google・LINE・SwitchBot・AI 連携
 *
 * 使い方（くわしくはボードの ⚙ →「つなぐ」）
 *  1. script.google.com で新しいプロジェクトを作り、このコードを全部貼り付けて保存
 *  2. デプロイ → 新しいデプロイ → 種類「ウェブアプリ」
 *     次のユーザーとして実行：自分 / アクセスできるユーザー：全員
 *  3. 出てきた「ウェブアプリのURL」をボードに貼る
 *
 * このコードはあなたのGoogleアカウントの中だけで動きます。
 * 下の合言葉を知っているもの（＝あなたのボード・iPhone・LINE公式アカウント）しか使えません。
 * LINE・SwitchBot・AIの鍵は、このコードには書かず、ボードから送って
 * Googleの中（スクリプト プロパティ）にしまいます。
 */
const KEY = '__KEY__';
const VERSION = 15;
const MAX_MSGS = 80;

/* ===================== 入口 ===================== */
function doGet(e) {
  const p = (e && e.parameter) || {};
  // iPhoneのショートカットが、自分あてのアラームを取りにくる
  if (p.a === 'alarms') {
    if (p.k !== KEY) return ContentService.createTextOutput('');
    return ContentService.createTextOutput(iphoneAlarms(String(p.who || '')));
  }
  return out({ ok: true, app: 'niche', version: VERSION, msg: 'ニッチボードの連携は動いています' });
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: 'bad request' }); }

  // LINE からの通知（Webhook URL の最後に ?k=合言葉 を付けてもらう）
  if (p.k !== undefined || (req && req.destination !== undefined && req.events)) {
    if (p.k !== KEY) return out({ ok: false });
    try { lineWebhook(req); } catch (err) { console.error(err); }
    return out({ ok: true });
  }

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
    case 'ping': return { version: VERSION, cfg: cfgFlags() };
    case 'setConfig': setConfig(req.cfg || {}); return { cfg: cfgFlags() };
    case 'state': {
      const d = load();
      if (req.v && req.v === d.v) return { unchanged: true, v: d.v };
      return { v: d.v, msgs: d.msgs, memos: d.memos, rems: d.rems, ac: d.ac, tasks: d.tasks, cfg: cfgFlags() };
    }
    case 'calendar': return { events: listEvents(req.days || 7) };
    // ---- 学校ミニ ----
    case 'schoolCal': return { events: schoolEvents(req.days || 21), cals: schoolCals() };
    case 'schoolRead': return schoolRead(req);
    case 'schoolDone': return { ok2: schoolDone(String(req.id || ''), +req.start, !!req.done) };
    case 'schoolMark': markSchool(); return {};
    case 'timetable': return { tt: timetable() };
    case 'schoolApply': return schoolApply(req.events || [], req.tasks || [], req.by || '学校ミニ');
    case 'taskAdd': return edit(function (d) { addTask(d, req.text, req.due, req.by); });
    case 'taskDone': return edit(function (d) { d.tasks.forEach(function (t) { if (t.id === req.id) { t.done = !!req.done; t.doneTs = Date.now(); } }); });
    case 'taskDel': return edit(function (d) { d.tasks = d.tasks.filter(function (t) { return t.id !== req.id; }); });
    case 'taskClear': return edit(function (d) { d.tasks = d.tasks.filter(function (t) { return !t.done; }); });
    case 'room': return { room: roomStatus() };
    case 'sbDevices': return sbDevices();
    case 'hideMsg': return edit(function (d) { d.msgs.forEach(function (m) { if (m.id === req.id) m.hidden = !!req.hidden; }); });
    case 'memoAdd': { const r = edit(function (d) { addMemo(d, req.text, req.by); }); syncLine('📝 メモ：' + String(req.text || '').trim() + byTag(req.by)); return r; }
    case 'memoDel': return edit(function (d) { d.memos = d.memos.filter(function (m) { return m.id !== req.id; }); });
    case 'memoDone': return edit(function (d) { d.memos.forEach(function (m) { if (m.id === req.id) m.done = !!req.done; }); });
    case 'remAdd': { const r = edit(function (d) { addRem(d, req.title, +req.at, req.repeat, false, req.by, req.who); });
      syncLine('⏰ アラーム：' + fmt(new Date(+req.at), 'M/d(E) H:mm') + ' ' + String(req.title || '').trim() + whoTag(req.who) + byTag(req.by)); return r; }
    case 'remDel': return edit(function (d) { d.rems = d.rems.filter(function (r) { return r.id !== req.id; }); });
    case 'say': {
      const t = String(req.text || '').trim(); if (!t) throw new Error('ことばが空です');
      linePush('🏠 ' + t);
      return edit(function (d) { pushMsg(d, { id: 'b' + Date.now(), ts: Date.now(), name: 'ボード', self: true, text: t }); });
    }
    case 'ac': return { ac: acSet(req) };
    case 'bath': sbCommand(prop('bot_id'), 'press', 'default'); notify('🛁 お風呂のお湯はりを始めました'); return {};
    case 'video': {
      const url = prop('video_url'); if (!url) throw new Error('ビデオ通話のURLが設定されていません');
      linePush('📹 ビデオ通話に入ってください\n' + url);
      return { url: url };
    }
    case 'suggest': return suggest(req.context || '', req.skip || [], !!req.force);
    case 'transcribe': return { text: transcribe(String(req.mime || 'audio/wav'), String(req.data || '')) };
    case 'eventAdd': addEvent(String(req.title || ''), req.date, req.time || '', 60);
      syncLine('📅 予定を追加：' + req.date + (req.time ? ' ' + req.time : '') + ' ' + String(req.title || '') + byTag(req.by)); return {};
    case 'ai': return aiRun(String(req.text || ''), req.context || '', req.by || 'ボード', false);
    default: throw new Error('unknown action');
  }
}

/* ===================== 小物 ===================== */
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function errMsg(err) { return String((err && err.message) || err); }
function props() { return PropertiesService.getScriptProperties(); }
function prop(k) { return props().getProperty('c_' + k) || ''; }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function tz() { return Session.getScriptTimeZone() || 'Asia/Tokyo'; }
function fmt(d, f) { return Utilities.formatDate(d, 'Asia/Tokyo', f); }

const CFG_KEYS = ['line_token', 'sb_token', 'sb_secret', 'gemini_key', 'gemini_model', 'ac_id', 'bot_id', 'hub_id',
  'cal_exclude', 'video_url', 'lat', 'lon', 'place', 'solar_url', 'garbage', 'morning', 'line_auto', 'line_sync', 'cal_star', 'members', 'school_cals'];
function setConfig(c) {
  const pr = props();
  CFG_KEYS.forEach(function (k) {
    if (c[k] === undefined || c[k] === null) return;
    const v = String(c[k]).trim();
    if (v) pr.setProperty('c_' + k, v); else pr.deleteProperty('c_' + k);
  });
}
function cfgFlags() {
  return {
    line: !!prop('line_token'), group: !!load().target, sb: !!(prop('sb_token') && prop('sb_secret')),
    ai: !!prop('gemini_key'), ac_id: prop('ac_id'), bot_id: prop('bot_id'), hub_id: prop('hub_id'),
    video_url: prop('video_url'), solar_url: prop('solar_url'), cal_exclude: prop('cal_exclude'),
    gemini_model: prop('gemini_model'), morning: morningTime(),
    line_auto: prop('line_auto') !== 'off', line_sync: prop('line_sync') === 'on', members: members(), school_cals: schoolCals()
  };
}

/* ===================== データ（スクリプト プロパティに分けてしまう） ===================== */
function blank() { return { v: 1, msgs: [], memos: [], rems: [], ac: { on: false, temp: 26, mode: 'cool', fan: 'auto', ts: 0 }, names: {}, target: '', tasks: [] }; }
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
    return { v: d.v, msgs: d.msgs, memos: d.memos, rems: d.rems, ac: d.ac, tasks: d.tasks };
  } finally { lock.releaseLock(); }
}
function pushMsg(d, m) { d.msgs.push(m); if (d.msgs.length > MAX_MSGS) d.msgs = d.msgs.slice(-MAX_MSGS); }
function addMemo(d, text, by) {
  const t = String(text || '').trim(); if (!t) throw new Error('メモが空です');
  d.memos.unshift({ id: uid(), text: t.slice(0, 200), ts: Date.now(), by: by || '', done: false });
  d.memos = d.memos.slice(0, 40);
}
function addRem(d, title, at, repeat, line, by, who) {
  const t = String(title || '').trim(); if (!t) throw new Error('名前が空です');
  if (!at || isNaN(at)) throw new Error('時刻がわかりません');
  d.rems.push({ id: uid(), title: t.slice(0, 80), at: at, repeat: repeat || 'none', line: !!line, by: by || '', who: who || 'ふたり', sent: {} });
  d.rems.sort(function (a, b) { return a.at - b.at; });
}

/* ===================== 毎分のしごと（アラームをLINEに送る） ===================== */
function ensureTrigger() {
  if (props().getProperty('trig') === '1') return;
  const has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'minuteTick'; });
  if (!has) ScriptApp.newTrigger('minuteTick').timeBased().everyMinutes(1).create();
  props().setProperty('trig', '1');
}
function minuteTick() {
  const now = Date.now();
  try { morningCheck(); } catch (e) { console.error(e); }
  // 八幡小の予定のタイトルに 🔲まだ／⚠️過ぎたが未確認 を付ける（15分ごと。✅は付けない）
  if (new Date().getMinutes() % 15 === 0) { try { markSchool(); } catch (e) { console.error(e); } }
  const d0 = load();
  if (!d0.rems.some(function (r) { return r.at <= now; })) return;
  const fired = [];
  edit(function (d) {
    d.rems = d.rems.filter(function (r) {
      if (r.at > now) return true;
      if (now - r.at < 30 * 60000) fired.push(r);
      if (r.repeat === 'daily' || r.repeat === 'weekdays') {
        let t = new Date(r.at);
        do { t = new Date(t.getTime() + 864e5); } while (t.getTime() <= now || (r.repeat === 'weekdays' && (t.getDay() === 0 || t.getDay() === 6)));
        r.at = t.getTime(); r.sent = {};
        return true;
      }
      return false;
    });
    d.rems.sort(function (a, b) { return a.at - b.at; });
  });
  // アラームはそれぞれのiPhoneで鳴らすので、LINEには送らない（r.line が true のものだけ送る）
  fired.forEach(function (r) {
    if (r.line) { try { linePush('⏰ ' + fmt(new Date(r.at), 'H:mm') + '　' + r.title); } catch (e) { console.error(e); } }
  });
}

/* ===================== Googleカレンダー ===================== */
function listEvents(days) {
  const ex = prop('cal_exclude').split(/[,、\s]+/).filter(String);
  const s = new Date(); s.setHours(0, 0, 0, 0);
  const e = new Date(s.getTime() + days * 864e5);
  const res = [];
  CalendarApp.getAllCalendars().forEach(function (c) {
    const name = c.getName();
    if (c.isHidden() || ex.some(function (x) { return name.indexOf(x) >= 0; })) return;
    let evs; try { evs = c.getEvents(s, e); } catch (err) { return; }
    evs.forEach(function (ev) {
      res.push({ title: ev.getTitle(), start: ev.getStartTime().getTime(), end: ev.getEndTime().getTime(),
        allDay: ev.isAllDayEvent(), cal: name, color: c.getColor(), where: ev.getLocation() || '' });
    });
  });
  res.sort(function (a, b) { return a.start - b.start; });
  return res.slice(0, 400); // ボードは1か月分を出す
}
// 予定を入れるカレンダー：名前に「RK」など（⚙の目立たせる名前）が入っているもの。なければいつものカレンダー
function targetCal() {
  const k = (prop('cal_star') || '').toUpperCase();
  if (k) {
    const c = CalendarApp.getAllCalendars().filter(function (x) { return x.getName().toUpperCase().indexOf(k) >= 0 && !x.isHidden(); });
    const own = c.filter(function (x) { try { return x.isOwnedByMe(); } catch (e) { return false; } });
    if (own.length) return own[0];
    if (c.length) return c[0];
  }
  return CalendarApp.getDefaultCalendar();
}
// AIが「どの予定・メモ・アラームか」を指せるように、番号つきの一覧を作る
function refList(d) {
  const ex = prop('cal_exclude').split(/[,、\s]+/).filter(String);
  const s = new Date(); s.setHours(0, 0, 0, 0);
  const e = new Date(s.getTime() + 45 * 864e5);
  let evs = [];
  CalendarApp.getAllCalendars().forEach(function (c) {
    const name = c.getName();
    if (c.isHidden() || ex.some(function (x) { return name.indexOf(x) >= 0; })) return;
    try { c.getEvents(s, e).forEach(function (ev) { evs.push({ ev: ev, cal: name }); }); } catch (err) {}
  });
  evs.sort(function (a, b) { return a.ev.getStartTime() - b.ev.getStartTime(); });
  evs = evs.slice(0, 40);
  const memos = d.memos.filter(function (m) { return !m.done; }).slice(0, 20), rems = d.rems.slice(0, 20);
  const pend = d.pending && Date.now() - d.pending.ts < 30 * 60000 ? d.pending : null;
  const text = [
    '予定（番号つき・45日分）：' + (evs.map(function (x, i) { const ev = x.ev;
      return 'E' + (i + 1) + ' ' + fmt(ev.getStartTime(), ev.isAllDayEvent() ? 'M/d(E) 終日' : 'M/d(E) H:mm') + ' ' + ev.getTitle() + '［' + x.cal + '］'; }).join(' / ') || 'なし'),
    'メモ（番号つき）：' + (memos.map(function (m, i) { return 'M' + (i + 1) + ' ' + m.text; }).join(' / ') || 'なし'),
    'アラーム（番号つき）：' + (rems.map(function (r, i) { return 'R' + (i + 1) + ' ' + fmt(new Date(r.at), 'M/d(E) H:mm') + ' ' + r.title + '［' + (r.who || 'ふたり') + '］'; }).join(' / ') || 'なし'),
    pend ? '誰のiPhoneにかけるか聞き返し中のアラーム：P1 ' + pend.date + ' ' + pend.time + '「' + pend.text + '」（答えが来たら reminder の ref に P1、who に答えの名前を入れる）' : ''
  ].filter(String).join('\n');
  return { text: text, E: evs.map(function (x) { return x.ev; }), M: memos.map(function (m) { return m.id; }), R: rems.map(function (r) { return r.id; }), P: pend };
}
function pick(arr, ref, letter) { const m = String(ref || '').toUpperCase().match(new RegExp(letter + '(\\d+)')); return m ? arr[+m[1] - 1] : null; }
// AIが決めた操作を実行して、したことを1行ずつ返す
function runActions(actions, refs, by, canAc, canBath) {
  const done = [];
  (actions || []).forEach(function (a) {
    try {
      const at = function () { return Utilities.parseDate(a.date + ' ' + (a.time || '09:00'), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm').getTime(); };
      const when = function () { return a.date ? fmt(Utilities.parseDate(a.date + ' 12:00', 'Asia/Tokyo', 'yyyy-MM-dd HH:mm'), 'M/d(E)') + (a.time ? ' ' + a.time : '') : ''; };
      if (a.type === 'memo') { edit(function (dd) { addMemo(dd, a.text, by); }); done.push('📝 メモ「' + a.text + '」'); }
      else if (a.type === 'memo_done' || a.type === 'memo_del') {
        const id = pick(refs.M, a.ref, 'M'); if (!id) throw new Error('どのメモかわかりません');
        let t = ''; edit(function (dd) {
          dd.memos.forEach(function (m) { if (m.id === id) { t = m.text; if (a.type === 'memo_done') m.done = true; } });
          if (a.type === 'memo_del') dd.memos = dd.memos.filter(function (m) { return m.id !== id; });
        });
        done.push((a.type === 'memo_done' ? '✅ メモ済み「' : '🗑 メモを消去「') + t + '」');
      }
      else if (a.type === 'reminder') {
        const pend = refs.P && /P1/i.test(a.ref || '') ? refs.P : null;
        if (pend) { a.text = a.text || pend.text; a.date = a.date || pend.date; a.time = a.time || pend.time; a.repeat = (a.repeat && a.repeat !== 'none') ? a.repeat : (pend.repeat || 'none'); }
        const mem = members();
        if (!mem.length) a.who = 'ふたり';
        if (!okWho(a.who)) {
          // どっちのiPhoneにかけるか、聞き返す
          edit(function (dd) { dd.pending = { text: a.text, date: a.date, time: a.time, repeat: a.repeat || 'none', ts: Date.now() }; });
          refs.asks = refs.asks || [];
          refs.asks.push('⏰ ' + when() + '「' + a.text + '」のアラーム、どっちのiPhoneにかけますか？（' + mem.concat(['ふたり']).join('／') + '）');
        } else {
          const t0 = at();
          edit(function (dd) { addRem(dd, a.text, t0, a.repeat, false, by, a.who); dd.pending = null; });
          done.push('⏰ アラーム ' + fmt(new Date(t0), 'M/d(E) H:mm') + '「' + a.text + '」［' + a.who + 'のiPhone］');
        }
      }
      else if (a.type === 'reminder_del') {
        const id = pick(refs.R, a.ref, 'R'); if (!id) throw new Error('どのアラームかわかりません');
        let t = ''; edit(function (dd) { dd.rems = dd.rems.filter(function (r) { if (r.id === id) { t = r.title; return false; } return true; }); });
        done.push('🗑 アラームを消去「' + t + '」');
      }
      else if (a.type === 'event') { addEvent(a.text, a.date, a.time, a.minutes || 60); done.push('📅 予定を追加 ' + when() + '「' + a.text + '」'); }
      else if (a.type === 'event_move') {
        const ev = pick(refs.E, a.ref, 'E'); if (!ev) throw new Error('どの予定かわかりません');
        const title = a.text || ev.getTitle(); if (a.text) ev.setTitle(a.text);
        if (a.date) {
          if (!a.time) ev.setAllDayDate(Utilities.parseDate(a.date + ' 12:00', 'Asia/Tokyo', 'yyyy-MM-dd HH:mm'));
          else { const len = ev.isAllDayEvent() ? 3600000 : ev.getEndTime() - ev.getStartTime(); const st = new Date(at()); ev.setTime(st, new Date(st.getTime() + (a.minutes ? a.minutes * 60000 : len))); }
        }
        done.push('📅 予定を変更 ' + when() + '「' + title + '」');
      }
      else if (a.type === 'event_del') {
        const ev = pick(refs.E, a.ref, 'E'); if (!ev) throw new Error('どの予定かわかりません');
        const t = ev.getTitle(); ev.deleteEvent(); done.push('🗑 予定を削除「' + t + '」');
      }
      else if (a.type === 'aircon' && !canAc) done.push('⚠️ エアコンはつないでいません');
      else if (a.type === 'bath' && !canBath) done.push('⚠️ お風呂はつないでいません');
      else if (a.type === 'aircon') { acSet({ power: a.power, temp: a.temp, mode: a.mode }); done.push('❄️ エアコン'); }
      else if (a.type === 'bath') { sbCommand(prop('bot_id'), 'press', 'default'); done.push('🛁 お風呂'); }
    } catch (e) { done.push('⚠️ うまくできませんでした：' + errMsg(e)); }
  });
  return done;
}
const ACT_TYPES = ['memo', 'memo_done', 'memo_del', 'reminder', 'reminder_del', 'event', 'event_move', 'event_del', 'aircon', 'bath'];
function actGuide() { return [
  'actions の type：memo（伝言メモを追加）, memo_done（メモを済みに）, memo_del（メモを消す）, reminder（指定時刻にLINE通知とボードのアラーム）, reminder_del（アラームを消す）,',
  'event（Googleカレンダーに予定を追加）, event_move（予定の日時や名前を変える）, event_del（予定を消す）, aircon（エアコン）, bath（お風呂のお湯はり）。',
  '既存のものを変える・消すときは ref に一覧の番号（E3, M1, R2 など）を入れる。追加のときは ref は空。',
  'date は YYYY-MM-DD、time は HH:MM（24時間）。「明日」「来週月曜」などは、いまの日時から計算。終日の予定は time を空に。minutes は予定の長さ（分。わからなければ0）。',
  'reminder（アラーム）は、夫婦それぞれのiPhoneのアラームにかかる。who に「' + members().concat(['ふたり']).join('」「') + '」のどれかを入れる。' +
    '「私」「自分」は話した人。誰にかけるかはっきりしないとき（「アラームかけて」だけ等）は who を空にする（こちらで聞き返す。reply では聞き返しの言葉は書かなくてよい）。',
  'repeat は none / daily / weekdays。aircon は power（on/off）, temp（16〜30）, mode（cool/heat/dry/auto/fan）。使わない項目は空文字か0。'
].join('\n'); }
const ACT_SCHEMA = { type: 'array', items: { type: 'object', properties: {
  type: { type: 'string', enum: ACT_TYPES }, ref: { type: 'string' }, who: { type: 'string' },
  text: { type: 'string' }, date: { type: 'string' }, time: { type: 'string' }, minutes: { type: 'integer' },
  repeat: { type: 'string', enum: ['none', 'daily', 'weekdays'] },
  power: { type: 'string', enum: ['', 'on', 'off'] }, temp: { type: 'integer' },
  mode: { type: 'string', enum: ['', 'cool', 'heat', 'dry', 'auto', 'fan'] }
}, required: ['type', 'ref', 'who', 'text', 'date', 'time', 'minutes', 'repeat', 'power', 'temp', 'mode'] } };

/* ===== LINEのやりとりを見て、自動でカレンダー・アラーム・メモに反映 ===== */
function lineWatch(text, name, replyToken) {
  const key = prop('gemini_key'); if (!key || prop('line_auto') === 'off') return;
  const d = load(), refs = refList(d);
  const recent = d.msgs.filter(function (m) { return !m.hidden; }).slice(-10).map(function (m) { return fmt(new Date(m.ts), 'M/d H:mm') + ' ' + m.name + '「' + m.text + '」'; }).join('\n');
  const sys = [
    'あなたは夫婦の家の表示板「ニッチボード」のAIアシスタントです。夫婦のLINEグループの新しいメッセージを読んで、',
    'Googleカレンダー・アラーム・伝言メモに反映すべきことがあれば actions に入れます。',
    '反映するもの：決まった予定・約束（日時がわかるもの）、予定の変更・中止、頼みごとや買い物（→メモ）、「◯時に教えて」「忘れないように」（→アラーム）、「牛乳買った」など済んだこと（→メモを済みに）。',
    '「誰のiPhoneにかけるか聞き返し中のアラーム」があり、新しいメッセージがその答え（「私」「両方」「ゆきに」など）なら、reminder を ref=P1 で作る。',
    'しないもの：雑談、質問、まだ決まっていない相談（「〜どう？」「〜かな」）、すでに一覧に入っているもの（重複しない）、自信がないもの。迷ったら何もしない。',
    '予定は前後のやりとりから決まったと判断できるときだけ（例：「土曜10時に歯医者でいい？」→「OK」で決定）。',
    'ほとんどのメッセージでは actions は空です。',
    actGuide()
  ].join('\n');
  const o = gemini(key, prop('gemini_model') || 'gemini-3.6-flash', sys,
    'いま：' + fmt(new Date(), 'yyyy-MM-dd(E) HH:mm') + '\n' + refs.text + '\n\n# 最近のやりとり\n' + recent + '\n\n# 新しいメッセージ（' + name + '）\n' + text,
    { type: 'object', properties: { actions: ACT_SCHEMA }, required: ['actions'] });
  const acts = (o.actions || []).filter(function (a) { return a.type !== 'aircon' && a.type !== 'bath'; });
  if (!acts.length) return;
  const done = runActions(acts, refs, name, false, false);
  const asks = refs.asks || [];
  if (!done.length && !asks.length) return;
  const msg = (done.length ? '🏠 ボードに反映しました\n' + done.join('\n') + '\n（ちがっていたら「AI ◯◯を消して」で直せます）' : '') + (asks.length ? (done.length ? '\n\n' : '') + asks.join('\n') : '');
  try { lineReply(replyToken, msg); } catch (e) { console.error(e); }
}

function addEvent(title, date, time, minutes) {
  const cal = targetCal();
  if (!time) return cal.createAllDayEvent(title, Utilities.parseDate(date + ' 12:00', 'Asia/Tokyo', 'yyyy-MM-dd HH:mm'));
  const st = Utilities.parseDate(date + ' ' + time, 'Asia/Tokyo', 'yyyy-MM-dd HH:mm');
  return cal.createEvent(title, st, new Date(st.getTime() + (minutes || 60) * 60000));
}

/* ===================== LINE ===================== */
function lineApi(path, method, body) {
  const tok = prop('line_token'); if (!tok) throw new Error('LINEのトークンが設定されていません');
  const o = { method: method || 'get', headers: { Authorization: 'Bearer ' + tok }, muteHttpExceptions: true };
  if (body) { o.contentType = 'application/json'; o.payload = JSON.stringify(body); }
  const r = UrlFetchApp.fetch('https://api.line.me' + path, o);
  if (r.getResponseCode() >= 300) throw new Error('LINEエラー ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 120));
  const t = r.getContentText(); return t ? JSON.parse(t) : {};
}
function linePush(text) {
  const to = load().target; if (!to) throw new Error('LINEのグループがまだわかりません（グループで何か送ってください）');
  lineApi('/v2/bot/message/push', 'post', { to: to, messages: [{ type: 'text', text: String(text).slice(0, 4900) }] });
}
function lineReply(token, text) {
  lineApi('/v2/bot/message/reply', 'post', { replyToken: token, messages: [{ type: 'text', text: String(text).slice(0, 4900) }] });
}
function notify(t) { try { linePush(t); } catch (e) {} }
// ボードで入れたものをLINEにも知らせる（⚙で「オフ」にできる）
// ふだんは送らない（朝のまとめで知らせる）。⚙で「オン」にしたときだけ、その場で知らせる
function syncLine(t) { if (prop('line_sync') !== 'on' || !prop('line_token')) return; notify('🏠 ' + t); }
function byTag(by) { return by ? '（' + by + '）' : ''; }
function whoTag(w) { return w ? '［' + w + '］' : ''; }
// 夫婦の名前（⚙で入れた名前。なければLINEの名前）
function members() {
  const m = prop('members').split(/[,、\s]+/).filter(String);
  if (m.length) return m.slice(0, 2);
  const n = []; const names = load().names || {};
  for (const k in names) if (names[k] && n.indexOf(names[k]) < 0) n.push(names[k]);
  return n.slice(0, 2);
}
function okWho(w) { return w === 'ふたり' || members().indexOf(w) >= 0; }
// iPhoneのショートカット用：24時間以内の、まだ渡していない自分あてのアラームを「HH:mm|名前」で1行ずつ
function iphoneAlarms(who) {
  if (!who) return '';
  const now = Date.now();
  const want = function (r) { const w = r.who || 'ふたり'; return r.at > now && r.at - now <= 864e5 && (w === 'ふたり' || w === who) && !(r.sent && r.sent[who]); };
  if (!load().rems.some(want)) return '';
  const lines = [];
  edit(function (d) { d.rems.forEach(function (r) { if (!want(r)) return; r.sent = r.sent || {}; r.sent[who] = 1; lines.push(fmt(new Date(r.at), 'HH:mm') + '|' + r.title); }); });
  return lines.join('\n');
}
function nameOf(d, src) {
  const u = src.userId; if (!u) return '家族';
  if (d.names[u]) return d.names[u];
  let n = '';
  try {
    if (src.groupId) n = lineApi('/v2/bot/group/' + src.groupId + '/member/' + u).displayName;
    else if (src.roomId) n = lineApi('/v2/bot/room/' + src.roomId + '/member/' + u).displayName;
    else n = lineApi('/v2/bot/profile/' + u).displayName;
  } catch (e) {}
  return n || '家族';
}
function lineWebhook(body) {
  (body.events || []).forEach(function (ev) {
    const src = ev.source || {};
    const where = src.groupId || src.roomId || src.userId;
    if (ev.type === 'join') {
      edit(function (d) { d.target = where; });
      try { lineReply(ev.replyToken, 'はじめまして！ニッチボードです。\nこのグループのやりとりを、家のボードに表示します。\n予定・頼みごと・買い物などは、自動でカレンダー・アラーム・メモに入れます。\n「AI」で始めて話しかけると、質問に答えたり、頼まれたことをしたりします。\n例）AI 明日7時に起こして'); } catch (e) {}
      return;
    }
    if (ev.type !== 'message') return;
    const m = ev.message || {};
    const label = { image: '（写真）', video: '（動画）', audio: '（音声）', file: '（ファイル）', location: '（位置情報）', sticker: '（スタンプ）' };
    const text = m.type === 'text' ? m.text : (label[m.type] || '（' + m.type + '）');
    let name = '';
    edit(function (d) {
      if (!d.target || src.groupId || src.roomId) d.target = (src.groupId || src.roomId) ? where : (d.target || where);
      name = nameOf(d, src); if (src.userId) d.names[src.userId] = name;
      pushMsg(d, { id: m.id || uid(), ts: ev.timestamp || Date.now(), name: name, text: text, kind: m.type });
    });
    if (m.type === 'text' && /^\s*[@＠]?(AI|ＡＩ|ai|えーあい)[\s　:：、,]/.test(m.text + ' ')) {
      const q = m.text.replace(/^\s*[@＠]?(AI|ＡＩ|ai|えーあい)[\s　:：、,]*/, '');
      let reply;
      try { reply = aiRun(q, '', name, true).reply; } catch (e) { reply = 'ごめんなさい、うまくいきませんでした：' + errMsg(e); }
      try { lineReply(ev.replyToken, reply); } catch (e) { console.error(e); }
    } else if (m.type === 'text') {
      try { lineWatch(m.text, name, ev.replyToken); } catch (e) { console.error(e); }
    }
  });
}

/* ===================== SwitchBot ===================== */
function sbFetch(path, method, body) {
  const tok = prop('sb_token'), sec = prop('sb_secret');
  if (!tok || !sec) throw new Error('SwitchBotのトークンが設定されていません');
  const t = String(Date.now()), nonce = Utilities.getUuid();
  const sign = Utilities.base64Encode(Utilities.computeHmacSha256Signature(tok + t + nonce, sec));
  const o = { method: method || 'get', muteHttpExceptions: true,
    headers: { Authorization: tok, sign: sign, nonce: nonce, t: t } };
  if (body) { o.contentType = 'application/json; charset=utf8'; o.payload = JSON.stringify(body); }
  const r = UrlFetchApp.fetch('https://api.switch-bot.com/v1.1' + path, o);
  const j = JSON.parse(r.getContentText() || '{}');
  if (r.getResponseCode() !== 200 || j.statusCode !== 100) throw new Error('SwitchBotエラー ' + (j.message || r.getResponseCode()));
  return j.body;
}
function sbCommand(id, command, parameter) {
  if (!id) throw new Error('使う機器がまだ選ばれていません（⚙ → つなぐ → SwitchBot）');
  return sbFetch('/devices/' + encodeURIComponent(id) + '/commands', 'post', { command: command, parameter: parameter, commandType: 'command' });
}
function sbDevices() {
  const b = sbFetch('/devices');
  return {
    devices: (b.deviceList || []).map(function (x) { return { id: x.deviceId, name: x.deviceName, type: x.deviceType }; }),
    remotes: (b.infraredRemoteList || []).map(function (x) { return { id: x.deviceId, name: x.deviceName, type: x.remoteType }; })
  };
}
const MODES = { auto: 1, cool: 2, dry: 3, fan: 4, heat: 5 };
const FANS = { auto: 1, low: 2, mid: 3, high: 4 };
function acSet(req) {
  const d0 = load();
  const ac = Object.assign({}, d0.ac);
  if (req.power === 'on') ac.on = true;
  if (req.power === 'off') ac.on = false;
  if (req.temp) ac.temp = Math.max(16, Math.min(30, Math.round(+req.temp)));
  if (req.mode && MODES[req.mode]) ac.mode = req.mode;
  if (req.fan && FANS[req.fan]) ac.fan = req.fan;
  sbCommand(prop('ac_id'), 'setAll', ac.temp + ',' + MODES[ac.mode] + ',' + FANS[ac.fan] + ',' + (ac.on ? 'on' : 'off'));
  ac.ts = Date.now();
  edit(function (d) { d.ac = ac; });
  return ac;
}
function roomStatus() {
  const id = prop('hub_id'); if (!id) return null;
  const c = CacheService.getScriptCache(), k = 'room';
  const hit = c.get(k); if (hit) return JSON.parse(hit);
  const b = sbFetch('/devices/' + encodeURIComponent(id) + '/status');
  const r = { temp: b.temperature, hum: b.humidity, ts: Date.now() };
  c.put(k, JSON.stringify(r), 300);
  return r;
}

/* ===================== AI（Gemini 無料枠） ===================== */
function weatherText() {
  const lat = prop('lat'), lon = prop('lon'); if (!lat) return '';
  try {
    const j = JSON.parse(UrlFetchApp.fetch('https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FTokyo&forecast_days=2').getContentText());
    const dl = j.daily;
    return '天気（' + (prop('place') || '') + '）：きょう 最高' + dl.temperature_2m_max[0] + '℃ 最低' + dl.temperature_2m_min[0] + '℃ 降水' + dl.precipitation_probability_max[0] +
      '%、あした 最高' + dl.temperature_2m_max[1] + '℃ 最低' + dl.temperature_2m_min[1] + '℃ 降水' + dl.precipitation_probability_max[1] + '%';
  } catch (e) { return ''; }
}
function garbageText() {
  let g = []; try { g = JSON.parse(prop('garbage') || '[]'); } catch (e) {}
  const on = function (dt) {
    const w = (+fmt(dt, 'u')) % 7, nth = Math.ceil((+fmt(dt, 'd')) / 7); // 日本時間で曜日・日にちを見る
    const bi = function (x) {
      if (x.every2 === undefined) return true; if (!x.every2) return false;
      const b = new Date(x.every2 + 'T00:00:00+09:00'), d0 = new Date(fmt(dt, 'yyyy-MM-dd') + 'T00:00:00+09:00');
      const wk = function (z) { return Math.floor((Math.round(z.getTime() / 864e5) + 4) / 7); }; // 日曜はじまりの週番号
      return ((wk(d0) - wk(b)) % 2 + 2) % 2 === 0;
    };
    const key = fmt(dt, 'yyyy-MM-dd'), seen = {};
    return g.filter(function (x) {
      if (!x.name) return false;
      const on = x.dates ? x.dates.indexOf(key) >= 0 : (x.days.indexOf(w) >= 0 && (!x.weeks.length || x.weeks.indexOf(nth) >= 0) && bi(x) && !(x.skip && x.skip.indexOf(key) >= 0) && !(x.from && key < x.from));
      if (!on || seen[x.name]) return false; seen[x.name] = 1; return true;
    }).map(function (x) { return x.name; }).join('・') || 'なし';
  };
  if (!g.length) return '';
  const t = new Date(), m = new Date(t.getTime() + 864e5);
  return 'ごみの日：きょう ' + on(t) + '、あした ' + on(m);
}
function homeContext(d, nMsgs, context) {
  let evs = [];
  try { evs = listEvents(7).slice(0, 25).map(function (e) { return fmt(new Date(e.start), e.allDay ? 'M/d(E)' : 'M/d(E) H:mm') + ' ' + e.title + (e.where ? '＠' + e.where : ''); }); } catch (e) {}
  const sb = !!(prop('sb_token') && prop('sb_secret'));
  return [
    'いま：' + fmt(new Date(), 'yyyy-MM-dd(E) HH:mm'),
    weatherText(),
    garbageText(),
    '予定（7日分）：' + (evs.join(' / ') || 'なし'),
    'メモ：' + (d.memos.filter(function (m) { return !m.done; }).map(function (m) { return m.text; }).join(' / ') || 'なし'),
    'アラーム：' + (d.rems.map(function (r) { return fmt(new Date(r.at), 'M/d H:mm') + ' ' + r.title; }).join(' / ') || 'なし'),
    sb && prop('ac_id') ? 'エアコン：' + (d.ac.on ? 'ON ' + d.ac.mode + ' ' + d.ac.temp + '℃' : 'OFF') : '',
    '最近のLINE：' + d.msgs.filter(function (m) { return !m.hidden; }).slice(-nMsgs).map(function (m) { return fmt(new Date(m.ts), 'M/d H:mm') + ' ' + m.name + '「' + m.text + '」'; }).join(' '),
    context ? 'ボードからの補足：' + context : ''
  ].filter(String).join('\n');
}

/* ===== AIからの提案（ボードに出す） ===== */
function suggest(context, skip, force) {
  const key = prop('gemini_key'); if (!key) throw new Error('AIの鍵（Gemini APIキー）が設定されていません');
  const cache = CacheService.getScriptCache();
  if (!force) { const hit = cache.get('sugg'); if (hit) return JSON.parse(hit); }
  const d = load();
  const sys = [
    'あなたは夫婦の家のリビングにある表示板「ニッチボード」のAIアシスタントです。やさしく親しみやすい、ていねいすぎない話し言葉で、短く話します。絵文字は少しだけ。',
    '下の情報（予定・天気・ごみの日・メモ・アラーム・LINEのやりとり）を見て、夫婦の役に立つ「気づき・提案」を0〜4個出します。',
    '良い例：雨の予報なのに外出の予定がある→傘／明日がごみの日→前の晩のアラーム／LINEで決まった約束がカレンダーにない→予定に入れる／',
    '頼まれごとがメモにない→メモする／予定の前に準備がいる→声かけ／寒暖差が大きい→服装／忙しい日が続く→ひとこと気づかい。',
    '「いま」以降に役立つことだけ。すでにメモ・アラーム・予定に入っていることは出さない。当たり前すぎること、根拠のないことは出さない。何もなければ空の配列。',
    'text は35字以内の話しかけ（例：「あしたの10時の歯医者、カレンダーに入れておきますか？」）。icon は絵文字1つ。',
    'すぐ実行できるものは action に入れる：memo（text=メモ内容）、reminder（text=アラーム名, date, time）、event（text=予定名, date, time。終日なら time は空）、line（text=夫婦のLINEに送る文）。',
    'それ以外は action.type を none に。date は YYYY-MM-DD、time は HH:MM（24時間）。',
    '次の内容はもう見せたので出さない：' + (skip.slice(-20).join(' / ') || 'なし')
  ].join('\n');
  const schema = {
    type: 'object', properties: {
      suggestions: { type: 'array', items: { type: 'object', properties: {
        icon: { type: 'string' }, text: { type: 'string' },
        action: { type: 'object', properties: {
          type: { type: 'string', enum: ['none', 'memo', 'reminder', 'event', 'line'] },
          text: { type: 'string' }, date: { type: 'string' }, time: { type: 'string' }
        }, required: ['type', 'text', 'date', 'time'] }
      }, required: ['icon', 'text', 'action'] } }
    }, required: ['suggestions']
  };
  const o = gemini(key, prop('gemini_model') || 'gemini-3.6-flash', sys, homeContext(d, 25, context), schema);
  const res = { suggestions: (o.suggestions || []).slice(0, 4), at: Date.now() };
  cache.put('sugg', JSON.stringify(res), 1800);
  return res;
}

/* ===== 朝のまとめ（毎朝 6:50 にLINEへ） ===== */
// 何も設定していなければ 6:50。⚙で時刻を変えたり、オフにしたりできる
function morningTime() { const t = prop('morning'); return t === 'off' ? '' : (t || '06:50'); }
function morningCheck() {
  const t = morningTime(); if (!t || !prop('line_token')) return;
  const now = new Date(), hm = fmt(now, 'HH:mm'), day = fmt(now, 'yyyy-MM-dd');
  if (hm < t || props().getProperty('morning_sent') === day) return;
  if (hm > addMin(t, 60)) { props().setProperty('morning_sent', day); return; } // 1時間すぎたら、きょうは送らない
  props().setProperty('morning_sent', day);
  linePush(morningText());
}
function morningText() {
  const d = load(), star = (prop('cal_star') || '').toUpperCase();
  let evs = []; try { evs = listEvents(1); } catch (e) {}
  const isStar = function (e) { return star && e.cal.toUpperCase().indexOf(star) >= 0; };
  const todays = evs.map(function (e) { return (isStar(e) ? '★' : '') + (e.allDay ? '終日' : fmt(new Date(e.start), 'H:mm')) + ' ' + e.title + (e.where ? '＠' + e.where : '') + '［' + e.cal + '］'; });
  const memos = d.memos.filter(function (m) { return !m.done; }).map(function (m) { return m.text; });
  const rems = d.rems.filter(function (r) { return r.at - Date.now() < 864e5; }).map(function (r) { return fmt(new Date(r.at), 'H:mm') + ' ' + r.title; });
  const head = '☀️ おはようございます　' + fmt(new Date(), 'M/d(E)') + '\n\n';
  const data = [
    'きょうの予定（★は夫婦2人のカレンダー）：' + (todays.join(' / ') || 'なし'),
    'まだ済んでいないメモ：' + (memos.join(' / ') || 'なし'),
    'きょうのアラーム：' + (rems.join(' / ') || 'なし'),
    weatherText(), garbageText()
  ].filter(String).join('\n');
  // 見出しと「・」の箇条書きで、項目ごとに1行あけて並べる
  const sec = function (icon, name, items) { items = (items || []).map(String).filter(function (x) { return x.trim(); }); return items.length ? icon + ' 【' + name + '】\n' + items.map(function (x) { return '・' + x.replace(/^[・\-•\s]+/, ''); }).join('\n') : ''; };
  const build = function (o) {
    return head + [
      sec('📅', 'きょうの予定', o.events), sec('✅', 'やること', o.todos), sec('🛒', '買うもの', o.buy),
      sec('⏰', 'アラーム', o.alarms), sec('🌤', '天気・ごみ', o.weather), o.note ? '💬 ' + o.note : ''
    ].filter(String).join('\n\n');
  };
  const gb = garbageText().replace(/^ごみの日：/, 'ごみ：');
  if (prop('gemini_key')) {
    try {
      const sys = [
        'あなたは夫婦の家の表示板「ニッチボード」のAIアシスタントです。毎朝、夫婦のLINEグループに送る「朝のまとめ」の中身を仕分けます。',
        'events：きょうの大きな予定（★の夫婦の予定を中心に）。「10:00 大掃除」のように時刻＋名前で短く。場所があれば「＠場所」。',
        'todos：やること（タスクの予定、メモのうち用事・頼まれごと）。短く。',
        'buy：買うもの（メモのうち買い物）。品物の名前だけ。',
        'alarms：きょうのアラーム（「7:00 ゴミ出し」）。',
        'weather：天気とごみを1〜2個（「くもりのち雨（傘を持ってね）」「ごみ：プラ」）。',
        'note：最後のひとこと（15字くらい）。',
        'データにないことは入れない。ないものは空の配列。'
      ].join('\n');
      const arr = { type: 'array', items: { type: 'string' } };
      const o = gemini(prop('gemini_key'), prop('gemini_model') || 'gemini-3.6-flash', sys, data,
        { type: 'object', properties: { events: arr, todos: arr, buy: arr, alarms: arr, weather: arr, note: { type: 'string' } }, required: ['events', 'todos', 'buy', 'alarms', 'weather', 'note'] });
      return build(o);
    } catch (e) { console.error(e); }
  }
  // AIが使えないときは、そのまま並べる
  return build({ events: todays.map(function (x) { return x.replace(/［.*?］/, '').replace(/^★/, ''); }), todos: memos, buy: [], alarms: rems, weather: gb ? [gb] : [], note: '' });
}
function addMin(hm, m) { const p = hm.split(':'); const x = (+p[0]) * 60 + (+p[1]) + m; return ('0' + Math.floor(x / 60) % 24).slice(-2) + ':' + ('0' + x % 60).slice(-2); }

function aiRun(text, context, by, fromLine) {
  const key = prop('gemini_key'); if (!key) throw new Error('AIの鍵（Gemini APIキー）が設定されていません');
  if (!text.trim()) return { reply: 'なんでも聞いてください。例）「明日の予定は？」「夜9時にゴミ出しのアラーム」「土曜の歯医者を11時に変更」' };
  const d = load();
  const refs = refList(d);
  const ctx = homeContext(d, 12, context) + '\n' + refs.text;
  const sb = !!(prop('sb_token') && prop('sb_secret'));
  const canAc = sb && !!prop('ac_id'), canBath = sb && !!prop('bot_id');
  const sys = [
    'あなたは夫婦の家のリビングにある表示板「ニッチボード」のAIアシスタントです。やさしく親しみやすい、ていねいすぎない話し言葉で、短く話します。絵文字は少しだけ。',
    '短く（LINEで読みやすい3〜5行以内）答えます。',
    '頼まれたときだけ actions に操作を入れます。頼まれていない操作はしません。お風呂（bath）は、はっきり頼まれたときだけ。',
    (canAc && canBath) ? '' : 'この家では' + (canAc ? '' : 'エアコン') + (!canAc && !canBath ? '・' : '') + (canBath ? '' : 'お風呂') + 'をこのボードから操作できません。頼まれたら、できないことをやさしく伝えます。',
    actGuide(),
    'reply には、したことと答えを書きます。'
  ].filter(String).join('\n');
  const schema = { type: 'object', properties: { reply: { type: 'string' }, actions: ACT_SCHEMA }, required: ['reply', 'actions'] };
  const o = gemini(key, prop('gemini_model') || 'gemini-3.6-flash', sys, ctx + '\n\n# ' + by + 'の言葉\n' + text, schema);
  const done = runActions(o.actions, refs, by, canAc, canBath);
  if (refs.asks && refs.asks.length) o.reply = (o.reply ? o.reply + '\n' : '') + refs.asks.join('\n');
  // ボードや声で頼んだことは、LINEのグループにも知らせる
  if (!fromLine && done.length) syncLine(by + 'から：\n' + done.join('\n'));
  return { reply: o.reply + (done.length ? '\n（' + done.join('・') + '）' : ''), done: done };
}
function transcribe(mime, data) {
  const key = prop('gemini_key'); if (!key) throw new Error('AIの鍵（Gemini APIキー）が設定されていません');
  if (!data) throw new Error('音声がありません');
  const o = gemini(key, prop('gemini_model') || 'gemini-3.6-flash',
    '音声を日本語でそのまま文字起こしします。話した言葉だけを、句読点を付けて text に入れます。聞き取れないときは空文字。',
    'この音声を文字にしてください。',
    { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] },
    [{ inline_data: { mime_type: mime, data: data } }]);
  return String(o.text || '').trim();
}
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

/* ===================== 学校ミニ（写真・声から予定とタスク） ===================== */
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
  const key = prop('gemini_key'); if (!key) throw new Error('AIの鍵（Gemini APIキー）が設定されていません（ニッチボードの⚙で設定）');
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
