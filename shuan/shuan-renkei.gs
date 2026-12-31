/**
 * 週案ノート × Googleドライブ
 * 自分のGoogleドライブに「週案ノートのデータ.json」を1つ作り、パソコンとiPhoneで同じ週案を使えるようにします。
 *
 * 使い方（くわしくはアプリの「設定」→「パソコンとiPhoneでいっしょに使う」）
 *  1. script.google.com で新しいプロジェクトを作り、このコードを全部貼り付けて保存
 *  2. デプロイ → 新しいデプロイ → 種類「ウェブアプリ」
 *     次のユーザーとして実行：自分 / アクセスできるユーザー：全員
 *  3. 出てきた「ウェブアプリのURL」をアプリに貼る
 *
 * 下の合言葉を知っている自分のアプリだけが読み書きできます。
 */
const TOKEN = '__TOKEN__';
const FILE = '週案ノートのデータ.json';

function doGet() { return out({ ok: true, app: 'shuan' }); }

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const req = JSON.parse(e.postData.contents);
    if (TOKEN.length < 20 || req.token !== TOKEN) return out({ ok: false, error: '合言葉がちがいます' });
    if (req.action !== 'sync') return out({ ok: false, error: 'unknown action' });
    lock.waitLock(20000);
    const file = dataFile(), mine = req.recs || {};
    const s = file.getBlob().getDataAsString('UTF-8');
    const all = s ? JSON.parse(s) : {}; // こわれていたらここで止まり、上書きしない
    let changed = false;
    Object.keys(mine).forEach(function (k) {
      if (!all[k] || mine[k].t > all[k].t) { all[k] = mine[k]; changed = true; }
    });
    if (changed) file.setContent(JSON.stringify(all));
    const news = {};
    Object.keys(all).forEach(function (k) { if (!mine[k] || all[k].t > mine[k].t) news[k] = all[k]; });
    return out({ ok: true, recs: news });
  } catch (err) {
    return out({ ok: false, error: String((err && err.message) || err) });
  } finally { lock.releaseLock(); }
}

function dataFile() {
  const pr = PropertiesService.getScriptProperties(), id = pr.getProperty('file');
  if (id) {
    const f = DriveApp.getFileById(id);
    if (!f.isTrashed()) return f;
  }
  const f = DriveApp.createFile(FILE, '{}', 'application/json');
  pr.setProperty('file', f.getId());
  return f;
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
