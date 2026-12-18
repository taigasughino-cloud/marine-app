// ログブック（Googleドキュメント「早稲田マリンログブック」）とシートを同じ内容に保つ。
//
// 書式（実物に合わせている）:
//   活動日：2026/12/13
//   活動種別：通常練習
//   …（LOG_FIELDS の順に1行ずつ）
//   一言：〜
//   （空行1行）
// 冒頭の説明文は残し、最初の「活動日：」の行の直前に最新のログを入れる。
// 編集・削除は、活動日と記入者が一致するブロックを探して行う。

const MANUAL_FIX = 'ログブックは自動で直せなかったので、手で直してください。';

function syncLogbook(oldLog, newLog) {
  return safely(() => {
    const body = logbookBody();
    if (!body) return 'ログブックのIDが設定されていないため、ログブックには書いていません。';
    if (!oldLog) {
      const duplicate = findBlocks(body).filter(b => blockMatches(body, b, newLog)).length > 0;
      insertBlock(body, firstLogIndex(body), newLog);
      return duplicate ? '同じ日・同じ記入者のログが2つになりました。今後このログをアプリで直しても、ログブックは自動では直りません。' : null;
    }
    const block = findOneBlock(body, oldLog);
    if (!block) return MANUAL_FIX;
    removeBlock(body, block);
    insertBlock(body, block.start, newLog);
    return null;
  }, 'ログブックを更新できませんでした');
}

function removeFromLogbook(oldLog) {
  return safely(() => {
    const body = logbookBody();
    if (!body) return null;
    const block = findOneBlock(body, oldLog);
    if (!block) return MANUAL_FIX;
    removeBlock(body, block);
    return null;
  }, 'ログブックから削除できませんでした');
}

function logbookBody() {
  const id = prop('LOGBOOK_DOC_ID');
  return id ? DocumentApp.openById(id).getBody() : null;
}

// "2026-01-05" → "2026/1/5"
function slashDate(ymd) {
  const m = String(ymd).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  return m ? m[1] + '/' + Number(m[2]) + '/' + Number(m[3]) : String(ymd);
}

// ログ1件分の行。複数行の値は、そのまま次の行に続ける
function logLines(log) {
  const lines = [];
  LOG_FIELDS.forEach(field => {
    const value = field === '活動日' ? slashDate(log.活動日) : String(log[field] === undefined ? '' : log[field]);
    const parts = value.split(/\r?\n/);
    lines.push(field + '：' + parts[0]);
    parts.slice(1).forEach(p => lines.push(p));
  });
  return lines;
}

function childText(body, index) {
  const el = body.getChild(index);
  const type = el.getType();
  if (type === DocumentApp.ElementType.PARAGRAPH) return el.asParagraph().getText();
  if (type === DocumentApp.ElementType.LIST_ITEM) return el.asListItem().getText();
  if (type === DocumentApp.ElementType.TABLE) return el.asTable().getText();
  return '';
}

// "活動日：2026/12/13" などから [2026, 12, 13] を取り出す（ゼロ埋めや区切りの違いは気にしない）
function dateParts(text) {
  const m = String(text).match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])].join('-') : null;
}

function firstLogIndex(body) {
  const n = body.getNumChildren();
  for (let i = 0; i < n; i++) {
    if (/^活動日[：:]/.test(childText(body, i).trim())) return i;
  }
  return n;
}

// ログのブロックの一覧。ブロックは「活動日：」の行から、次の「活動日：」の行の手前まで。
// 最後のブロックだけは、「一言：」の行のあとの最初の空行までにする（後ろに別の文章があっても消さないため）
function findBlocks(body) {
  const n = body.getNumChildren();
  const starts = [];
  for (let i = 0; i < n; i++) {
    if (/^活動日[：:]/.test(childText(body, i).trim())) starts.push(i);
  }
  return starts.map((start, k) => {
    if (k + 1 < starts.length) return { start: start, end: starts[k + 1] - 1 };
    let end = n - 1;
    let seenLast = false;
    for (let i = start + 1; i < n; i++) {
      const text = childText(body, i).trim();
      if (/^一言[：:]/.test(text)) seenLast = true;
      else if (seenLast && text === '') { end = i; break; }
    }
    return { start: start, end: end };
  });
}

function blockMatches(body, block, log) {
  if (dateParts(childText(body, block.start)) !== dateParts(log.活動日)) return false;
  const writer = String(log.記入者 || '').trim();
  for (let i = block.start + 1; i <= block.end; i++) {
    const m = childText(body, i).trim().match(/^記入者[：:]\s*(.*)$/);
    if (m) return m[1].trim() === writer;
  }
  return false;
}

// 一致するブロックがちょうど1つのときだけ返す
function findOneBlock(body, log) {
  const hits = findBlocks(body).filter(b => blockMatches(body, b, log));
  return hits.length === 1 ? hits[0] : null;
}

function insertBlock(body, index, log) {
  const lines = logLines(log).concat(['']);
  if (index >= body.getNumChildren()) {
    // 末尾に足すときは、前の文章とのあいだに空行を1行入れる
    if (body.getNumChildren() > 0 && childText(body, body.getNumChildren() - 1).trim() !== '') body.appendParagraph('');
    lines.forEach(line => body.appendParagraph(line));
    return;
  }
  lines.forEach((line, k) => body.insertParagraph(index + k, line));
}

function removeBlock(body, block) {
  for (let i = block.end; i >= block.start; i--) {
    // ドキュメントの最後の段落は消せないので、中身だけ空にする
    if (i === body.getNumChildren() - 1) {
      const el = body.getChild(i);
      if (el.getType() === DocumentApp.ElementType.PARAGRAPH) el.asParagraph().setText('');
      else el.removeFromParent();
    } else {
      body.getChild(i).removeFromParent();
    }
  }
}
