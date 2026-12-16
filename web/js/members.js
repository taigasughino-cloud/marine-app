// メンバー: 期ごとのタブと、OBリストのタブ
function membersScreen(data, [selected]) {
  const terms = uniqueValues(data.メンバー, '期').sort((a, b) => parseInt(a) - parseInt(b));
  const names = [...terms, 'OBリスト'];
  const current = names.includes(selected) ? selected : names[0];

  let body;
  if (current === 'OBリスト') {
    const obTerms = uniqueValues(data.OBリスト, '期').sort((a, b) => parseInt(b) - parseInt(a));
    body = obTerms.map(t => `<h2>${esc(t)}</h2>` + memberList(data.OBリスト.filter(m => m.期 === t))).join('')
      || '<p class="empty">OBはまだ登録されていません。</p>';
  } else {
    const term = data.期.find(k => k.期 === current);
    body = (term ? `<p class="sub">${esc(term.現役終了年)}年いっぱいまで現役</p>` : '')
      + memberList(data.メンバー.filter(m => m.期 === current));
  }
  return { title: 'メンバー', html: tabs(names.map(n => [n, link('members', n)]), current) + body };
}

function memberList(rows) {
  return list(rows, m => `
    <div class="row"><span class="name">${esc(m.名前)}</span>${badge(m.認定 || '認定なし', m.認定 ? 'blue' : '')}</div>
    ${m.備考 ? `<p class="sub pre">${esc(m.備考)}</p>` : ''}`, 'メンバーはまだ登録されていません。');
}
