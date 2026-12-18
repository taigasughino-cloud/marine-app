// 予定表: 月カレンダーと、押した日の予定・出欠・練習ログ

// カテゴリごとの [色, カレンダーのマスに出す短い名前]
const EVENT_TYPES = {
  '全体練習': ['blue', '全体'],
  'レース練習': ['purple', 'レース練'],
  'レース': ['red', 'レース'],
  '整備': ['orange', '整備'],
  '合宿': ['green', '合宿'],
};
const ANSWER_COLORS = { '○': 'green', '△': 'orange', '×': 'red' };
// 練習ログの項目。ログブックと同じ名前・順番
const LOG_FIELDS = ['活動日', '活動種別', '記入者', '参加者', '使用艇', '活動内容', 'トラブルの有無', '認定制度', '報告事項', '一言'];

function eventType(category) {
  return EVENT_TYPES[category] || ['', category];
}

function calendarScreen(data, [month, day]) {
  const today = toYmd(new Date());
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '')) {
    month = today.slice(0, 7);
    day = today;
  }
  const [y, m] = month.split('-').map(Number);
  const otherMonth = diff => toYmd(new Date(y, m - 1 + diff, 1)).slice(0, 7);

  const cells = [...'日月火水木金土'].map(d => `<div class="dow">${d}</div>`);
  const firstDow = new Date(y, m - 1, 1).getDay();
  const days = new Date(y, m, 0).getDate();
  for (let i = 0; i < firstDow; i++) cells.push('<div></div>');
  for (let d = 1; d <= days; d++) {
    const ymd = `${month}-${String(d).padStart(2, '0')}`;
    const marks = data.予定.filter(e => e.日付 === ymd).map(e => {
      const [color, short] = eventType(e.カテゴリ);
      return `<span class="ev ${color}">${esc(short)}</span>`;
    }).join('');
    cells.push(`<a href="${link('calendar', month, ymd)}" class="${ymd === today ? 'today' : ''}"
      ${ymd === day ? 'aria-current="date"' : ''}><span class="num">${d}</span>${marks}</a>`);
  }
  while (cells.length % 7) cells.push('<div></div>');

  return {
    title: '予定表',
    keepScroll: true,
    html: `
      <div class="monthnav">
        <a href="${link('calendar', otherMonth(-1))}">‹ 前の月</a>
        <h2>${y}年${m}月</h2>
        <a href="${link('calendar', otherMonth(1))}">次の月 ›</a>
      </div>
      <div class="cal">${cells.join('')}</div>
      ${day ? dayDetail(data, day) : '<p class="empty">日付を押すと、その日の予定・出欠・練習ログが出ます。</p>'}`,
  };
}

function dayDetail(data, day) {
  const events = data.予定.filter(e => e.日付 === day);
  const logs = data.練習ログ.filter(l => l.活動日 === day);
  const video = data.動画フォルダ.find(v => v.日付 === day);
  return `
    <h2>${esc(shortDate(day))}</h2>
    ${list(events, e => `
      <div class="row"><span class="name">${esc(e.タイトル)}</span>${badge(e.カテゴリ, eventType(e.カテゴリ)[0])}</div>
      ${e.開始 ? `<p class="sub">${esc(e.開始)}〜${esc(e.終了)}</p>` : ''}
      ${e.メモ ? `<p class="pre">${esc(e.メモ)}</p>` : ''}
      ${attendance(data, e)}`, 'この日の予定はありません。')}
    ${video ? `<p>${outLink(video.フォルダURL, 'この日の動画フォルダを開く', 'button')}</p>` : ''}
    ${logs.map(l => `<div class="card log">
      <p class="name">練習ログ</p>
      <p class="sub">${esc(l.活動種別)} ・ 記入者 ${esc(l.記入者)} ・ ${String(l.参加者).split('、').filter(Boolean).length}人参加</p>
      <details><summary>くわしく見る</summary><dl>
        ${LOG_FIELDS.map(c => `<dt>${c}</dt><dd>${esc(c === '活動日' ? shortDate(l[c]) : l[c]) || '—'}</dd>`).join('')}
      </dl></details></div>`).join('')}`;
}

// 出欠: 現役メンバー全員を並べ、回答がない人は空欄にする
function attendance(data, event) {
  const answers = data.出欠.filter(a => a.予定ID === event.ID);
  const rows = activeMembers(data).map(m => ({ member: m, answer: answers.find(a => a.名前 === m.名前) }));
  const count = mark => rows.filter(r => r.answer && r.answer.回答 === mark).length;
  const missing = rows.filter(r => !r.answer || !r.answer.回答).length;
  return `
    <p class="tally">${['○', '△', '×'].map(mark => `${badge(mark, ANSWER_COLORS[mark])} ${count(mark)}人`).join('　')}　未回答 ${missing}人</p>
    <details><summary>出欠を見る</summary><table class="attend">${rows.map(({ member, answer }) => `<tr>
      <th>${esc(member.名前)}</th>
      <td>${answer && answer.回答 ? badge(answer.回答, ANSWER_COLORS[answer.回答]) : ''}</td>
      <td class="sub">${answer ? esc(answer.メモ) : ''}</td></tr>`).join('')}</table></details>`;
}
