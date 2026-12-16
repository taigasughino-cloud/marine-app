// データの取得口。画面側は必ずここからデータを受け取る。
// 今は仮データを返すだけ。Apps Script ができたら、この中身だけを差し替える。
// 返す形は「シート名: 行の配列」で、行は「列名: 値」。日付は文字列で返す。
async function loadData(role) {
  // 本番では、幹部専用データを返すかどうかは Apps Script 側で判定する
  return role === '幹部' ? { ...SAMPLE_DATA, ...SAMPLE_OFFICER_DATA } : SAMPLE_DATA;
}
