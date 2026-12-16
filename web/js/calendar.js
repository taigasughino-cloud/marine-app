// 予定表: 月カレンダーと、押した日の予定・練習ログ

// カテゴリごとの [色, カレンダーのマスに出す短い名前]
const EVENT_TYPES = {
  '全体練習': ['blue', '全体'],
  'レース練習': ['purple', 'レース練'],
  'レース': ['red', 'レース'],
  '整備': ['orange', '整備'],
  '合宿': ['green', '合宿'],
};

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
      ${day ? dayDetail(data, day) : '<p class="empty">日付を押すと、その日の予定と練習ログが出ます。</p>'}`,
  };
}

function dayDetail(data, day) {
  const events = data.予定.filter(e => e.日付 === day);
  const logs = data.練習ログ.filter(l => l.日付 === day);
  const video = data.動画フォルダ.find(v => v.日付 === day);
  return `
    <h2>${esc(shortDate(day))}</h2>
    ${list(events, e => `
      <div class="row"><span class="name">${esc(e.タイトル)}</span>${badge(e.カテゴリ, eventType(e.カテゴリ)[0])}</div>
      ${e.開始 ? `<p class="sub">${esc(e.開始)}〜${esc(e.終了)}</p>` : ''}
      ${e.メモ ? `<p class="pre">${esc(e.メモ)}</p>` : ''}`, 'この日の予定はありません。')}
    ${video ? `<p>${outLink(video.フォルダURL, 'この日の動画フォルダを開く', 'button')}</p>` : ''}
    ${logs.map(l => `<div class="card log">
      <p class="name">練習ログ</p>
      <p class="sub">${esc(l.カテゴリ)} ・ ${esc(l.風向)} ${esc(l.風速)} ・ ${String(l.参加者).split('、').filter(Boolean).length}人参加</p>
      <details><summary>くわしく見る</summary><dl>
        ${['参加者', '練習内容', '反省・申し送り', '記入者'].map(c => `<dt>${c}</dt><dd>${esc(l[c])}</dd>`).join('')}
      </dl></details></div>`).join('')}`;
}
