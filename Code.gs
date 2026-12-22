/**
 * Apps Script da lista da casa nova.
 * Guarda os itens numa planilha (aba "Itens") e responde ao site.
 */
const ABA = "Itens";
const COLS = ["id", "comodo", "nome", "preco", "comprado", "link", "obs"];

function aba_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(ABA);
  if (!sh) { sh = ss.insertSheet(ABA); sh.appendRow(COLS); sh.setFrozenRows(1); }
  return sh;
}

function resposta_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Site pede a lista
function doGet() {
  const v = aba_().getDataRange().getValues();
  const itens = v.slice(1).filter(r => r[0] !== "").map(r => ({
    id: String(r[0]), comodo: String(r[1]), nome: String(r[2]),
    preco: Number(r[3]) || 0, comprado: r[4] === true || r[4] === "TRUE",
    link: String(r[5] || ""), obs: String(r[6] || "")
  }));
  return resposta_({ itens: itens });
}

// Site grava a lista inteira
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const itens = JSON.parse(e.postData.contents);
    if (!Array.isArray(itens)) return resposta_({ ok: false });
    const sh = aba_();
    sh.clearContents();
    const linhas = [COLS].concat(itens.map(i =>
      [i.id, i.comodo, i.nome, i.preco || 0, !!i.comprado, i.link || "", i.obs || ""]));
    sh.getRange(1, 1, linhas.length, COLS.length).setValues(linhas);
    return resposta_({ ok: true });
  } catch (err) {
    return resposta_({ ok: false, erro: String(err) });
  } finally {
    lock.releaseLock();
  }
}
