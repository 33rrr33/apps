/* 週案ノート：画面と操作 */
'use strict';
const $ = s => document.querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const KEY = 'shuan-data', MODE = 'shuan-mode', LINK = 'shuan-link';
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return v === undefined ? null : false; } };
const json = (s, d) => { try { return JSON.parse(s) || d; } catch (e) { return d; } };

let mode = ls(MODE) || '', tab = 'week', view = 'week', cur = today(), track = 0, moving = null, drag = null, libS = '', noClick = 0;

/* ---------- 保存 ---------- */
persist = () => {
  if (mode !== 'own') return;
  merge(json(ls(KEY), {}));   // 別のタブで書いた分を消さない
  if (!ls(KEY, JSON.stringify(recs))) toast('この端末に保存できませんでした。設定から「控えを保存」をしてください');
  syncSoon();
};
addEventListener('storage', e => { if (e.key === KEY && mode === 'own' && merge(json(e.newValue, {}))) softRender(); });

/* ---------- 小物 ---------- */
let toastT;
function toast(msg, un) {
  $('#toast').innerHTML = `<span>${esc(msg)}</span>` + (un ? '<button data-a="undo">もどす</button>' : '');
  $('#toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('#toast').hidden = true, un ? 7000 : 4000);
}
function hue(s) { if (s in SUBJ) return SUBJ[s]; let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }
const subjects = () => [...Object.keys(SUBJ), ...conf().extra];
const opt = (v, l, sel) => `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(l)}</option>`;
const trackName = (t, i) => t.name || (conf().tracks.length > 1 ? (i + 1) + 'つめ' : '');
const link = u => /^https?:\/\//i.test(u || '') ? `<a href="${esc(u)}" target="_blank" rel="noopener">🔗 資料をひらく</a>` : '';
const evOn = d => list('ev:').filter(e => e.from <= d && (e.to || e.from) >= d).sort((a, b) => (a.s || '').localeCompare(b.s || ''));
const byTask = (a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || (a.d || '9').localeCompare(b.d || '9') || a.at - b.at;
const weekDays = () => { const m = monday(cur); return Array.from({ length: conf().days }, (_, i) => addDays(m, i)); };

/* ---------- 全体 ---------- */
const TABS = { week:'週案', lib:'授業ライブラリ', task:'タスク', memo:'メモ', count:'時数集計' };
function render() {
  $('#nav').innerHTML = mode ? Object.keys(TABS).map(k => `<button data-a="tab" data-to="${k}"${k === tab ? ' aria-current="page"' : ''}>${TABS[k]}</button>`).join('') : '';
  $('.tools').hidden = !mode; $('#undoBtn').disabled = !undoStack.length;
  const b = $('#band'); b.className = moving ? 'move' : '';
  b.innerHTML = moving ? `<b>「${esc(moving.name)}」の動かす先をタップ</b><button class="btn" data-a="moveEnd">やめる</button>`
    : mode && mode !== 'own' ? `<span>見本を表示中（変えても保存されません）</span><select id="smp" aria-label="見本の種類">${Object.keys(SAMPLE_NAMES).map(k => opt(k, SAMPLE_NAMES[k], mode)).join('')}</select><button class="btn main" data-a="own">自分の週案を${ls(KEY) ? 'ひらく' : 'はじめる'}</button>` : '';
  $('#main').innerHTML = !mode ? vStart() : tab === 'week' ? (view === 'week' ? vWeek() : vDay()) : tab === 'lib' ? vLib() : tab === 'task' ? vTask() : tab === 'memo' ? vMemo() : vCount();
  document.body.classList.toggle('moving', !!moving);
  syncLabel();
}
/* 入力中・動かしている間は描き直さない */
function softRender() { if (drag || $('#dlg').open || /^(TEXTAREA|INPUT)$/.test((document.activeElement || {}).tagName)) { later = true; return; } render(); }
let later = false;

function vStart() {
  return `<div class="start"><h2>一週間の授業を、<br>ひと目で見て、さっと動かす。</h2><p>小学校の先生のための週案ノートです。登録はいりません。</p>
  <p style="margin:22px 0"><button class="btn main" data-a="own" style="font-size:17px;padding:14px 22px">自分の週案をはじめる</button></p>
  <h3>まず見本でさわってみる</h3>${Object.keys(SAMPLE_NAMES).map(k => `<button class="card" data-a="sample" data-to="${k}"><b>${SAMPLE_NAMES[k]}</b></button>`).join('')}</div>`;
}

/* ---------- 週案 ---------- */
function cellHTML(d, x, info, base, day) {
  const c = cell(d, x.slot, info, base), cf = conf(), tn = cf.tracks.length > 1 ? `<i>${esc(trackName(cf.tracks[x.k], x.k))}</i>` : '';
  const at = `data-d="${d}" data-slot="${esc(x.slot)}"`;
  if (info.off) return `<div class="cell off" ${at}></div>`;
  if (!c) return `<div class="cell none" ${at} role="button" tabindex="0" aria-label="${mdw(d)} ${esc(x.p.name)} 入力"><span class="s" style="--h:160">${tn}</span><span class="add">＋</span></div>`;
  const u = unitName(c), les = lessonOf(c);
  return `<div class="cell${c.done ? ' done' : ''}" ${at} role="button" tabindex="0" style="--h:${hue(c.s)}"><div class="s">${esc(c.s || 'その他')}${tn}<button class="tick" data-a="tick" aria-label="実施ずみ" aria-pressed="${!!c.done}">✓</button></div>`
    + (u ? `<div class="t">${esc(u)}</div>` : '') + (c.t ? `<div class="${u ? 'l' : 't'}">${esc(c.t)}</div>` : les ? `<div class="l">${esc(les)}</div>` : '')
    + (day && c.m ? `<div class="memo">${esc(c.m)}</div>` : '') + (day ? link(c.l) : '') + '</div>';
}
function bar(title) {
  let all = 0, done = 0; const w = weekDays();
  eachCell(w[0], w[w.length - 1], (d, x, c) => { if (x.p.w && c.s) { all++; if (c.done) done++; } });
  return `<div class="wkbar"><button class="arr" data-a="nav" data-to="-1" aria-label="前へ">‹</button><label class="ttl">${title}<input type="date" id="jump" value="${cur}" aria-label="日付をえらぶ"></label><button class="arr" data-a="nav" data-to="1" aria-label="次へ">›</button>
  <button class="btn" data-a="now">${view === 'week' ? '今週' : '今日'}</button><span class="seg"><button data-a="view" data-to="week" aria-pressed="${view === 'week'}">週</button><button data-a="view" data-to="day" aria-pressed="${view === 'day'}">日</button></span>
  <span class="prog">今週の実施 <b>${done}</b> / ${all} コマ</span>${view === 'week' ? '<button class="btn" data-a="print">印刷</button>' : ''}</div>`;
}
function vWeek() {
  const cf = conf(), days = weekDays(), m = days[0], infos = days.map(dayInfo), bases = days.map(baseFor), now = today(), last = days[days.length - 1];
  const range = `<span class="yr">${m.slice(0, 4)}年 </span>${md(m)} 〜 ${md(last)}`;
  let h = bar(range) + `<div class="printonly"><div class="phead"><span>週案　${esc(cf.cls)}　${range}</span><div class="stamps"><span>校長</span><span>教頭</span><span>教務</span><span>担任</span></div></div></div>`;
  h += `<div class="grid${cf.tracks.length > 1 ? ' multi' : ''}" id="grid" style="grid-template-columns:clamp(30px,6vw,66px) repeat(${days.length},minmax(0,1fr))"><div class="tm"></div>`;
  days.forEach((d, i) => h += `<button class="hd${d === now ? ' now' : ''}" data-a="day" data-to="${d}">${mdw(d)}${infos[i].name ? `<small>${esc(infos[i].name)}</small>` : ''}</button>`);
  h += '<div class="tm"><small>行事</small></div>';
  days.forEach(d => { const e = evOn(d); h += `<button class="evs" data-a="ev" data-to="${d}" aria-label="${mdw(d)}の行事">${e.map(e => `<span class="ev">${esc(e.title)}${e.s ? `<small>${esc(e.s)}${e.e ? '–' + esc(e.e) : ''}</small>` : ''}</span>`).join('') || '<span class="add">＋</span>'}</button>`; });
  cf.periods.forEach(p => {
    h += `<div class="tm">${esc(p.name)}${p.s ? `<small>${esc(p.s)}<br>${esc(p.e)}</small>` : ''}</div>`;
    days.forEach((d, i) => h += `<div class="koma${p.w === 1 ? '' : ' mini'}">${cf.tracks.map((_, k) => cellHTML(d, { p, k, slot: p.id + '.' + k }, infos[i], bases[i])).join('')}</div>`);
  });
  h += '<div class="tm"><small>タスク</small></div>';
  const tk = list('tk:').sort(byTask);
  days.forEach(d => { const t = tk.filter(t => t.d === d); h += `<button class="tasks" data-a="task" data-day="${d}" aria-label="${mdw(d)}のタスク">${t.map(t => `<div class="${t.done ? 'ok' : ''}">${t.done ? '☑' : '☐'} ${esc(t.t)}</div>`).join('') || '<span class="add">＋</span>'}</button>`; });
  h += '</div>';
  const n = (get('w:' + m) || {}).note || '';
  const noBase = mode === 'own' && !Object.keys(baseFor(last)).length;
  return h + (noBase ? '<div class="card" style="margin-top:12px"><b>基本時間割がまだありません</b><p class="sub">一度入れておくと、毎週の教科が自動でならびます。</p><button class="btn main" data-a="base">基本時間割を入れる</button></div>' : '')
    + `<div class="note"><label for="wnote">今週のめあて・ふり返り</label><textarea id="wnote" rows="3" data-w="${m}">${esc(n)}</textarea><div class="printonly pnote">${esc(n)}</div></div>`;
}
function vDay() {
  const cf = conf(), info = dayInfo(cur), base = baseFor(cur), t = list('tk:').filter(t => t.d === cur).sort(byTask), e = evOn(cur);
  return bar(`<span class="yr">${cur.slice(0, 4)}年 </span>${mdw(cur)}`) + `<div class="day">${info.off ? `<div class="card"><b>${esc(info.name || '休み')}</b><p class="sub">授業のない日です。</p><button class="btn" data-a="openDay">授業日にする</button></div>` : ''}
  <button class="card" style="width:100%;text-align:left" data-a="ev" data-to="${cur}"><b>行事</b> ${e.map(e => `<span class="ev">${esc((e.s ? e.s + ' ' : '') + e.title)}</span>`).join(' ') || '<span class="add">＋ 入れる</span>'}</button>
  ${info.off ? '' : cf.periods.map(p => `<div class="dper"><div class="tm">${esc(p.name)}<small>${esc(p.s)}<br>${esc(p.e)}</small></div><div class="koma${p.w === 1 ? '' : ' mini'}">${cf.tracks.map((_, k) => cellHTML(cur, { p, k, slot: p.id + '.' + k }, info, base, true)).join('')}</div></div>`).join('')
    + `<div class="row" style="margin:10px 0 18px"><button class="btn main" data-a="allDone">この日を全部 実施ずみに</button><button class="btn" data-a="closeDay">この日を休みにする</button></div>`}
  <h3>この日のタスク</h3>${t.map(taskRow).join('')}<button class="btn" data-a="task" data-day="${cur}" style="margin-top:8px">＋ タスク</button></div>`;
}

/* ---------- 授業ライブラリ ---------- */
function vLib() {
  const us = list('un:'), ss = [...new Set(us.map(u => u.s))], dn = {}, pl = {};
  for (const k in recs) if (k.startsWith('c:') && recs[k].v && recs[k].v.u) { const c = recs[k].v; pl[c.u] = (pl[c.u] || 0) + 1; if (c.done) dn[c.u] = (dn[c.u] || 0) + 1; }
  if (!ss.includes(libS)) libS = '';
  return `<div class="row" style="margin-bottom:12px"><h2 class="grow" style="margin:0">授業ライブラリ</h2><button class="btn main" data-a="unit" data-to="">＋ 単元を入れる</button></div>
  <p class="sub">単元と1時間ごとの内容を入れておくと、週案のコマへ順番に流しこめます。</p>
  ${ss.length > 1 ? `<div class="subs" style="margin:10px 0"><button data-a="libS" data-to="" style="--h:160" aria-pressed="${!libS}">すべて</button>${ss.map(s => `<button data-a="libS" data-to="${esc(s)}" style="--h:${hue(s)}" aria-pressed="${s === libS}">${esc(s)}</button>`).join('')}</div>` : ''}
  <div class="cards">${us.filter(u => !libS || u.s === libS).map(u => `<button class="card" data-a="unit" data-to="${esc(u.id)}"><span class="chip" style="--h:${hue(u.s)}">${esc(u.s)}</span><br><b>${esc(u.name)}</b><div class="bar" style="margin:8px 0 4px"><i class="p" style="width:${Math.min(100, (pl[u.id] || 0) / u.hours * 100)}%"></i><i style="width:${Math.min(100, (dn[u.id] || 0) / u.hours * 100)}%"></i></div><span class="sub">全${u.hours}時間・実施 ${dn[u.id] || 0}・週案に ${pl[u.id] || 0}</span></button>`).join('')}</div>${us.length ? '' : '<div class="empty">まだ単元がありません</div>'}`;
}
/* ---------- タスク・メモ ---------- */
function taskRow(t) { return `<div class="task${t.done ? ' ok' : ''}"><input type="checkbox" data-task="${esc(t.id)}"${t.done ? ' checked' : ''} aria-label="${esc(t.t)}"><button class="txt" data-a="task" data-to="${esc(t.id)}">${esc(t.t)}</button>${t.d ? `<span class="sub${!t.done && t.d < today() ? ' late' : ''}">${mdw(t.d)}</span>` : ''}</div>`; }
function vTask() {
  const t = list('tk:').sort(byTask), o = t.filter(x => !x.done), d = t.filter(x => x.done).reverse();
  return `<div class="day"><h2>タスク</h2><form id="tform" class="row" style="margin-bottom:14px"><input id="tnew" class="grow" placeholder="やることを書く" aria-label="やること"><input type="date" id="tdate" aria-label="しめ切り"><button class="btn main">入れる</button></form>${o.map(taskRow).join('') || '<div class="empty">やることはありません</div>'}${d.length ? `<details style="margin-top:18px"><summary>おわったもの（${d.length}）</summary>${d.map(taskRow).join('')}</details>` : ''}</div>`;
}
function vMemo() {
  const m = list('mm:').sort((a, b) => b.at - a.at);
  return `<div class="row" style="margin-bottom:12px"><h2 class="grow" style="margin:0">メモ</h2><button class="btn main" data-a="memo" data-to="">＋ メモを書く</button></div><div class="cards">${m.map(m => `<button class="card" data-a="memo" data-to="${esc(m.id)}"><b>${esc(m.title || '（題なし）')}</b><div class="memo">${esc((m.body || '').slice(0, 140))}</div><span class="sub">${mdw(toYmd(new Date(m.at)))}</span></button>`).join('')}</div>${m.length ? '' : '<div class="empty">まだメモがありません</div>'}`;
}
/* ---------- 時数 ---------- */
function vCount() {
  const cf = conf(), fy = fyOf(cur), now = today(); if (track >= cf.tracks.length) track = 0;
  const { rows, months } = count(fy, track, now), ks = Object.keys(rows).sort((a, b) => (rows[b].target > 0) - (rows[a].target > 0) || subjects().indexOf(a) - subjects().indexOf(b));
  const sum = f => r1(ks.reduce((a, k) => a + f(rows[k]), 0)), miss = sum(r => r.miss);
  const gap = r => r1(r.done + r.plan - r.target), g = v => v < 0 ? `<span class="late">${v}</span>` : '+' + v;
  return `<div class="row" style="margin-bottom:10px"><h2 class="grow" style="margin:0">時数集計　${fy}年度</h2>${cf.tracks.length > 1 ? `<span class="seg">${cf.tracks.map((t, i) => `<button data-a="track" data-to="${i}" aria-pressed="${i === track}">${esc(trackName(t, i))}</button>`).join('')}</span>` : ''}<button class="btn" data-a="settings" data-to="target">めやす・これまでの時数</button></div>
  ${miss ? `<div class="card row"><span class="grow">今日より前に、まだ「実施ずみ」になっていないコマが <b>${miss}</b> 時間分あります。</span><button class="btn" data-a="missDone">まとめて実施ずみに</button></div>` : ''}
  <div class="tbl"><table><tr><th>教科</th><th>実施</th><th>めやす</th><th style="min-width:110px">すすみ</th><th>これからの予定</th><th>年度末の見こみ</th></tr>
  ${ks.map(k => { const r = rows[k], t = r.target || 1; return `<tr><td><span class="chip" style="--h:${hue(k)}">${esc(k)}</span></td><td>${r1(r.done)}</td><td>${r.target || '–'}</td><td>${r.target ? `<div class="bar"><i class="p" style="width:${Math.min(100, (r.done + r.plan) / t * 100)}%"></i><i style="width:${Math.min(100, r.done / t * 100)}%"></i></div>` : ''}</td><td>${r1(r.plan)}</td><td>${r.target ? g(gap(r)) : '–'}</td></tr>`; }).join('')}
  <tr><td>合計</td><td>${sum(r => r.done)}</td><td>${sum(r => r.target)}</td><td></td><td>${sum(r => r.plan)}</td><td></td></tr></table></div>
  <p class="sub">「年度末の見こみ」は、実施＋これからの予定がめやすより何時間多いか（少ないか）です。書写は国語に入れて数えます。</p>
  <h3>月ごとの実施時数</h3><div class="tbl"><table><tr><th>教科</th><th>以前</th>${months.map(m => `<th>${+m}月</th>`).join('')}</tr>${ks.map(k => `<tr><td>${esc(k)}</td><td>${rows[k].carry || ''}</td>${months.map(m => `<td>${rows[k].m[m] ? r1(rows[k].m[m]) : ''}</td>`).join('')}</tr>`).join('')}<tr><td>合計</td><td>${sum(r => r.carry) || ''}</td>${months.map(m => `<td>${sum(r => r.m[m] || 0) || ''}</td>`).join('')}</tr></table></div>`;
}

/* ---------- 窓（閉じると、書いた内容はそのまま保存） ---------- */
let onClose = null;
function sheet(title, body, save, wide) {
  const D = $('#dlg'); if (D.open) closeSheet();
  D.className = wide ? 'wide' : ''; onClose = save || null;
  D.innerHTML = `<div class="dh"><h2>${esc(title)}</h2><button class="btn main" data-a="close">${save ? '保存してとじる' : 'とじる'}</button></div><div class="db">${body}</div>`;
  D.showModal(); D.scrollTop = 0;
}
function closeSheet(skip) { const f = onClose; onClose = null; if (f && !skip) f(); if ($('#dlg').open) $('#dlg').close(); }
$('#dlg').addEventListener('cancel', e => { e.preventDefault(); closeSheet(); render(); });
$('#dlg').addEventListener('mousedown', e => { if (e.target === $('#dlg')) { const r = $('#dlg').getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) { closeSheet(); render(); } } });
const val = s => { const e = $('#dlg ' + s); return e ? e.value.trim() : ''; };

/* コマ */
let ed = null;
function editCell(d, slot) {
  const [pid, k] = slot.split('.'), cf = conf(), p = cf.periods.find(p => p.id === pid), c = Object.assign({ s: '' }, cell(d, slot));
  ed = { d, slot, k: +k, c };
  sheet(`${mdw(d)} ${p.name}${p.w === 1 ? '時間目' : ''} ${trackName(cf.tracks[k], +k)}`, '<div id="ce"></div>', saveCell);
  drawCell();
}
function readCell() {
  const c = ed.c; if (!$('#ce')) return;
  c.t = val('#ct'); c.m = val('#cm'); c.l = val('#cl'); c.done = $('#cd').checked;
  const u = $('#cu') ? val('#cu') : '';
  if (u) { c.u = u; c.un = (get(u) || {}).name || c.un; c.n = Math.max(1, parseInt(val('#cn')) || 1); } else { delete c.u; delete c.un; delete c.n; }
}
function drawCell() {
  const { c, d } = ed, us = list('un:').filter(u => u.s === c.s), les = lessonOf(c);
  if (c.u && !us.some(u => u.id === c.u)) us.push({ id: c.u, name: c.un || (get(c.u) || {}).name || '', hours: '?' });
  $('#ce').innerHTML = `<div class="subs">${subjects().map(s => `<button data-a="cs" data-to="${esc(s)}" style="--h:${hue(s)}" aria-pressed="${s === c.s}">${esc(s)}</button>`).join('')}</div>
  <label class="check"><input type="checkbox" id="cd"${c.done ? ' checked' : ''}>実施ずみ</label>
  ${us.length ? `<div class="row"><label class="f grow" style="margin:0"><span>単元</span><select id="cu">${opt('', '（えらばない）', c.u || '')}${us.map(u => opt(u.id, `${u.name}（全${u.hours}時間）`, c.u)).join('')}</select></label><label class="f" style="margin:0;width:84px"><span>何時間目</span><input id="cn" type="number" inputmode="numeric" min="1" value="${c.n || ''}"></label></div>${les ? `<p class="sub">${esc(les)}</p>` : ''}${c.u && get(c.u) ? '<button class="btn" data-a="flow">続きを、この後のコマへ順に入れる</button>' : ''}` : c.s ? '<p class="sub">この教科の単元を授業ライブラリに入れておくと、ここで選べます。</p>' : ''}
  <label class="f"><span>内容・めあて</span><input id="ct" value="${esc(c.t)}"></label>
  <label class="f"><span>授業ノート（流れ・準備・気づき）</span><textarea id="cm" rows="5">${esc(c.m)}</textarea></label>
  <label class="f"><span>資料のリンク</span><input id="cl" type="url" inputmode="url" placeholder="https://" value="${esc(c.l)}"></label>
  <h3>予定が変わったとき</h3><div class="row">${!c.done && c.s && hasBody(c) ? '<button class="btn" data-a="delay">できなかった（内容を1つずつ後ろへ）</button>' : ''}${!c.done && c.s && !hasBody(c) ? '<button class="btn" data-a="pull">後ろの内容をつめる</button>' : ''}${c.s || c.t ? '<button class="btn" data-a="moveStart">別のコマへ動かす</button>' : ''}<button class="btn" data-a="toBase">基本時間割にもどす</button><button class="btn bad" data-a="clear">空きコマにする</button></div>`;
}
function saveCell() {
  readCell(); const { d, slot, c } = ed, o = {};
  if (c.s) o.s = c.s; else o.s = '';
  Object.assign(o, bodyOf(c)); if (c.done && (c.s || c.t)) o.done = true;
  const before = cell(d, slot);
  if (!before && !o.s && !hasBody(o)) return;
  if (before && JSON.stringify(Object.assign({ s: before.s || '' }, bodyOf(before), before.done ? { done: true } : {})) === JSON.stringify(o)) return;
  if (put({ [ck(d, slot)]: o })) toast('保存しました', 1);
}

/* 単元 */
function editUnit(id) {
  const u = get(id) || { s: libS || '国語', name: '', hours: '', lessons: [], memo: '' }, cf = conf(), nid = id || 'un:' + uid();
  const save = () => {
    const name = val('#un'); if (!name) { if (id || val('#ul')) toast('単元名がないので保存しませんでした'); return false; }
    const lessons = $('#ul').value.replace(/\s+$/, '').split('\n').map(s => s.trim()); if (lessons.length === 1 && !lessons[0]) lessons.pop();
    const hours = Math.min(200, Math.max(1, parseInt(val('#uh')) || lessons.length || 1));
    put({ [nid]: { s: val('#us'), name, hours, lessons, memo: val('#um') } }); return true;
  };
  sheet(id ? '単元' : '新しい単元', `<div class="row"><label class="f grow"><span>単元名</span><input id="un" value="${esc(u.name)}"></label><label class="f" style="width:120px"><span>教科</span><select id="us">${subjects().map(s => opt(s, s, u.s)).join('')}</select></label><label class="f" style="width:84px"><span>時間数</span><input id="uh" type="number" inputmode="numeric" min="1" max="200" value="${u.hours}"></label></div>
  <label class="f"><span>1時間ごとの内容（1行に1時間。指導計画からはり付けてもOK）</span><textarea id="ul" rows="9">${esc((u.lessons || []).join('\n'))}</textarea></label>
  <label class="f"><span>単元のメモ</span><textarea id="um" rows="3">${esc(u.memo)}</textarea></label>
  <h3>週案に流しこむ</h3><p class="sub">この教科の、まだ内容が入っていないコマへ順番に入れます。</p><div class="row"><label class="f"><span>いつから</span><input type="date" id="ud" value="${cur > today() ? monday(cur) : today()}"></label><label class="f" style="width:100px"><span>何時間目から</span><input id="ufrom" type="number" inputmode="numeric" min="1" value="${nextN(id, '9999')}"></label>${cf.tracks.length > 1 ? `<label class="f"><span>どこへ</span><select id="utr">${cf.tracks.map((t, i) => opt(i, trackName(t, i), 0)).join('')}</select></label>` : ''}<button class="btn main" data-a="pour" style="align-self:flex-end;margin-bottom:12px">流しこむ</button></div>
  ${id ? '<div class="row end"><button class="btn bad" data-a="delUnit">この単元を消す</button></div>' : ''}`, save);
  ed = { unit: nid, save };
}
function nextN(id, before) { let n = 0; for (const k in recs) if (k.startsWith('c:') && recs[k].v && recs[k].v.u === id && k.slice(2) < before) n = Math.max(n, recs[k].v.n || 0); const u = get(id); return u && n >= u.hours ? 1 : n + 1; }
const fillMsg = r => r.count ? `${mdw(r.from)}〜${mdw(r.to)} に ${r.count}時間分 入れました` + (r.left ? `（残り${r.left}時間は入るコマがありません）` : '') : '入れられるコマがありません。基本時間割にこの教科があるか見てください';

/* 行事・タスク・メモ */
function editEvents(d) {
  sheet(mdw(d) + ' の行事', `${evOn(d).map(e => `<div class="task"><button class="txt" data-a="ev1" data-to="${esc(e.id)}" data-day="${d}">${esc(e.title)} <span class="sub">${e.to > e.from ? md(e.from) + '〜' + md(e.to) : ''} ${esc(e.s)}${e.e ? '–' + esc(e.e) : ''}</span></button></div>`).join('')}<p><button class="btn main" data-a="ev1" data-to="" data-day="${d}">＋ 行事を入れる</button></p>`);
}
function editEvent(id, d) {
  const e = get(id) || { title: '', from: d, to: d, s: '', e: '' }, nid = id || 'ev:' + uid();
  sheet('行事', `<label class="f"><span>行事名</span><input id="et" value="${esc(e.title)}"></label><div class="row"><label class="f grow"><span>はじまる日</span><input type="date" id="ef" value="${e.from}"></label><label class="f grow"><span>おわる日</span><input type="date" id="eo" value="${e.to || e.from}"></label></div><div class="row"><label class="f grow"><span>時刻（なくてもOK）</span><input type="time" id="es" value="${esc(e.s)}"></label><label class="f grow"><span>おわり</span><input type="time" id="ee" value="${esc(e.e)}"></label></div>${id ? `<button class="btn bad" data-a="del" data-to="${esc(id)}">この行事を消す</button>` : ''}`,
    () => { const t = val('#et'), f = val('#ef') || d; if (t) put({ [nid]: { title: t, from: f, to: val('#eo') > f ? val('#eo') : f, s: val('#es'), e: val('#ee') } }); });
}
function editTask(id, d) {
  const t = get(id) || { t: '', d: d || '', at: Date.now() }, nid = id || 'tk:' + uid();
  sheet('タスク', `<label class="f"><span>やること</span><input id="tt" value="${esc(t.t)}"></label><label class="f"><span>日にち（なくてもOK）</span><input type="date" id="td" value="${esc(t.d)}"></label>${id ? `<label class="check"><input type="checkbox" id="tk"${t.done ? ' checked' : ''}>おわった</label><button class="btn bad" data-a="del" data-to="${esc(id)}">このタスクを消す</button>` : ''}`,
    () => { const x = val('#tt'); if (x) put({ [nid]: Object.assign({}, t, { t: x, d: val('#td'), done: id ? $('#tk').checked : false }) }); });
}
function dayTasks(d) {
  const t = list('tk:').filter(t => t.d === d).sort(byTask);
  if (!t.length) return editTask('', d);
  sheet(mdw(d) + ' のタスク', t.map(taskRow).join('') + `<p><button class="btn main" data-a="task" data-new="1" data-day="${d}">＋ タスクを入れる</button></p>`);
}
function editMemo(id) {
  const m = get(id) || { title: '', body: '' }, nid = id || 'mm:' + uid();
  sheet('メモ', `<label class="f"><span>題</span><input id="mt" value="${esc(m.title)}"></label><label class="f"><span>内容</span><textarea id="mb" rows="12">${esc(m.body)}</textarea></label>${id ? `<button class="btn bad" data-a="del" data-to="${esc(id)}">このメモを消す</button>` : ''}`,
    () => { const t = val('#mt'), b = $('#mb').value; if ((t || b.trim()) && (t !== m.title || b !== m.body)) put({ [nid]: { title: t, body: b, at: Date.now() } }); });
}

/* 基本時間割 */
function editBase(key) {
  const cf = conf(), all = Object.keys(recs).filter(k => k.startsWith('base:') && recs[k].v).sort(), k0 = key || all.filter(k => k.slice(5) <= cur).pop() || '', v = get(k0) || {}, D = Array.from({ length: cf.days }, (_, i) => i + 1);
  const from = k0 ? k0.slice(5) : monday(cur);
  sheet('基本時間割', `${all.length > 1 ? `<label class="f"><span>時間割をえらぶ</span><select id="bk">${all.map(k => opt(k, mdw(k.slice(5)) + ' から', k0)).join('')}</select></label>` : ''}
  <label class="f" style="max-width:260px"><span>この時間割を使いはじめる日</span><input type="date" id="bf" value="${from}"></label><p class="sub">学期の途中で変えるときは、はじめる日を新しくすると、前の週はそのまま残ります。</p>
  <div style="overflow-x:auto"><div class="bt" style="grid-template-columns:64px repeat(${D.length},1fr)"><b></b>${D.map(d => `<b>${W[d]}</b>`).join('')}${slotsOf(cf).map(x => `<b>${esc(x.p.name)}${cf.tracks.length > 1 ? '<br>' + esc(trackName(cf.tracks[x.k], x.k)) : ''}</b>${D.map(d => { const s = (v[d] || {})[x.slot] || ''; return `<select data-b="${d}|${esc(x.slot)}" aria-label="${W[d]} ${esc(x.p.name)}">${opt('', '', s)}${[...new Set([...subjects(), ...(s ? [s] : [])])].map(y => opt(y, y, s)).join('')}</select>`; }).join('')}`).join('')}</div></div>
  ${all.length > 1 ? `<div class="row end"><button class="btn bad" data-a="del" data-to="${k0}">この時間割を消す</button></div>` : ''}`,
    () => { const o = {}; $$('#dlg [data-b]').forEach(e => { if (e.value) { const [d, s] = e.dataset.b.split('|'); (o[d] = o[d] || {})[s] = e.value; } }); if (Object.keys(o).length || k0) { if (put({ ['base:' + (val('#bf') || from)]: o })) toast('基本時間割を保存しました', 1); } }, true);
}

/* 設定 */
function settings(to) {
  const cf = conf(), fy = fyOf(cur);
  if (to === 'target') return editTargets();
  const lk = json(ls(LINK), null), last = +ls('shuan-synced') || 0;
  sheet('設定', `<label class="f"><span>学級の名前（印刷に出ます）</span><input id="sc" value="${esc(cf.cls)}" placeholder="5年1組"></label>
  <h3>学年・グループ</h3><p class="sub">複式学級や特別支援学級は、行を増やすと1コマの中に分けて書けます。</p><div id="trs">${cf.tracks.map((t, i) => trRow(t, i)).join('')}</div><button class="btn" data-a="addTr">＋ 学年・グループを増やす</button>
  <h3>基本時間割</h3><button class="btn" data-a="base">基本時間割をひらく</button>
  <details${to === 'time' ? ' open' : ''}><summary>時程（時刻・コマの数）</summary><div id="prs">${cf.periods.map(prRow).join('')}</div><button class="btn" data-a="addPr">＋ コマを増やす</button><label class="check"><input type="checkbox" id="sat"${cf.days > 5 ? ' checked' : ''}>土曜日も出す</label></details>
  <details><summary>長期休み（月/日）</summary><div id="vcs">${cf.vac.map(vcRow).join('')}</div><button class="btn" data-a="addVc">＋ 休みを増やす</button><p class="sub">祝日は自動で休みになります。1日だけの休みは「日」の画面から入れます。</p></details>
  <details><summary>教科を増やす</summary><label class="f"><span>「、」で区切って書く</span><input id="sx" value="${esc(cf.extra.join('、'))}" placeholder="英語モジュール、日本語指導"></label></details>
  <details><summary>時数のめやす・これまでの時数</summary><button class="btn" data-a="settings" data-to="target">ひらく</button></details>
  ${mode === 'own' ? `<details id="sy"${to === 'sync' ? ' open' : ''}><summary>パソコンとiPhoneでいっしょに使う</summary>${lk ? `<p>つながっています。${last ? '<br><span class="sub">最後に合わせた時刻：' + new Date(last).toLocaleString('ja-JP') + '</span>' : ''}</p>${syncErr ? `<p class="late">${esc(syncErr)}</p>` : ''}<div class="row"><button class="btn main" data-a="syncNow">今すぐ合わせる</button><button class="btn" data-a="showLink">もう1台をつなぐ</button><button class="btn bad" data-a="unlink">つなぐのをやめる</button></div><div id="lk"></div>` : syncHelp()}</details>
  <details><summary>控えの保存・読みこみ</summary><p class="sub">データはこの端末のブラウザの中にあります。ときどき控えを保存しておくと安心です。</p><div class="row"><button class="btn" data-a="export">控えを保存</button><label class="btn" style="cursor:pointer;line-height:24px">控えを読みこむ<input type="file" id="imp" accept=".json,application/json" hidden></label></div></details>
  <details><summary>見本を見る</summary><div class="row">${Object.keys(SAMPLE_NAMES).map(k => `<button class="btn" data-a="sample" data-to="${k}">${SAMPLE_NAMES[k]}</button>`).join('')}</div></details>` : ''}`, saveSet);
}
const trRow = (t, i) => `<div class="row tr" style="margin-bottom:6px"><input class="grow" data-f="name" value="${esc(t.name)}" placeholder="名前（なくてもOK）" aria-label="名前"><select data-f="grade" aria-label="学年">${[1, 2, 3, 4, 5, 6].map(g => opt(g, g + '年の時数', t.grade)).join('')}</select>${i ? '<button class="x" data-a="rm" aria-label="消す">×</button>' : ''}</div>`;
const prRow = p => `<div class="pr" data-id="${esc(p.id)}"><input data-f="name" value="${esc(p.name)}" aria-label="コマの名前"><input type="time" data-f="s" value="${esc(p.s)}" aria-label="はじまり"><input type="time" data-f="e" value="${esc(p.e)}" aria-label="おわり"><select data-f="w" aria-label="時数の数え方">${opt(1, '1時間', r3(p.w))}${opt(.333, '1/3時間', r3(p.w))}${opt(.5, '半分', r3(p.w))}${opt(0, '数えない', r3(p.w))}</select><button class="x" data-a="rm" aria-label="消す">×</button></div>`;
const r3 = w => Math.floor(w * 1000) / 1000;
const mdIn = s => s ? +s.slice(0, 2) + '/' + +s.slice(3) : '';
const vcRow = v => `<div class="pr v"><input data-f="name" value="${esc(v.name)}" aria-label="休みの名前"><input data-f="from" value="${mdIn(v.from)}" placeholder="7/21" aria-label="はじまり"><input data-f="to" value="${mdIn(v.to)}" placeholder="8/31" aria-label="おわり"><button class="x" data-a="rm" aria-label="消す">×</button></div>`;
const parseMd = s => { const m = s.normalize('NFKC').match(/^(\d{1,2})\D+(\d{1,2})/); return m && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= 31 ? pad(m[1]) + '-' + pad(m[2]) : ''; };
function saveSet() {
  if (!$('#sc')) return;
  const cf = conf(), f = (r, n) => r.querySelector(`[data-f=${n}]`).value.trim(), n = Object.assign({}, cf);
  n.cls = val('#sc');
  n.tracks = $$('#trs .tr').map(r => ({ name: f(r, 'name'), grade: +f(r, 'grade') }));
  const ps = $$('#prs .pr').map(r => ({ id: r.dataset.id, name: f(r, 'name') || '–', s: f(r, 's'), e: f(r, 'e'), w: +f(r, 'w') === .333 ? 1 / 3 : +f(r, 'w') }));
  if (ps.length) n.periods = ps.sort((a, b) => (a.s || '99').localeCompare(b.s || '99'));
  n.days = $('#sat').checked ? 6 : 5;
  const vs = $$('#vcs .pr').map(r => ({ name: f(r, 'name') || '休み', from: parseMd(f(r, 'from')), to: parseMd(f(r, 'to')) }));
  if (vs.some(v => !v.from || !v.to)) toast('日付が読めない長期休みは保存していません（例：7/21）');
  n.vac = vs.filter(v => v.from && v.to);
  n.extra = [...new Set(val('#sx').split(/[、,，\n]/).map(s => s.trim()).filter(s => s && !(s in SUBJ)))];
  if (put({ set: n })) toast('設定を保存しました', 1);
}
function editTargets() {
  const cf = conf(), fy = fyOf(cur);
  sheet('時数のめやす・これまでの時数', `<p class="sub">めやすは国の標準時数です。学校の計画に合わせて書きかえられます。「これまで」は、このアプリを使いはじめる前に実施した${fy}年度の時数です。</p>${cf.tracks.map((t, k) => { const st = STD[t.grade] || {}, tg = Object.assign({}, st, (cf.targets || {})[k]), ca = ((cf.carry || {})[fy] || {})[k] || {}, ss = [...new Set([...Object.keys(st), ...Object.keys(tg), ...cf.extra])]; return `${cf.tracks.length > 1 ? `<h3>${esc(trackName(t, k))}</h3>` : ''}<table><tr><th>教科</th><th>めやす</th><th>これまで</th></tr>${ss.map(s => `<tr><td>${esc(s)}</td><td><input type="number" step="any" min="0" style="width:90px" data-tg="${k}|${esc(s)}" value="${tg[s] || ''}" aria-label="${esc(s)}のめやす"></td><td><input type="number" step="any" min="0" style="width:90px" data-ca="${k}|${esc(s)}" value="${ca[s] || ''}" aria-label="${esc(s)}のこれまで"></td></tr>`).join('')}</table>`; }).join('')}`,
    () => {
      const tg = {}, ca = {};
      $$('#dlg [data-tg]').forEach(e => { const [k, s] = e.dataset.tg.split('|'); if (+e.value !== ((STD[cf.tracks[k].grade] || {})[s] || 0)) (tg[k] = tg[k] || {})[s] = +e.value; });
      $$('#dlg [data-ca]').forEach(e => { const [k, s] = e.dataset.ca.split('|'); if (+e.value) (ca[k] = ca[k] || {})[s] = +e.value; });
      put({ set: Object.assign({}, conf(), { targets: tg, carry: Object.assign({}, cf.carry, { [fy]: ca }) }) });
    });
}

/* ---------- Googleドライブで合わせる ---------- */
let syncErr = '', syncing = false, again = false, syncT;
const URL_OK = /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/;
const syncHelp = () => `<p class="sub">自分のGoogleドライブを通して、同じ週案を2台以上で使えます。最初の1回だけ準備がいります（パソコンがおすすめ）。</p><ol><li><button class="btn" data-a="copyGs">コードをコピー</button></li><li><a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener">script.google.com をひらき</a>、中身を全部消してはり付け、保存する</li><li>右上の「デプロイ」→「新しいデプロイ」→ 種類は「ウェブアプリ」。実行するユーザーは「自分」、アクセスできるユーザーは「全員」にして「デプロイ」。許可を求められたら進む</li><li>出てきた「ウェブアプリのURL」をここにはる<input id="gu" placeholder="https://script.google.com/macros/s/…/exec" style="width:100%"><button class="btn main" data-a="linkUp" style="margin-top:6px">つなぐ</button></li></ol><details><summary>2台目のとき</summary><p class="sub">1台目の「もう1台をつなぐ」で出るリンクをはってください。</p><input id="gl" style="width:100%" placeholder="https://…#link=…"><button class="btn" data-a="link2" style="margin-top:6px">つなぐ</button></details>`;
function token() { let t = ls('shuan-token'); if (!t) { t = [...crypto.getRandomValues(new Uint8Array(18))].map(b => b.toString(16).padStart(2, '0')).join(''); ls('shuan-token', t); } return t; }
function syncLabel() { const b = $('#sync'), on = mode === 'own' && ls(LINK); b.hidden = !on; b.textContent = syncing ? '☁ …' : syncErr ? '⚠ 未同期' : '☁ 同期ずみ'; }
function syncSoon() { if (ls(LINK)) { clearTimeout(syncT); syncT = setTimeout(sync, 2500); } }
async function sync() {
  const lk = json(ls(LINK), null); if (!lk || mode !== 'own') return false;
  if (syncing) { again = true; return false; }
  syncing = true; syncLabel(); const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 40000);
  try {
    const r = await fetch(lk.url, { method: 'POST', body: JSON.stringify({ token: lk.token, action: 'sync', recs }), signal: ac.signal });
    const j = JSON.parse(await r.text()); if (!j.ok) throw new Error(j.error || '');
    if (mode === 'own' && merge(j.recs)) { ls(KEY, JSON.stringify(recs)); softRender(); }
    syncErr = ''; ls('shuan-synced', String(Date.now()));
  } catch (e) { syncErr = /合言葉/.test(e.message) ? '合言葉がちがいます。コードをもう一度コピーして、はり直してください' : navigator.onLine === false ? '電波がありません。つながったら自動で合わせます' : 'Googleドライブとつながりませんでした。URLと「アクセスできるユーザー：全員」をたしかめてください'; }
  clearTimeout(tm); syncing = false; syncLabel();
  if (again) { again = false; syncSoon(); }
  return !syncErr;
}
const linkText = () => location.href.split('#')[0] + '#link=' + encodeURIComponent(btoa(ls(LINK)));
function readLink(s) { try { const j = JSON.parse(atob(decodeURIComponent(s.split('#link=')[1].trim()))); return URL_OK.test(j.url) && /^\w{20,}$/.test(j.token) ? { url: j.url, token: j.token } : null; } catch (e) { return null; } }
async function connect(lk, second) {
  if (mode !== 'own') enter('own', true);
  if (second && recs.set) recs.set.t = 1;   // 2台目では、1台目の設定を優先する
  ls(LINK, JSON.stringify(lk)); ls('shuan-token', lk.token); toast('つないでいます…');
  const ok = await sync(); if (!ok) { const e = syncErr; ls(LINK, null); syncErr = ''; toast(e); render(); return; }
  closeSheet(true); render(); toast('つながりました。これからは自動で合わせます');
}
/* アプリを切りかえたり閉じたりしても、書きかけを失わない */
function flush() { if ($('#dlg').open && onClose) onClose(); const n = $('#wnote'); if (n) { clearTimeout(noteT); saveNote(n); } }
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') return sync(); flush(); if (syncT) { clearTimeout(syncT); syncT = 0; sync(); } });
addEventListener('online', sync);

