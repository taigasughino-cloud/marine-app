// 整備: 状態で色分けした一覧。船の破損・修理もここで管理する
const TASK_COLORS = { Do: 'red', Doing: 'blue', Done: 'green' };
const TASK_TARGETS = ['1110', '1051', '1152', 'うみなり', '備品', 'その他'];
const TASK_ORDER = ['Doing', 'Do', 'Done']; // 一覧での並び順

function sortTasks(rows) {
  return [...rows].sort((a, b) =>
    TASK_ORDER.indexOf(a.状態) - TASK_ORDER.indexOf(b.状態) || compareDate(b.更新日, a.更新日));
}

// アドレスは #/maintenance/状態/対象
function maintenanceScreen(data, [selected, target = '']) {
  const names = ['すべて', 'Do', 'Doing', 'Done'];
  const current = names.includes(selected) ? selected : 'すべて';
  const targets = [...new Set([...TASK_TARGETS, ...uniqueValues(data.整備, '対象').map(String)])];
  const rows = sortTasks(data.整備.filter(s =>
    (current === 'すべて' || s.状態 === current) && (!target || String(s.対象) === target)));

  return {
    title: '整備',
    html: tabs(names.map(n => [n, link('maintenance', n, target)]), current) + `
      <div class="filters"><label class="wide">対象
        <select id="task-target"><option value="">すべて</option>${targets.map(t =>
          `<option ${t === target ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label></div>
      ${list(rows, taskItem, 'この条件の項目はありません。')}`,
    mount() {
      document.getElementById('task-target').onchange = e => {
        location.hash = link('maintenance', current, e.target.value);
      };
    },
  };
}

function taskItem(s) {
  const people = [s.担当 && `担当: ${s.担当}`, s.報告者 && `報告: ${s.報告者}`].filter(Boolean).join('　') || '担当: 未定';
  return `
    <div class="row"><span class="name">${esc(s.項目)}</span>${badge(s.状態, TASK_COLORS[s.状態])}</div>
    ${s.メモ ? `<p class="pre">${esc(s.メモ)}</p>` : ''}
    <p class="sub">${s.対象 ? badge(s.対象) + ' ' : ''}${esc(people)}</p>
    <p class="sub">${s.発見日 ? `発見: ${esc(shortDate(s.発見日))}　` : ''}${s.完了日
      ? `完了: ${esc(shortDate(s.完了日))}` : `更新: ${esc(shortDate(s.更新日))}`}</p>
    ${s.写真URL ? outLink(s.写真URL, '写真を見る') : ''}`;
}
