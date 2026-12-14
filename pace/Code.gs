/**
 * ペースランニング・トラッカー GAS Backend
 * 既存の「記録データ」シートとの互換性を保ったまま改良
 */

const SHEET_NAME = '記録データ';
const HEADERS = ['日時', 'No', '年', '組', '番', '名前', '合計タイム', '秒換算', '詳細データ'];

function doGet() {
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1')
    .setTitle('ペースランニング・トラッカー')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length)
      .setBackground('#0F172A').setFontColor('#FFFFFF').setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/**
 * 記録をスプレッドシートに保存（同時保存でも行が壊れないようロック）
 */
function saveRunningRecord(data) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    const dateStr = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm');
    const total = Number(data.totalTime) || 0;
    sheet.appendRow([
      "'" + dateStr, // 文字列のまま保存（Date 型にさせない）
      Number(data.id) + 1,
      data.grade,
      data.class,
      data.number,
      data.name,
      formatTimeSeconds(total),
      total,
      JSON.stringify({
        laps: data.laps,
        targets: data.lapTargets,
        baseTotalSec: data.baseTotalSec
      })
    ]);
  } finally {
    lock.releaseLock();
  }
  return fetchAllRecords();
}

/**
 * 過去の記録をすべて取得（新しい順）
 * ※ google.script.run は Date 型を返せないため、すべて文字列/数値に変換して返す
 */
function fetchAllRecords() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet || sheet.getLastRow() < 2) return [];

  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, HEADERS.length).getValues();

  return values.map(function (row, i) {
    let detail = {};
    try { detail = JSON.parse(row[8]) || {}; } catch (e) {}
    const targets = detail.targets || [];
    const date = row[0] instanceof Date
      ? Utilities.formatDate(row[0], 'Asia/Tokyo', 'yyyy/MM/dd HH:mm')
      : String(row[0]);

    return {
      rowId: i + 2,
      date: date,
      id: Number(row[1]) - 1,
      studentInfo: {
        grade: String(row[2]),
        class: String(row[3]),
        number: String(row[4]),
        name: String(row[5])
      },
      totalTime: Number(row[7]) || 0,
      laps: detail.laps || [],
      lapTargets: targets,
      baseTotalSec: detail.baseTotalSec != null
        ? Number(detail.baseTotalSec)
        : targets.reduce(function (a, b) { return a + Number(b); }, 0),
      isSaved: true
    };
  }).reverse();
}

function formatTimeSeconds(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return mins + ':' + ('0' + secs).slice(-2);
}
