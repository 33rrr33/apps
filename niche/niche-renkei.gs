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
const VERSION = 3;
const MAX_MSGS = 80;

/* ===================== 入口 ===================== */
function doGet(e) {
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
      return { v: d.v, msgs: d.msgs, memos: d.memos, rems: d.rems, ac: d.ac, cfg: cfgFlags() };
    }
    case 'calendar': return { events: listEvents(req.days || 7) };
    case 'room': return { room: roomStatus() };
    case 'sbDevices': return sbDevices();
    case 'hideMsg': return edit(function (d) { d.msgs.forEach(function (m) { if (m.id === req.id) m.hidden = !!req.hidden; }); });
    case 'memoAdd': return edit(function (d) { addMemo(d, req.text, req.by); });
    case 'memoDel': return edit(function (d) { d.memos = d.memos.filter(function (m) { return m.id !== req.id; }); });
    case 'memoDone': return edit(function (d) { d.memos.forEach(function (m) { if (m.id === req.id) m.done = !!req.done; }); });
    case 'remAdd': return edit(function (d) { addRem(d, req.title, +req.at, req.repeat, req.line !== false, req.by); });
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
    case 'eventAdd': addEvent(String(req.title || ''), req.date, req.time || '', 60); return {};
    case 'ai': return aiRun(String(req.text || ''), req.context || '', req.by || 'ボード');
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
  'cal_exclude', 'video_url', 'lat', 'lon', 'place', 'solar_url', 'garbage', 'morning'];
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
    gemini_model: prop('gemini_model'), morning: prop('morning')
  };
}

/* ===================== データ（スクリプト プロパティに分けてしまう） ===================== */
function blank() { return { v: 1, msgs: [], memos: [], rems: [], ac: { on: false, temp: 26, mode: 'cool', fan: 'auto', ts: 0 }, names: {}, target: '' }; }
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
    return { v: d.v, msgs: d.msgs, memos: d.memos, rems: d.rems, ac: d.ac };
  } finally { lock.releaseLock(); }
}
function pushMsg(d, m) { d.msgs.push(m); if (d.msgs.length > MAX_MSGS) d.msgs = d.msgs.slice(-MAX_MSGS); }
function addMemo(d, text, by) {
  const t = String(text || '').trim(); if (!t) throw new Error('メモが空です');
  d.memos.unshift({ id: uid(), text: t.slice(0, 200), ts: Date.now(), by: by || '', done: false });
  d.memos = d.memos.slice(0, 40);
}
function addRem(d, title, at, repeat, line, by) {
  const t = String(title || '').trim(); if (!t) throw new Error('名前が空です');
  if (!at || isNaN(at)) throw new Error('時刻がわかりません');
  d.rems.push({ id: uid(), title: t.slice(0, 80), at: at, repeat: repeat || 'none', line: line !== false, by: by || '' });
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
        r.at = t.getTime();
        return true;
      }
      return false;
    });
    d.rems.sort(function (a, b) { return a.at - b.at; });
  });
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
  return res.slice(0, 60);
}
function addEvent(title, date, time, minutes) {
  const cal = CalendarApp.getDefaultCalendar();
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
      try { lineReply(ev.replyToken, 'はじめまして！家のボードに住んでる、うさぎの「ぴょこ」やで🐰\nこのグループのやりとりを、家のボードに出すな。\n「AI」で始めて話しかけてくれたら、答えたり、メモ・アラーム・予定を入れたりするで！\n例）AI 明日7時に起こして'); } catch (e) {}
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
      try { reply = aiRun(q, '', name).reply; } catch (e) { reply = 'ごめんなさい、うまくいきませんでした：' + errMsg(e); }
      try { lineReply(ev.replyToken, reply); } catch (e) { console.error(e); }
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
    const w = dt.getDay(), nth = Math.ceil(dt.getDate() / 7);
    return g.filter(function (x) { return x.name && x.days.indexOf(w) >= 0 && (!x.weeks.length || x.weeks.indexOf(nth) >= 0); }).map(function (x) { return x.name; }).join('・') || 'なし';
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
    'あなたは夫婦の家のリビングにある表示板「ニッチボード」に住む、うさぎのキャラクター「ぴょこ」です。明るくてやさしい、ちょっと甘えんぼ。やわらかい関西弁（〜やで、〜してな、〜やん）で話し、自分のことは「ぴょこ」と呼びます。絵文字は少しだけ（🐰など）。',
    '下の情報（予定・天気・ごみの日・メモ・アラーム・LINEのやりとり）を見て、夫婦の役に立つ「気づき・提案」を0〜4個出します。',
    '良い例：雨の予報なのに外出の予定がある→傘／明日がごみの日→前の晩のアラーム／LINEで決まった約束がカレンダーにない→予定に入れる／',
    '頼まれごとがメモにない→メモする／予定の前に準備がいる→声かけ／寒暖差が大きい→服装／忙しい日が続く→ひとこと気づかい。',
    '「いま」以降に役立つことだけ。すでにメモ・アラーム・予定に入っていることは出さない。当たり前すぎること、根拠のないことは出さない。何もなければ空の配列。',
    'text は35字以内の、ぴょこの話しかけ（例：「あしたの10時の歯医者、カレンダーに入れとこか？」）。icon は絵文字1つ。',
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

/* ===== 朝のひとこと（毎朝LINEに送る） ===== */
function morningCheck() {
  const t = prop('morning'); if (!t || !prop('gemini_key') || !prop('line_token')) return;
  const now = new Date(), hm = fmt(now, 'HH:mm'), day = fmt(now, 'yyyy-MM-dd');
  if (hm < t || props().getProperty('morning_sent') === day) return;
  if (hm > addMin(t, 60)) { props().setProperty('morning_sent', day); return; } // 1時間すぎたら、きょうは送らない
  props().setProperty('morning_sent', day);
  const sys = [
    'あなたは夫婦の家のリビングにある表示板「ニッチボード」に住む、うさぎのキャラクター「ぴょこ」です。明るくてやさしい、ちょっと甘えんぼ。やわらかい関西弁（〜やで、〜してな、〜やん）で話し、自分のことは「ぴょこ」と呼びます。絵文字は少しだけ（🐰など）。',
    '毎朝、夫婦のLINEグループに送る「朝のひとこと」を書きます。',
    'きょうの天気（傘・服装）、ごみの日、きょうの予定、気をつけること・提案を、絵文字を使って5〜8行で短く。最後に一言あたたかい言葉。'
  ].join('\n');
  const o = gemini(prop('gemini_key'), prop('gemini_model') || 'gemini-3.6-flash', sys, homeContext(load(), 15, ''),
    { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] });
  linePush('🐰☀️ おはよう！ぴょこやで\n' + o.text);
}
function addMin(hm, m) { const p = hm.split(':'); const x = (+p[0]) * 60 + (+p[1]) + m; return ('0' + Math.floor(x / 60) % 24).slice(-2) + ':' + ('0' + x % 60).slice(-2); }

