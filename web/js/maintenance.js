// 整備: 状態で色分けした一覧
const TASK_COLORS = { Do: 'red', Doing: 'blue', Done: 'green' };

function maintenanceScreen(data, [selected]) {
  const names = ['すべて', 'Do', 'Doing', 'Done'];
  const current = names.includes(selected) ? selected : 'すべて';
  const order = ['Doing', 'Do', 'Done']; // 「すべて」での並び順
  const rows = data.整備
    .filter(s => current === 'すべて' || s.状態 === current)
    .sort((a, b) => order.indexOf(a.状態) - order.indexOf(b.状態) || compareDate(b.更新日, a.更新日));

  return {
    title: '整備',
    html: tabs(names.map(n => [n, link('maintenance', n)]), current) + list(rows, s => `
      <div class="row"><span class="name">${esc(s.項目)}</span>${badge(s.状態, TASK_COLORS[s.状態])}</div>
      ${s.メモ ? `<p class="pre">${esc(s.メモ)}</p>` : ''}
      <p class="sub">担当: ${esc(s.担当 || '未定')}　更新: ${esc(shortDate(s.更新日))}</p>`,
      'この状態の項目はありません。'),
  };
}