/* ---------- はじめる・見本 ---------- */
function enter(m, quiet) {
  closeSheet(true); mode = m; tab = 'week'; view = 'week'; moving = null; undoStack = []; track = 0; ls(MODE, m);
  if (m === 'own') {
    recs = json(ls(KEY), {}); cur = today(); if (dow(cur) === 0 || dow(cur) === 6) cur = addDays(monday(cur), 7);
    render(); sync(); if (!quiet && !recs.set) settings();
  } else { cur = buildSample(m); render(); }
}

/* ---------- 押したとき ---------- */
const A = {
  tab: b => { tab = b.dataset.to; moving = null; render(); scrollTo(0, 0); },
  view: b => { view = b.dataset.to; render(); }, nav: b => { flip(+b.dataset.to); }, now: () => { cur = today(); render(); },
  day: b => { cur = b.dataset.to; view = 'day'; render(); }, print: () => print(),
  undo: () => { $('#toast').hidden = true; if (undo()) { render(); toast('1つもどしました'); } },
  own: () => enter('own'), sample: b => enter(b.dataset.to),
  close: () => { closeSheet(); render(); }, settings: b => { settings(b.dataset.to); }, base: () => { closeSheet(); editBase(); },
  tick: b => { const e = b.closest('.cell'), { d, slot } = e.dataset, c = Object.assign({}, cell(d, slot)); if (c.done) delete c.done; else c.done = true; put({ [ck(d, slot)]: c }); render(); },
  cs: b => { readCell(); ed.c.s = ed.c.s === b.dataset.to ? '' : b.dataset.to; const u = get(ed.c.u); if (u && u.s !== ed.c.s) { delete ed.c.u; delete ed.c.un; delete ed.c.n; } drawCell(); },
  clear: () => { closeSheet(true); if (put({ [ck(ed.d, ed.slot)]: { s: '' } })) toast('空きコマにしました', 1); render(); },
  toBase: () => { closeSheet(true); if (put({ [ck(ed.d, ed.slot)]: null })) toast('基本時間割にもどしました', 1); render(); },
  delay: () => { closeSheet(); const r = delay(ed.d, ed.slot); toast(r.left ? '年度末までに空いているコマがなく、送れませんでした' : `内容を後ろへ送りました（${mdw(r.last)}まで）`, !r.left); render(); },
  pull: () => { closeSheet(); const n = pullUp(ed.d, ed.slot); toast(n ? `後ろの内容を${n}コマ分つめました` : '後ろに内容の入ったコマがありません', n); render(); },
  flow: () => { closeSheet(); const c = ed.c; toast(fillMsg(fillUnit(c.u, ed.k, ed.d, c.n + 1, ed.slot)), 1); render(); },
  moveStart: () => { closeSheet(); const c = cell(ed.d, ed.slot); if (c) moving = { d: ed.d, slot: ed.slot, name: c.s || c.t }; view = 'week'; render(); },
  moveEnd: () => { moving = null; render(); },
  allDone: () => { const ch = {}; eachCell(cur, cur, (d, x, c) => { if (!c.done) ch[ck(d, x.slot)] = Object.assign({}, c, { done: true }); }); if (put(ch)) toast('この日を実施ずみにしました', 1); render(); },
  missDone: () => { const ch = {}; eachCell(fyOf(cur) + '-04-01', addDays(today(), -1), (d, x, c) => { if (!c.done && c.s) ch[ck(d, x.slot)] = Object.assign({}, c, { done: true }); }); if (put(ch)) toast('まとめて実施ずみにしました', 1); render(); },
  openDay: () => { put({ ['d:' + cur]: { off: false } }); render(); },
  closeDay: () => { sheet(mdw(cur) + ' を休みにする', '<label class="f"><span>理由（なくてもOK）</span><input id="dn" placeholder="学級閉鎖、振替休業日など"></label><div class="row"><button class="btn main" data-a="closeDo" data-to="1">休みにして、内容は後ろへ送る</button><button class="btn" data-a="closeDo">休みにするだけ</button></div>'); },
  closeDo: b => { const n = val('#dn'), s = !!b.dataset.to; closeSheet(true); const r = closeDay(cur, n, s); toast(r.left ? '年度末までに空いているコマがなく、送れませんでした' : '休みにしました', !r.left); render(); },
  libS: b => { libS = b.dataset.to; render(); }, unit: b => editUnit(b.dataset.to),
  pour: () => { const f = val('#ud') || today(), n = Math.max(1, parseInt(val('#ufrom')) || 1), k = +(val('#utr') || 0); if (!ed.save()) { toast('単元名を書いてください'); return; } const r = fillUnit(ed.unit, k, f, n); closeSheet(true); if (r.count) { cur = r.from; tab = 'week'; view = 'week'; } render(); toast(fillMsg(r), r.count); },
  delUnit: () => { const id = ed.unit, u = get(id); closeSheet(true); put({ [id]: null }); toast(`「${u.name}」を消しました（週案に入れた分は残ります）`, 1); render(); },
  ev: b => editEvents(b.dataset.to), ev1: b => editEvent(b.dataset.to, b.dataset.day),
  task: b => b.dataset.to ? editTask(b.dataset.to) : b.dataset.new || view === 'day' && tab === 'week' ? editTask('', b.dataset.day) : dayTasks(b.dataset.day),
  memo: b => editMemo(b.dataset.to), del: b => { closeSheet(true); if (put({ [b.dataset.to]: null })) toast('消しました', 1); render(); },
  track: b => { track = +b.dataset.to; render(); },
  rm: b => b.parentElement.remove(), addTr: () => $('#trs').insertAdjacentHTML('beforeend', trRow({ name: '', grade: 5 }, 1)),
  addPr: () => $('#prs').insertAdjacentHTML('beforeend', prRow({ id: uid(), name: '', s: '', e: '', w: 1 })), addVc: () => $('#vcs').insertAdjacentHTML('beforeend', vcRow({ name: '' })),
  copyGs: async () => { try { const t = fetch('shuan-renkei.gs').then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => t.replace('__TOKEN__', token())); try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': t.then(x => new Blob([x], { type: 'text/plain' })) })]); } catch (e) { await navigator.clipboard.writeText(await t); } toast('コードをコピーしました'); } catch (e) { toast('コピーできませんでした。もう一度おしてください'); } },
  linkUp: () => { const u = val('#gu'); if (!URL_OK.test(u)) return toast('…/exec で終わるウェブアプリのURLをはってください'); saveSet(); connect({ url: u, token: token() }); },
  link2: () => { const l = readLink(val('#gl')); if (!l) return toast('リンクが読めません。1台目のリンクを全部コピーしてください'); closeSheet(true); connect(l, true); },
  syncNow: async () => { toast('合わせています…'); toast(await sync() ? '最新の状態に合わせました' : syncErr || '合わせている途中です'); },
  showLink: () => { const u = linkText(), q = qrcode(0, 'L'); q.addData(u); q.make(); $('#lk').innerHTML = `<div class="qr">${q.createSvgTag({ cellSize: 4, margin: 8, scalable: true })}</div><p class="sub">iPhoneのカメラで読むと、Safariでつながります。ホーム画面に追加したアプリで使うときは、リンクをコピーして、そのアプリの設定の「2台目のとき」にはってください。このリンクを持っている人は週案を見られるので、ほかの人には見せないでください。</p><button class="btn" data-a="copyLink">リンクをコピー</button>`; },
  copyLink: async () => { try { await navigator.clipboard.writeText(linkText()); toast('コピーしました'); } catch (e) { toast('コピーできませんでした'); } },
  unlink: () => { ls(LINK, null); syncErr = ''; closeSheet(); render(); toast('つなぐのをやめました。この端末のデータは残っています'); },
  export: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'shuan', recs })], { type: 'application/json' })); a.download = '週案ノート_' + today() + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9999); }
};
function flip(n) { cur = addDays(cur, n * (view === 'week' ? 7 : 1)); if (view === 'day') while (dow(cur) === 0 || (dow(cur) === 6 && conf().days < 6)) cur = addDays(cur, n); render(); }
function tapCell(e) {
  const { d, slot } = e.dataset; if (e.classList.contains('off')) return;
  if (!moving) return editCell(d, slot);
  const ok = swap(moving, { d, slot }); moving = null; render(); if (ok) toast('動かしました', 1);
}
document.addEventListener('click', e => {
  if (Date.now() < noClick) { e.preventDefault(); return; }
  const b = e.target.closest('[data-a]'); if (b) { if (moving && b.dataset.a === 'tick') return tapCell(b.closest('.cell')); return A[b.dataset.a](b); }
  const c = e.target.closest('.cell'); if (c && !e.target.closest('a')) tapCell(c);
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('cell')) { e.preventDefault(); tapCell(e.target); }
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !$('#dlg').open) { e.preventDefault(); A.undo(); }
  if (e.key === 'Escape' && moving) A.moveEnd();
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'smp') enter(t.value);
  else if (t.id === 'jump' && t.value) { cur = t.value; render(); }
  else if (t.dataset.task) { put({ [t.dataset.task]: Object.assign({}, get(t.dataset.task), { done: t.checked }) }); if ($('#dlg').open) t.closest('.task').classList.toggle('ok', t.checked); else render(); }
  else if (t.id === 'cu') { const id = t.value; if (id) $('#cn').value = nextN(id, ed.d + ':' + ed.slot); readCell(); drawCell(); }
  else if (t.id === 'cn') { readCell(); drawCell(); }
  else if (t.id === 'bk') { const k = t.value; closeSheet(true); editBase(k); }
  else if (t.id === 'imp' && t.files[0]) t.files[0].text().then(s => { const j = json(s, {}); if (j.app !== 'shuan' || !j.recs) return toast('週案ノートの控えではないようです'); closeSheet(true); const n = merge(j.recs); persist(); render(); toast(n ? '控えを読みこみました（新しいほうを残しています）' : '新しい内容はありませんでした'); });
});
let noteT;
const saveNote = t => put({ ['w:' + t.dataset.w]: { note: t.value } }, false);
document.addEventListener('input', e => { if (e.target.id === 'wnote') { clearTimeout(noteT); const t = e.target; t.nextElementSibling.textContent = t.value; noteT = setTimeout(() => saveNote(t), 500); } });
document.addEventListener('focusout', e => { if (e.target.id === 'wnote') { clearTimeout(noteT); saveNote(e.target); } if (later) { later = false; setTimeout(softRender, 300); } });
document.addEventListener('submit', e => { if (e.target.id !== 'tform') return; e.preventDefault(); const t = $('#tnew').value.trim(); if (t) { put({ ['tk:' + uid()]: { t, d: $('#tdate').value, at: Date.now() } }); render(); $('#tnew').focus(); } });

