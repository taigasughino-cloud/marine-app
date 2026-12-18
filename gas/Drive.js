// Driveまわり: 練習動画の日付フォルダと、備品の写真

// 予定の日付の動画フォルダを用意する（「練習動画2026」の中の「12.15」）。すでにあれば何もしない
function ensureVideoFolder(ymd, category) {
  if (VIDEO_CATEGORIES.indexOf(category) < 0) return null;
  const m = String(ymd).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  if (readSheet('動画フォルダ').some(v => v.日付 === ymd)) return null;

  const rootId = prop('VIDEO_ROOT_FOLDER_ID');
  if (!rootId) return '動画フォルダの置き場所（VIDEO_ROOT_FOLDER_ID）が設定されていません。';
  const yearFolder = findOrCreateFolder(DriveApp.getFolderById(rootId), '練習動画' + m[1]);
  const dayFolder = findOrCreateFolder(yearFolder, m[2] + '.' + m[3]);

  const def = SHEETS['動画フォルダ'];
  const sheet = sheetFor('動画フォルダ');
  writeRow(sheet, headerOf(sheet), def, sheet.getLastRow() + 1,
    { ID: newId(def.prefix), 日付: ymd, フォルダURL: dayFolder.getUrl() });
  return null;
}

function findOrCreateFolder(parent, name) {
  const found = parent.getFoldersByName(name);
  return found.hasNext() ? found.next() : parent.createFolder(name);
}

// 毎日早朝に動かす処理。シートに直接書かれた予定にも動画フォルダを用意する
function dailyJob() {
  withLock(() => {
    readSheet('予定').forEach(event => {
      const warning = safely(() => ensureVideoFolder(event.日付, event.カテゴリ), '動画フォルダを作れませんでした');
      if (warning) console.warn(event.日付 + ': ' + warning);
    });
  });
}

// 備品の写真を「マリン備品写真」フォルダに保存して、URLを返す
function uploadPhoto(file) {
  const folderId = prop('PHOTO_FOLDER_ID');
  if (!folderId) throw new Error('写真の保存先（PHOTO_FOLDER_ID）が設定されていません。');
  if (!/^image\//.test(String(file.mimeType || ''))) throw new Error('写真（画像）だけを送れます。');
  const bytes = Utilities.base64Decode(String(file.base64 || ''));
  if (bytes.length > 10 * 1024 * 1024) throw new Error('写真が大きすぎます（10MBまで）。');
  const name = String(file.name || '写真').replace(/[\\/:*?"<>|]/g, '_').slice(0, 100);
  const saved = DriveApp.getFolderById(folderId)
    .createFile(Utilities.newBlob(bytes, file.mimeType, formatNow('yyyyMMdd-HHmmss') + '_' + name));
  return { ok: true, url: saved.getUrl() };
}
