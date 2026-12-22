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
    const corpo = JSON.parse(e.postData.contents);
    if (corpo && corpo.acao) return perfil_(corpo);
    const itens = corpo;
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

// ===== Perfis: aba "Perfis" com chave (nome sem acento/maiúscula), nome e avatar =====
function perfil_(c) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName("Perfis");
  if (!sh) { sh = ss.insertSheet("Perfis"); sh.appendRow(["chave", "nome", "avatar"]); sh.setFrozenRows(1); }
  const v = sh.getDataRange().getValues();
  let linha = -1;
  for (let i = 1; i < v.length; i++) if (String(v[i][0]) === c.chave) { linha = i + 1; break; }
  if (c.acao === "perfil_entrar") {
    if (linha > 0) return resposta_({ ok: true, nome: String(v[linha - 1][1]), avatar: String(v[linha - 1][2]) });
    sh.appendRow([c.chave, c.nome, c.avatar]);
    return resposta_({ ok: true, nome: c.nome, avatar: c.avatar });
  }
  if (c.acao === "perfil_trocar") {
    if (linha > 0) sh.getRange(linha, 3).setValue(c.avatar); else sh.appendRow([c.chave, c.nome, c.avatar]);
    return resposta_({ ok: true });
  }
  return resposta_({ ok: false });
}
