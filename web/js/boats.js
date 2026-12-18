// 船管理: 艇ごとのタブ。本体とセールの状態、その艇が対象の整備項目

// 船管理画面に出す艇（艇シートの「船管理」がTRUE）
function managedBoats(data) {
  return data.艇.filter(t => isTrue(t.船管理));
}

// 練習ログの使用艇の選択肢（艇シートの「配艇」がTRUE）
function fleetBoats(data) {
  return data.艇.filter(t => isTrue(t.配艇)).map(t => String(t.艇名));
}

function boatsScreen(data, [selected]) {
  const boats = managedBoats(data);
  // 艇名はシートから数字で届くことがあるので、文字にそろえて比べる
  const names = boats.map(t => String(t.艇名));
  const current = names.includes(selected) ? selected : names[0];
  const boat = boats.find(t => String(t.艇名) === current);
  if (!boat) return { title: '船管理', html: '<p class="empty">艇はまだ登録されていません。</p>' };

  const tasks = sortTasks(data.整備.filter(s => String(s.対象) === current));
  const open = tasks.filter(s => s.状態 !== 'Done');
  const done = tasks.filter(s => s.状態 === 'Done');
  const sails = data.セール.filter(s => String(s.艇) === current);

  const sailCards = uniqueValues(sails, '用途').map(use => `
    <div class="card"><p class="name">${esc(use)}</p><dl>${sails.filter(s => s.用途 === use).map(s => `
      <dt class="row"><span>${esc(s.種類)}</span>${actionButton('sail-edit', '編集', { id: s.ID })}</dt>
      <dd>${esc(s.状態 || '記録なし')}${s.備考 ? '\n' + esc(s.備考) : ''}</dd>`).join('')}</dl></div>`).join('');

  return {
    title: '船管理',
    html: `${tabs(names.map(n => [n, link('boats', n)]), current)}
      <h2>本体の状態</h2>
      <div class="card"><div class="row"><p class="pre grow">${esc(boat.本体の状態 || '記録なし')}</p>${actionButton('boat-edit', '編集', { id: boat.ID })}</div>
        ${boat.備考 ? `<p class="sub pre">${esc(boat.備考)}</p>` : ''}
        ${boat.更新日 ? `<p class="sub">更新: ${esc(shortDate(boat.更新日))}</p>` : ''}</div>
      ${sails.length ? '<h2>セールの状態</h2>' + sailCards : ''}
      <h2>未完了の整備（${open.length}件）</h2>
      ${addButton('task-add', '＋ この艇の整備項目を追加', { target: current })}
      ${list(open, taskItem, 'この艇の未完了の整備はありません。')}
      <details><summary>完了済みの整備（${done.length}件）</summary>
        ${list(done, taskItem, '完了した整備はありません。')}</details>
      <p><a href="${link('maintenance', 'すべて', current)}">整備画面でこの艇の項目を見る ›</a></p>`,
  };
}

ACTIONS['boat-edit'] = (d, data) => {
  const boat = data.艇.find(t => t.ID === d.id) || {};
  openForm({
    title: `${boat.艇名} 本体の状態`,
    values: boat,
    fields: [
      { name: '本体の状態', type: 'textarea', rows: 4, help: boat.種別 === 'モーターボート' ? 'エンジン、バッテリーなど' : '' },
      { name: '備考', type: 'textarea', rows: 2 },
    ],
    onSubmit: values => saveRecord('艇', { ...values, ID: boat.ID }),
  });
};

ACTIONS['sail-edit'] = (d, data) => {
  const sail = data.セール.find(s => s.ID === d.id) || {};
  openForm({
    title: `${sail.艇} ${sail.用途}の${sail.種類}`,
    values: sail,
    fields: [
      { name: '状態', type: 'textarea', rows: 3 },
      { name: '備考', type: 'textarea', rows: 2 },
    ],
    onSubmit: values => saveRecord('セール', { ...values, ID: sail.ID }),
  });
};
