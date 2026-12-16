// 船管理: 艇ごとのタブ。進行中の修理、セール、完了した修理
const REPAIR_COLORS = { '未対応': 'red', '修理中': 'blue', '修理完了': 'green' };

function boatsScreen(data, [selected]) {
  // 艇名はシートから数字で届くことがあるので、文字にそろえて比べる
  const names = data.艇.map(t => String(t.艇名));
  const current = names.includes(selected) ? selected : names[0];
  const boat = data.艇.find(t => String(t.艇名) === current);
  if (!boat) return { title: '船管理', html: '<p class="empty">艇はまだ登録されていません。</p>' };

  const repairs = data['破損・修理'].filter(r => String(r.艇) === current)
    .sort((a, b) => compareDate(b.発見日, a.発見日));
  const open = repairs.filter(r => r.ステータス !== '修理完了');
  const done = repairs.filter(r => r.ステータス === '修理完了');
  const sails = data.セール.filter(s => String(s.艇) === current);

  const sailCards = uniqueValues(sails, '用途').map(use => `
    <div class="card"><p class="name">${esc(use)}</p><dl>${sails.filter(s => s.用途 === use).map(s =>
      `<dt>${esc(s.種類)}</dt><dd>${esc(s.状態 || '記録なし')}${s.備考 ? '\n' + esc(s.備考) : ''}</dd>`).join('')}</dl></div>`).join('');

  return {
    title: '船管理',
    html: `${tabs(names.map(n => [n, link('boats', n)]), current)}
      ${boat.備考 ? `<p class="pre">${esc(boat.備考)}</p>` : ''}
      <h2>進行中の破損・修理</h2>
      ${list(open, repairItem, '進行中の破損・修理はありません。')}
      ${sails.length ? '<h2>セールの状態</h2>' + sailCards : ''}
      <details><summary>完了済みの修理（${done.length}件）</summary>
        ${list(done, repairItem, '完了した修理はありません。')}</details>`,
  };
}

function repairItem(r) {
  return `
    <div class="row"><span class="name">${esc(r.対象)}</span>${badge(r.ステータス, REPAIR_COLORS[r.ステータス])}</div>
    <p class="pre">${esc(r.内容)}</p>
    ${r.メモ ? `<p class="sub pre">${esc(r.メモ)}</p>` : ''}
    <p class="sub">発見: ${esc(shortDate(r.発見日))} ${esc(r.報告者)}${r.完了日 ? `　完了: ${esc(shortDate(r.完了日))}` : ''}</p>
    ${r.写真URL ? outLink(r.写真URL, '写真を見る') : ''}`;
}