/* ---------- コマを引っぱって動かす（マウスはそのまま、指は長押し） ---------- */
function dragStart(el, x, y) {
  const g = el.cloneNode(true); g.id = 'ghost'; document.body.append(g);
  drag = { d: el.dataset.d, slot: el.dataset.slot, g, over: null, edge: 0 };
  getSelection().removeAllRanges(); $('#toast').hidden = true; if (navigator.vibrate) navigator.vibrate(15); dragMove(x, y);
}
function mark() { $$('#grid .cell').forEach(c => { const me = c.dataset.d === drag.d && c.dataset.slot === drag.slot; c.classList.toggle('src', me); }); }
function dragMove(x, y) {
  drag.x = x; drag.y = y; drag.g.style.left = x + 'px'; drag.g.style.top = y + 'px'; mark();
  const el = document.elementFromPoint(x, y), c = el && el.closest('#grid .cell:not(.off)'), a = el && el.closest('.arr');
  if (drag.over && drag.over !== c) drag.over.classList.remove('drop'); drag.over = c || null; if (c) c.classList.add('drop');
  const r = $('#grid').getBoundingClientRect(), m = Math.min(24, innerWidth * .04), dir = a ? +a.dataset.to : x < Math.max(r.left, 0) + m ? -1 : x > Math.min(r.right, innerWidth) - m ? 1 : 0;
  if (dir !== drag.dir) { clearTimeout(drag.edge); drag.dir = dir; if (dir) turn(dir); }
}
function turn(dir) { drag.edge = setTimeout(() => { if (!drag) return; flip(dir); drag.over = null; dragMove(drag.x, drag.y); turn(dir); }, 750); }
function dragEnd(ok) {
  const D = drag; clearTimeout(D.edge); D.g.remove(); drag = null; noClick = Date.now() + 400;
  const done = ok && D.over && swap(D, D.over.dataset); render(); if (done) toast('動かしました', 1);
}
const grab = e => { const c = e.target.closest && e.target.closest('#grid .cell'); return c && !moving && !c.matches('.off,.none') ? c : null; };
document.addEventListener('mousedown', e => {
  const c = grab(e); if (!c || e.button || e.target.closest('.tick')) return; const x = e.clientX, y = e.clientY;
  const mv = m => { if (!drag && Math.hypot(m.clientX - x, m.clientY - y) > 6) dragStart(c, m.clientX, m.clientY); else if (drag) { m.preventDefault(); dragMove(m.clientX, m.clientY); } };
  const key = k => { if (k.key === 'Escape' && drag) { off(); dragEnd(false); } };
  const off = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); removeEventListener('keydown', key); };
  const up = () => { off(); if (drag) dragEnd(true); };
  addEventListener('mousemove', mv); addEventListener('mouseup', up); addEventListener('keydown', key);
});
document.addEventListener('touchstart', e => {
  const c = grab(e); if (!c || e.touches.length > 1 || drag) return; const el = e.target, t = e.touches[0], x = t.clientX, y = t.clientY;
  let tm = setTimeout(() => { tm = 0; dragStart(c, x, y); }, 380);
  const mv = m => { const p = m.touches[0]; if (drag) { m.preventDefault(); dragMove(p.clientX, p.clientY); } else if (Math.hypot(p.clientX - x, p.clientY - y) > 8) clearTimeout(tm); };
  const end = m => { clearTimeout(tm); el.removeEventListener('touchmove', mv); el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', end); if (drag) { if (m.cancelable) m.preventDefault(); dragEnd(m.type === 'touchend'); } };
  // 週をめくると元のコマは画面から消えるので、指を置いた要素そのもので受け取り続ける
  el.addEventListener('touchmove', mv, { passive: false }); el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
}, { passive: true });
document.addEventListener('contextmenu', e => { if (e.target.closest('#grid')) e.preventDefault(); });

/* ---------- 起動 ---------- */
if (mode) enter(mode, true); else render();
if (location.hash.startsWith('#link=')) {
  const l = readLink(location.hash); history.replaceState(null, '', location.pathname);
  if (l && confirm('この端末を、1台目と同じ週案につなぎますか？\n（自分で出したリンクのときだけ「OK」）')) connect(l, true); else if (!l) toast('つなぐリンクが読めませんでした');
}
let day0 = today(); setInterval(() => { if (today() !== day0) { day0 = today(); softRender(); } }, 60000);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
