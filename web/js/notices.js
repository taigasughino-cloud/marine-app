// お知らせ: 新しいものが上
function sortedNotices(data) {
  return [...data.お知らせ].sort((a, b) => compareDate(b.投稿日時, a.投稿日時));
}

function noticesScreen(data) {
  return {
    title: 'お知らせ',
    html: list(sortedNotices(data), n => `
      <p class="name">${esc(n.タイトル)}</p>
      <p class="pre">${esc(n.本文)}</p>
      <p class="sub">${esc(shortDate(n.投稿日時))} ${esc(n.投稿者)}${n.更新日時 ? `（${esc(shortDate(n.更新日時))} 更新）` : ''}</p>`,
      'お知らせはまだありません。'),
  };
}
