// 整備: 状態で色分けした一覧。船の破損・修理もここで管理する
const TASK_COLORS = { Do: 'red', Doing: 'blue', Done: 'green' };
const TASK_STATES = ['Do', 'Doing', 'Done'];
const TASK_TARGETS = ['1110', '1051', '1152', 'うみなり', '備品', 'その他'];
const TASK_ORDER = ['Doing', 'Do', 'Done']; // 一覧での並び順

function sortTasks(rows) {
  return [...rows].sort((a, b) =>
    TASK_ORDER.indexOf(a.状態) - TASK_ORDER.indexOf(b.状態) || compareDate(b.更新日, a.更新日));
}

// アドレスは #/maintenance/状態/対象
function maintenanceScreen(data, [selected, target = '']) {
  const names = ['すべて', ...TASK_STATES];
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
      ${addButton('task-add', '＋ 整備項目を追加', { target })}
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
  const next = TASK_STATES[TASK_STATES.indexOf(s.状態) + 1];
  return `
    <div class="row"><span class="name">${esc(s.項目)}</span>${badge(s.状態, TASK_COLORS[s.状態])}</div>
    ${s.メモ ? `<p class="pre">${esc(s.メモ)}</p>` : ''}
    <p class="sub">${s.対象 ? badge(s.対象) + ' ' : ''}${esc(people)}</p>
    <p class="sub">${s.発見日 ? `発見: ${esc(shortDate(s.発見日))}　` : ''}${s.完了日
      ? `完了: ${esc(shortDate(s.完了日))}` : `更新: ${esc(shortDate(s.更新日))}`}</p>
    ${s.写真URL ? outLink(s.写真URL, '写真を見る') : ''}
    <div class="actions">${actionButton('task-edit', '編集', { id: s.ID })}${next
      ? actionButton('task-advance', `${next} にする`, { id: s.ID, next }) : ''}</div>`;
}

// task は編集する行。新しく作るときは初期値（対象、起票元など）だけを入れて渡す
function taskForm(data, task) {
  const targets = [...new Set([...TASK_TARGETS, ...uniqueValues(data.整備, '対象').map(String)])];
  openForm({
    title: task.ID ? '整備項目を編集' : '整備項目を追加',
    values: task,
    fields: [
      { name: '項目', required: true },
      { name: '対象', type: 'select', options: targets, required: true, value: 'その他' },
      { name: '状態', type: 'radio', options: TASK_STATES, value: 'Do', help: 'Doneにした日が完了日として自動で記録されます' },
      { name: '担当', suggest: memberNames(data) },
      { name: '報告者', suggest: memberNames(data), value: task.ID ? '' : myName() },
      { name: '発見日', type: 'date', help: '空欄なら今日の日付が入ります' },
      { name: 'メモ', type: 'textarea' },
      { name: '写真URL', label: '写真', type: 'photo' },
    ],
    onSubmit: values => saveRecord('整備', { ...values, ID: task.ID, 起票元: task.起票元 || '' }),
    onDelete: task.ID && (() => removeRecord('整備', task.ID)),
    deleteMessage: `「${task.項目}」を削除しますか？`,
  });
}

ACTIONS['task-add'] = (d, data) => taskForm(data, { 対象: d.target || 'その他' });
ACTIONS['task-edit'] = (d, data) => taskForm(data, data.整備.find(s => s.ID === d.id) || {});
ACTIONS['task-advance'] = d => saveNow(() => saveRecord('整備', { ID: d.id, 状態: d.next }), `${d.next} にしました`);
