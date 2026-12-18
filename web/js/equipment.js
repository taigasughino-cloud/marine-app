// 備品: 検索と絞り込みができる一覧。持出・返却、整備への起票
const EQUIPMENT_CATEGORIES = ['セール', 'シート', '工具'];
const EQUIPMENT_PLACES = ['船具倉庫', '艇庫', '艇'];

function equipmentScreen(data) {
  const options = column => '<option value="">すべて</option>'
    + uniqueValues(data.備品, column).map(v => `<option>${esc(v)}</option>`).join('');
  return {
    title: '備品',
    html: `
      <div class="filters">
        <label class="wide">品名で検索<input id="eq-text" type="search"></label>
        <label>カテゴリ<select id="eq-category">${options('カテゴリ')}</select></label>
        <label>保管場所<select id="eq-place">${options('保管場所')}</select></label>
      </div>
      ${addButton('equipment-add', '＋ 備品を追加')}
      <div id="eq-list" aria-live="polite"></div>`,
    // 画面を表示したあとに動く処理
    mount() {
      const text = document.getElementById('eq-text');
      const category = document.getElementById('eq-category');
      const place = document.getElementById('eq-place');
      const show = () => {
        const rows = data.備品.filter(b => matches(b.品名, text.value.trim())
          && (!category.value || String(b.カテゴリ) === category.value)
          && (!place.value || String(b.保管場所) === place.value));
        document.getElementById('eq-list').innerHTML =
          list(rows, b => equipmentItem(b, data), '条件に合う備品はありません。');
      };
      text.oninput = category.onchange = place.onchange = show;
      show();
    },
  };
}

function equipmentItem(b, data) {
  const history = data.備品持出.filter(k => k.備品ID === b.ID)
    .sort((x, y) => compareDate(y.持出日, x.持出日));
  const out = history.filter(k => !k.返却日);
  const tasks = data.整備.filter(s => s.起票元 === b.ID && s.状態 !== 'Done');
  return `
    <div class="row"><span class="name">${esc(b.品名)}</span>${badge(`数量 ${b.数量}`)}</div>
    <p class="sub">${[b.カテゴリ, b.保管場所, b.状態 && `状態 ${b.状態}`].filter(Boolean).map(esc).join(' ・ ')}</p>
    ${out.map(k => `<p class="row">${badge('持出中', 'orange')}<span class="grow">${esc(k.持出者)} ${esc(shortDate(k.持出日))}から${
      k.返却予定日 ? `（${esc(shortDate(k.返却予定日))}まで）` : ''}</span>${actionButton('equipment-return', '返却', { id: k.ID, name: b.品名 })}</p>`).join('')}
    ${tasks.map(s => `<p><a href="${link('maintenance', 'すべて', '備品')}">${badge(s.状態, TASK_COLORS[s.状態])} 整備: ${esc(s.項目)}</a></p>`).join('')}
    ${b.備考 ? `<p class="sub pre">${esc(b.備考)}</p>` : ''}
    ${b.写真URL ? outLink(b.写真URL, '写真を見る') : ''}
    ${history.length ? `<details><summary>持出の記録（${history.length}件）</summary>${history.map(k => `
      <p class="sub">${esc(shortDate(k.持出日))} ${esc(k.持出者)} → ${k.返却日 ? esc(shortDate(k.返却日)) + ' 返却' : '未返却'}${k.メモ ? '／' + esc(k.メモ) : ''}</p>`).join('')}</details>` : ''}
    <div class="actions">${actionButton('equipment-edit', '編集', { id: b.ID })}${actionButton('equipment-checkout', '持ち出す', { id: b.ID })}${actionButton('equipment-report', '整備に起票', { id: b.ID })}</div>`;
}

function equipmentForm(data, item) {
  openForm({
    title: item.ID ? `${item.品名}を編集` : '備品を追加',
    values: item,
    fields: [
      { name: '品名', required: true },
      { name: 'カテゴリ', suggest: [...EQUIPMENT_CATEGORIES, ...uniqueValues(data.備品, 'カテゴリ')] },
      { name: '数量', type: 'number', value: 1 },
      { name: '保管場所', suggest: [...EQUIPMENT_PLACES, ...uniqueValues(data.備品, '保管場所')] },
      { name: '状態', help: '例: ◯、故障、要交換' },
      { name: '備考', type: 'textarea' },
      { name: '写真URL', label: '写真', type: 'photo' },
    ],
    onSubmit: values => saveRecord('備品', { ...values, ID: item.ID }),
    onDelete: item.ID && (() => removeRecord('備品', item.ID)),
    deleteMessage: `「${item.品名}」を備品リストから削除しますか？`,
  });
}

function checkoutForm(data, item) {
  openForm({
    title: `${item.品名}を持ち出す`,
    submitLabel: '記録する',
    fields: [
      { name: '持出者', type: 'select', options: memberNames(data, { includeOB: true }), required: true, value: myName() },
      { name: '持出日', type: 'date', required: true, value: todayYmd() },
      { name: '返却予定日', type: 'date' },
      { name: 'メモ', type: 'textarea', rows: 2 },
    ],
    onSubmit: values => saveRecord('備品持出', { ...values, 備品ID: item.ID }),
  });
}

ACTIONS['equipment-add'] = (d, data) => equipmentForm(data, {});
ACTIONS['equipment-edit'] = (d, data) => equipmentForm(data, data.備品.find(b => b.ID === d.id) || {});
ACTIONS['equipment-checkout'] = (d, data) => checkoutForm(data, data.備品.find(b => b.ID === d.id) || {});
ACTIONS['equipment-return'] = d => {
  if (confirm(`「${d.name}」を返却済みにしますか？`)) {
    saveNow(() => saveRecord('備品持出', { ID: d.id, 返却日: todayYmd() }), '返却しました');
  }
};
// 壊れた備品を、その場で整備項目にする
ACTIONS['equipment-report'] = (d, data) => {
  const item = data.備品.find(b => b.ID === d.id) || {};
  taskForm(data, { 対象: '備品', 項目: `${item.品名 || ''}の修理`, 起票元: item.ID });
};