function aiRun(text, context, by) {
  const key = prop('gemini_key'); if (!key) throw new Error('AIの鍵（Gemini APIキー）が設定されていません');
  if (!text.trim()) return { reply: 'なんでも聞いてください。例）「明日の予定は？」「夜9時にゴミ出しのアラーム」「エアコン24度で冷房つけて」' };
  const d = load();
  const ctx = homeContext(d, 12, context);
  const sb = !!(prop('sb_token') && prop('sb_secret'));
  const canAc = sb && !!prop('ac_id'), canBath = sb && !!prop('bot_id');
  const sys = [
    'あなたは夫婦の家のリビングにある表示板「ニッチボード」に住む、うさぎのキャラクター「ぴょこ」です。明るくてやさしい、ちょっと甘えんぼ。やわらかい関西弁（〜やで、〜してな、〜やん）で話し、自分のことは「ぴょこ」と呼びます。絵文字は少しだけ（🐰など）。',
    '短く（LINEで読みやすい3〜5行以内）答えます。',
    '頼まれたときだけ actions に操作を入れます。頼まれていない操作はしません。お風呂（bath）は、はっきり頼まれたときだけ。',
    'actions の type：memo（伝言メモ）, reminder（指定時刻にLINE通知とボードのアラーム）, event（Googleカレンダーに予定）' +
      (canAc ? ', aircon（エアコン）' : '') + (canBath ? ', bath（お風呂のお湯はり開始）' : '') + '。',
    (canAc && canBath) ? '' : 'この家では' + (canAc ? '' : 'エアコン') + (!canAc && !canBath ? '・' : '') + (canBath ? '' : 'お風呂') + 'をこのボードから操作できません。頼まれたら、できないことをやさしく伝えます。',
    'date は YYYY-MM-DD、time は HH:MM（24時間）。「明日」「来週月曜」などは、いまの日時から計算します。',
    'repeat は none / daily / weekdays。aircon は power（on/off）, temp（16〜30）, mode（cool/heat/dry/auto/fan）。使わない項目は空文字か0。',
    'reply には、したことと答えを書きます。'
  ].filter(String).join('\n');
  const schema = {
    type: 'object', properties: {
      reply: { type: 'string' },
      actions: { type: 'array', items: { type: 'object', properties: {
        type: { type: 'string', enum: ['memo', 'reminder', 'event', 'aircon', 'bath'] },
        text: { type: 'string' }, date: { type: 'string' }, time: { type: 'string' },
        repeat: { type: 'string', enum: ['none', 'daily', 'weekdays'] },
        power: { type: 'string', enum: ['', 'on', 'off'] }, temp: { type: 'integer' },
        mode: { type: 'string', enum: ['', 'cool', 'heat', 'dry', 'auto', 'fan'] }
      }, required: ['type', 'text', 'date', 'time', 'repeat', 'power', 'temp', 'mode'] } }
    }, required: ['reply', 'actions']
  };
  const o = gemini(key, prop('gemini_model') || 'gemini-3.6-flash', sys, ctx + '\n\n# ' + by + 'の言葉\n' + text, schema);
  const done = [];
  (o.actions || []).forEach(function (a) {
    try {
      if (a.type === 'memo') { edit(function (dd) { addMemo(dd, a.text, by + '（AI）'); }); done.push('📝 メモ'); }
      else if (a.type === 'reminder') {
        const at = Utilities.parseDate(a.date + ' ' + (a.time || '09:00'), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm').getTime();
        edit(function (dd) { addRem(dd, a.text, at, a.repeat, true, by + '（AI）'); }); done.push('⏰ アラーム');
      }
      else if (a.type === 'event') { addEvent(a.text, a.date, a.time, 60); done.push('📅 カレンダー'); }
      else if (a.type === 'aircon' && !canAc) done.push('⚠️ エアコンはつないでいません');
      else if (a.type === 'bath' && !canBath) done.push('⚠️ お風呂はつないでいません');
      else if (a.type === 'aircon') { acSet({ power: a.power, temp: a.temp, mode: a.mode }); done.push('❄️ エアコン'); }
      else if (a.type === 'bath') { sbCommand(prop('bot_id'), 'press', 'default'); done.push('🛁 お風呂'); }
    } catch (e) { done.push('⚠️ ' + a.type + '：' + errMsg(e)); }
  });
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
