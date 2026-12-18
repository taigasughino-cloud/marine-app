// メンバー: 1つのシートを、期ごとのタブとOBのタブに分けて表示する

const RANK_COLORS = {
  '未認定': '',
  '仮クルー': 'orange',
  '認定クルー': 'blue',
  '認定スキッパー': 'green',
  'インストラクター': 'purple',
};

// OBかどうか。期が「OB」、60期以前、または現役終了年の翌年1月1日を過ぎた人
function isOB(member, data) {
  const term = String(member.期 ?? '').trim();
  if (term === 'OB') return true;
  const number = parseInt(term, 10);
  if (number <= 60) return true;
  const row = data.期.find(k => k.期 === term);
  return Boolean(row && row.現役終了年 && new Date().getFullYear() > Number(row.現役終了年));
}

function activeMembers(data) {
  return data.メンバー.filter(m => !isOB(m, data));
}

// 期の並び。数字の期は古い順、「OB」は最後
function termOrder(a, b) {
  return (parseInt(a, 10) || 9999) - (parseInt(b, 10) || 9999);
}

function membersScreen(data, [selected]) {
  const terms = uniqueValues(activeMembers(data), '期').sort(termOrder);
  const names = [...terms, 'OB'];
  const current = names.includes(selected) ? selected : names[0];

  let body;
  if (current === 'OB') {
    const obs = data.メンバー.filter(m => isOB(m, data));
    // 新しい期から順に。期の分からない「OB」は最後
    const obTerms = uniqueValues(obs, '期').sort((a, b) => (parseInt(b, 10) || 0) - (parseInt(a, 10) || 0));
    body = obTerms.map(t => `<h2>${esc(t === 'OB' ? '期の記録なし' : t)}</h2>`
      + memberList(obs.filter(m => m.期 === t))).join('')
      || '<p class="empty">OBはまだ登録されていません。</p>';
  } else {
    const term = data.期.find(k => k.期 === current);
    body = (term ? `<p class="sub">${esc(term.現役終了年)}年いっぱいまで現役</p>` : '')
      + memberList(data.メンバー.filter(m => m.期 === current && !isOB(m, data)));
  }
  return { title: 'メンバー', html: tabs(names.map(n => [n, link('members', n)]), current) + body };
}

function memberList(rows) {
  return list(rows, m => `
    <div class="row"><span><span class="name">${esc(m.名前)}</span>${m.役職 ? ` <span class="sub">${esc(m.役職)}</span>` : ''}</span>
      ${badge(m.認定 || '未認定', RANK_COLORS[m.認定] || '')}</div>
    ${m.備考 ? `<p class="sub pre">${esc(m.備考)}</p>` : ''}`, 'メンバーはまだ登録されていません。');
}
