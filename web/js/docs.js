// 資料と引継ぎ: フォルダをたどる画面。2つは同じ作りで、見るシートだけが違う
const FOLDER_SETS = {
  docs: { name: '資料', folders: '資料フォルダ', files: '資料' },
  handover: { name: '引継ぎ', folders: '引継ぎフォルダ', files: '引継ぎ資料' },
};
const FILE_TYPES = ['ドキュメント', 'シート', 'PDF', '写真', 'その他'];

function docsScreen(data, [folderId]) {
  return folderScreen(data, 'docs', folderId);
}

function handoverScreen(data, [folderId]) {
  if (!data.引継ぎ資料) return { title: '引継ぎ', html: '<p class="empty">この画面は幹部だけが見られます。</p>' };
  return folderScreen(data, 'handover', folderId);
}

// 一番上からそのフォルダまでの道順。親の指定が輪になっていても止まるようにしている
function folderPath(folders, folder) {
  const path = [];
  for (let f = folder; f && !path.includes(f); f = folders.find(x => x.ID === f.親フォルダID)) path.unshift(f);
  return path;
}

function folderScreen(data, route, folderId) {
  const set = FOLDER_SETS[route];
  const folders = data[set.folders];
  const files = data[set.files];
  const current = folders.find(f => f.ID === folderId);
  const here = current ? current.ID : '';
  const path = folderPath(folders, current);

  const children = folders.filter(f => (f.親フォルダID || '') === here).sort((a, b) => a.並び順 - b.並び順);
  const inside = files.filter(d => (d.フォルダID || '') === here);
  const count = id => folders.filter(f => f.親フォルダID === id).length + files.filter(d => d.フォルダID === id).length;

  const crumbs = path.map(f => ' › ' + (f === current ? esc(f.フォルダ名)
    : `<a href="${link(route, f.ID)}">${esc(f.フォルダ名)}</a>`)).join('');
  const folderList = list(children, f => `<a class="rowlink row" href="${link(route, f.ID)}">
    <span class="name">${esc(f.フォルダ名)}</span><span class="sub">${count(f.ID)}件 ›</span></a>`);
  const fileList = list(inside, d => `
    <div class="row">${outLink(d.URL, d.タイトル, 'name')}<span class="right">${badge(d.種類 || 'ファイル')}${actionButton('file-edit', '編集', { route, id: d.ID })}</span></div>
    ${d.備考 ? `<p class="pre">${esc(d.備考)}</p>` : ''}
    <p class="sub">追加: ${esc(shortDate(d.追加日))} ${esc(d.追加者)}</p>`);

  return {
    title: current ? current.フォルダ名 : set.name,
    back: current && (current.親フォルダID ? link(route, current.親フォルダID) : link(route)),
    html: `
      ${current ? `<p class="crumbs"><a href="${link(route)}">${set.name}</a>${crumbs}</p>` : ''}
      <div class="actions">${actionButton('file-add', '＋ ファイル', { route, folder: here })}${actionButton('folder-add', '＋ フォルダ', { route, folder: here })}${
        current ? actionButton('folder-edit', 'このフォルダを編集', { route, id: here }) : ''}</div>
      ${children.length ? folderList : ''}
      ${inside.length ? '<h2>ファイル</h2>' + fileList : ''}
      ${!children.length && !inside.length ? '<p class="empty">このフォルダにはまだ何もありません。</p>' : ''}`,
  };
}

// フォルダの選択肢（「総会 › 会計報告」のような道順で表示）。exclude とその中のフォルダは選べない
function folderChoices(folders, exclude) {
  const choices = [['', '（一番上）']];
  folders.forEach(f => {
    const path = folderPath(folders, f);
    if (exclude && path.some(p => p.ID === exclude)) return;
    choices.push([f.ID, path.map(p => p.フォルダ名).join(' › ')]);
  });
  return choices.sort((a, b) => a[0] === '' ? -1 : b[0] === '' ? 1 : a[1].localeCompare(b[1], 'ja'));
}

// 選択肢の表示名とIDを行き来するための小道具
function choiceField(name, label, choices, value) {
  return {
    field: { name, label, type: 'select', options: choices.map(c => c[1]), required: true },
    value: (choices.find(c => c[0] === (value || '')) || choices[0])[1],
    toId: shown => (choices.find(c => c[1] === shown) || choices[0])[0],
  };
}

function fileForm(data, route, file) {
  const set = FOLDER_SETS[route];
  const folder = choiceField('フォルダ', 'フォルダ', folderChoices(data[set.folders]), file.フォルダID);
  openForm({
    title: file.ID ? 'ファイルを編集' : 'ファイルを追加',
    values: { ...file, フォルダ: folder.value },
    fields: [
      { name: 'タイトル', required: true },
      { name: 'URL', type: 'url', required: true, help: 'Driveでファイルを開き、「共有」→「リンクをコピー」したURL' },
      { name: '種類', type: 'select', options: FILE_TYPES, required: true, value: 'ドキュメント' },
      folder.field,
      { name: '追加者', suggest: memberNames(data), value: myName() },
      { name: '備考', type: 'textarea', rows: 2 },
    ],
    onSubmit: ({ フォルダ, ...values }) => saveRecord(set.files, { ...values, フォルダID: folder.toId(フォルダ), ID: file.ID }),
    onDelete: file.ID && (() => removeRecord(set.files, file.ID)),
    deleteMessage: `「${file.タイトル}」をアプリの一覧から削除しますか？（Driveのファイル自体は消えません）`,
  });
}

function folderForm(data, route, folder) {
  const set = FOLDER_SETS[route];
  const parent = choiceField('親フォルダ', '入れる場所', folderChoices(data[set.folders], folder.ID), folder.親フォルダID);
  openForm({
    title: folder.ID ? 'フォルダを編集' : 'フォルダを作る',
    values: { ...folder, 親フォルダ: parent.value },
    fields: [
      { name: 'フォルダ名', required: true },
      parent.field,
      { name: '並び順', type: 'number', help: '小さい数ほど上に表示されます' },
    ],
    onSubmit: ({ 親フォルダ, ...values }) => saveRecord(set.folders, { ...values, 親フォルダID: parent.toId(親フォルダ), ID: folder.ID }),
    onDelete: folder.ID && (async () => {
      const result = await removeRecord(set.folders, folder.ID);
      location.hash = folder.親フォルダID ? link(route, folder.親フォルダID) : link(route);
      return result;
    }),
    deleteMessage: `フォルダ「${folder.フォルダ名}」を削除しますか？（中が空のときだけ削除できます）`,
  });
}

ACTIONS['file-add'] = (d, data) => fileForm(data, d.route, { フォルダID: d.folder });
ACTIONS['file-edit'] = (d, data) => fileForm(data, d.route, data[FOLDER_SETS[d.route].files].find(f => f.ID === d.id) || {});
ACTIONS['folder-add'] = (d, data) => {
  const siblings = data[FOLDER_SETS[d.route].folders].filter(f => (f.親フォルダID || '') === d.folder);
  folderForm(data, d.route, { 親フォルダID: d.folder, 並び順: siblings.length + 1 });
};
ACTIONS['folder-edit'] = (d, data) => folderForm(data, d.route, data[FOLDER_SETS[d.route].folders].find(f => f.ID === d.id) || {});
