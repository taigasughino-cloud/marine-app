// ホーム: お知らせバナー、メニュー、リンク集
function homeScreen(data) {
  const today = toYmd(new Date());
  const banners = sortedNotices(data)
    .filter(n => isTrue(n.バナー表示) && (!n.掲載終了日 || n.掲載終了日 >= today));

  const next = data.予定.filter(y => y.日付 >= today).sort((a, b) => compareDate(a.日付, b.日付))[0];
  const openTasks = data.整備.filter(s => s.状態 !== 'Done');
  const boatNames = managedBoats(data).map(t => String(t.艇名));
  const openBoatTasks = openTasks.filter(s => boatNames.includes(String(s.対象))).length;
  const out = data.備品持出.filter(k => !k.返却日).length;

  // [アドレス, 名前, 補足]
  const tiles = [
    ['members', 'メンバー', `現役 ${activeMembers(data).length}人`],
    ['maintenance', '整備', `未完了 ${openTasks.length}件`],
    ['equipment', '備品', out ? `持出中 ${out}件` : `${data.備品.length}件`],
    ['calendar', '予定表', next ? `次は ${shortDate(next.日付)}` : '今後の予定なし'],
    ['boats', '船管理', `艇の未完了の整備 ${openBoatTasks}件`],
    ['docs', '資料', `${data.資料.length}件`],
    ['notices', 'お知らせ', `${data.お知らせ.length}件`],
    ['search', '検索', 'まとめて探す'],
  ];
  if (data.引継ぎ資料) tiles.push(['handover', '引継ぎ', '幹部のみ']);

  const links = [...data.リンク集].sort((a, b) => a.並び順 - b.並び順);
  return {
    title: '早稲田マリン',
    html: `
      ${banners.map(n => `<a class="notice" href="#/notices">
        <span class="name">${esc(n.タイトル)}</span><br>
        <span class="sub">${esc(shortDate(n.投稿日時))} ${esc(n.投稿者)}</span></a>`).join('')}
      <nav class="tiles" aria-label="メニュー">${tiles.map(([id, name, info]) =>
        `<a href="#/${id}"><span class="name">${name}</span><br><span class="sub">${esc(info)}</span></a>`).join('')}</nav>
      <h2>リンク集</h2>
      <div class="links">${links.map(l => outLink(l.URL, l.表示名)).join('')}</div>
      ${accountFooter()}`,
  };
}
