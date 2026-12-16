// 資料と引継ぎ: フォルダをたどる画面。2つは同じ作りで、見るシートだけが違う
function docsScreen(data, [folderId]) {
  return folderScreen('docs', '資料', data.資料フォルダ, data.資料, folderId);
}

function handoverScreen(data, [folderId]) {
  if (!data.引継ぎ資料) return { title: '引継ぎ', html: '<p class="empty">この画面は幹部だけが見られます。</p>' };
  return folderScreen('handover', '引継ぎ', data.引継ぎフォルダ, data.引継ぎ資料, folderId);
}

function folderScreen(route, rootName, folders, files, folderId) {
  const current = folders.find(f => f.ID === folderId);
  const here = current ? current.ID : '';

  // 一番上までの道順。親の指定が輪になっていても止まるようにしている
  const path = [];
  for (let f = current; f && !path.includes(f); f = folders.find(x => x.ID === f.親フォルダID)) path.unshift(f);

  const children = folders.filter(f => (f.親フォルダID || '') === here).sort((a, b) => a.並び順 - b.並び順);
  const inside = files.filter(d => (d.フォルダID || '') === here);
  const count = id => folders.filter(f => f.親フォルダID === id).length + files.filter(d => d.フォルダID === id).length;

  const crumbs = path.map(f => ' › ' + (f === current ? esc(f.フォルダ名)
    : `<a href="${link(route, f.ID)}">${esc(f.フォルダ名)}</a>`)).join('');
  const folderList = list(children, f => `<a class="rowlink row" href="${link(route, f.ID)}">
    <span class="name">${esc(f.フォルダ名)}</span><span class="sub">${count(f.ID)}件 ›</span></a>`);
  const fileList = list(inside, d => `
    <div class="row">${outLink(d.URL, d.タイトル, 'name')}${badge(d.種類)}</div>
    ${d.備考 ? `<p class="pre">${esc(d.備考)}</p>` : ''}
    <p class="sub">追加: ${esc(shortDate(d.追加日))} ${esc(d.追加者)}</p>`);

  return {
    title: current ? current.フォルダ名 : rootName,
    back: current && (current.親フォルダID ? link(route, current.親フォルダID) : link(route)),
    html: `
      ${current ? `<p class="crumbs"><a href="${link(route)}">${rootName}</a>${crumbs}</p>` : ''}
      ${children.length ? folderList : ''}
      ${inside.length ? '<h2>ファイル</h2>' + fileList : ''}
      ${!children.length && !inside.length ? '<p class="empty">このフォルダにはまだ何もありません。</p>' : ''}`,
  };
}
