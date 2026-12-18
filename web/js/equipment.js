// 備品: 検索と絞り込みができる一覧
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
    ${out.map(k => `<p>${badge('持出中', 'orange')} ${esc(k.持出者)} ${esc(shortDate(k.持出日))}から</p>`).join('')}
    ${tasks.map(s => `<p><a href="${link('maintenance', 'すべて', '備品')}">${badge(s.状態, TASK_COLORS[s.状態])} 整備: ${esc(s.項目)}</a></p>`).join('')}
    ${b.備考 ? `<p class="sub pre">${esc(b.備考)}</p>` : ''}
    ${b.写真URL ? outLink(b.写真URL, '写真を見る') : ''}
    ${history.length ? `<details><summary>持出の記録（${history.length}件）</summary>${history.map(k => `
      <p class="sub">${esc(shortDate(k.持出日))} ${esc(k.持出者)} → ${k.返却日 ? esc(shortDate(k.返却日)) + ' 返却' : '未返却'}${k.メモ ? '／' + esc(k.メモ) : ''}</p>`).join('')}</details>` : ''}`;
}
