// ===== LISTA PADRÃO (edite à vontade) — só vale na primeira vez que abrir =====
const PADRAO = {
  "Sala": ["Sofá","TV","Hack da sala","Manta para sofá","Cortina sala","Tapete sala"],
  "Home office": ["Computador Thiago","Computador Isa","Mesa para computador","PS4"],
  "Quarto": ["Cama casal","Jogo de cama 1","Jogo de cama 2","Armário quarto","Cortina quarto"],
  "Banheiro": ["Kit toalha de banho 1","Kit toalha de banho 2","Lixeira banheiro","Cesto de roupa"],
  "Cozinha": ["Fogão","Geladeira","Kit de panelas","Kit de pratos","Kit de copos","Kit talher","Kit de assadeira","Porta tempero","Liquidificador","Batedeira","Cafeteira Dulce gusto","Air fryer - forno","Microondas","Mesa de jantar c cadeiras","Lixeira cozinha","Pano de prato"],
  "Área de serviço": ["Pano de limpeza rolo pac 600","Máquina de lavar c secadora"]
};

// ===== COLE AQUI o link do seu Apps Script (termina com /exec) =====
const URL_SCRIPT = "https://script.google.com/macros/s/AKfycbx0YvlzigQad3g2w3CMQHJaBOPR86sIy0-DrEe5lx9ctIu1GkHeOlG6Y4qjtCgyHoUG/exec";

// ===== código =====
const CHAVE = "casa-nova-v1";
let itens = [], modo = "local", filtro = "todos", editId = null, timer = null, pend = false, seq = 0;
const $ = s => document.querySelector(s);
const uid = () => Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 5);
const brl = v => (+v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const padrao = () => Object.entries(PADRAO).flatMap(([c, l]) => l.map(n => ({ id: uid(), nome: n, comodo: c, preco: 0, comprado: false, link: "", obs: "" })));
const msg = t => $("#status").textContent = t;

async function carregar(primeira) {
  const configurado = URL_SCRIPT.startsWith("https://");
  if (!configurado) {
    if (primeira) {
      modo = "local";
      let d = null; try { d = JSON.parse(localStorage.getItem(CHAVE)); } catch {}
      itens = Array.isArray(d) ? d : padrao();
      msg("Sem planilha: salvo só neste aparelho");
      render();
    }
    return;
  }
  try {
    const r = await fetch(URL_SCRIPT, { cache: "no-store" });
    const d = await r.json();
    if (!Array.isArray(d.itens)) throw 0;
    modo = "servidor";
    if (d.itens.length) {
      if (JSON.stringify(d.itens) !== JSON.stringify(itens)) { itens = d.itens; render(); }
    } else if (primeira) { itens = padrao(); salvar(); }
    if (primeira) msg("Conectado à planilha ✓");
  } catch {
    if (primeira) {
      modo = "local";
      let d = null; try { d = JSON.parse(localStorage.getItem(CHAVE)); } catch {}
      itens = Array.isArray(d) ? d : padrao();
      msg("Sem conexão: salvo só neste aparelho");
    }
  }
  if (primeira) render();
}

function salvar() {
  localStorage.setItem(CHAVE, JSON.stringify(itens)); // cópia de segurança no aparelho
  if (modo !== "servidor") return msg("Salvo neste aparelho ✓");
  msg("Salvando…"); pend = true; clearTimeout(timer);
  timer = setTimeout(async () => {
    try {
      const r = await fetch(URL_SCRIPT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(itens) });
      const j = await r.json(); if (!j.ok) throw 0; msg("Salvo na planilha ✓");
    } catch { msg("⚠ Não salvou na planilha (guardado no aparelho)"); }
    pend = false;
  }, 400);
}

const linha = i => `<div class="item ${i.comprado ? "ok" : ""}" data-id="${i.id}">
  <label class="chk"><input type="checkbox" data-a="chk" ${i.comprado ? "checked" : ""} aria-label="Comprado"><span></span></label>
  <div class="info"><b>${esc(i.nome)}</b>${i.obs ? `<small>${esc(i.obs)}</small>` : ""}</div>
  ${i.preco ? `<em>${brl(i.preco)}</em>` : ""}
  ${/^https?:\/\//i.test(i.link) ? `<a href="${esc(i.link)}" target="_blank" rel="noopener" title="Abrir link">🔗</a>` : ""}
  <button data-a="ed" title="Editar">✏️</button><button data-a="del" title="Remover">🗑️</button></div>`;

function render() {
  const q = $("#busca").value.trim().toLowerCase(), fc = $("#fComodo").value;
  const comodos = [...new Set(itens.map(i => i.comodo))];
  $("#fComodo").innerHTML = '<option value="">Todos os cômodos</option>' + comodos.map(c => `<option ${c === fc ? "selected" : ""}>${esc(c)}</option>`).join("");
  $("#comodos").innerHTML = comodos.map(c => `<option value="${esc(c)}">`).join("");
  const vis = itens.filter(i => (!q || (i.nome + i.obs + i.comodo).toLowerCase().includes(q))
    && (filtro === "todos" || (filtro === "comprados") === i.comprado) && (!$("#fComodo").value || i.comodo === $("#fComodo").value));
  $("#lista").innerHTML = comodos.map(c => {
    const l = vis.filter(i => i.comodo === c); if (!l.length) return "";
    const tot = itens.filter(i => i.comodo === c);
    return `<section><h2>${esc(c)}<small>${tot.filter(i => i.comprado).length}/${tot.length} comprados</small></h2>${l.map(linha).join("")}</section>`;
  }).join("");
  $("#vazio").hidden = vis.length > 0;
  const ok = itens.filter(i => i.comprado), pct = itens.length ? Math.round(ok.length / itens.length * 100) : 0;
  $("#sOk").textContent = `${ok.length}/${itens.length}`; $("#sPct").textContent = pct + "%";
  $("#sGasto").textContent = brl(ok.reduce((s, i) => s + i.preco, 0));
  $("#sTotal").textContent = brl(itens.reduce((s, i) => s + i.preco, 0));
  $("#barra").style.width = pct + "%";
}

function abrir(it) {
  editId = it?.id || null; const f = $("#form"); f.reset();
  $("#dTitulo").textContent = it ? "Editar item" : "Novo item";
  if (it) for (const k of ["nome", "comodo", "preco", "link", "obs"]) f.elements[k].value = it[k] || "";
  else f.elements.comodo.value = $("#fComodo").value;
  $("#dlg").showModal();
}

$("#lista").addEventListener("click", e => {
  const a = e.target.closest("[data-a]"); if (!a) return;
  const it = itens.find(x => x.id === a.closest(".item").dataset.id);
  if (a.dataset.a === "chk") { it.comprado = a.checked; salvar(); render(); }
  else if (a.dataset.a === "ed") abrir(it);
  else if (a.dataset.a === "del" && confirm(`Remover "${it.nome}"?`)) { itens = itens.filter(x => x !== it); salvar(); render(); }
});
$("#form").addEventListener("submit", e => {
  e.preventDefault(); const f = e.target.elements;
  const d = { nome: f.nome.value.trim(), comodo: f.comodo.value.trim(), preco: +f.preco.value || 0, link: f.link.value.trim(), obs: f.obs.value.trim() };
  if (editId) Object.assign(itens.find(x => x.id === editId), d); else itens.push({ id: uid(), comprado: false, ...d });
  $("#dlg").close(); salvar(); render();
});
$("#chips").onclick = e => { const s = e.target.dataset.s; if (!s) return; filtro = s;
  document.querySelectorAll("#chips button").forEach(b => b.classList.toggle("on", b === e.target)); render(); };
$("#busca").oninput = render; $("#fComodo").onchange = render;
$("#fab").onclick = () => abrir(); $("#cancela").onclick = () => $("#dlg").close();
$("#bExp").onclick = () => { const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(itens, null, 2)], { type: "application/json" }));
  a.download = "casa-nova-backup.json"; a.click(); };
$("#bImp").onclick = () => $("#arq").click();
$("#arq").onchange = async e => {
  try {
    const d = JSON.parse(await e.target.files[0].text()); if (!Array.isArray(d)) throw 0;
    if (confirm("Substituir a lista atual pela do arquivo?")) {
      itens = d.map(i => ({ id: i.id || uid(), nome: String(i.nome || "Sem nome"), comodo: String(i.comodo || "Outros"), preco: +i.preco || 0, comprado: !!i.comprado, link: String(i.link || ""), obs: String(i.obs || "") }));
      salvar(); render();
    }
  } catch { alert("Arquivo inválido."); }
  e.target.value = "";
};
setInterval(() => { if (modo === "servidor" && !pend && !$("#dlg").open) carregar(false); }, 15000); // atualiza quando outra pessoa edita
carregar(true);

// ===== PERFIS (tela de entrada + avatar flutuante) =====
const AVATARES = [
  ["homem-de-ferro", "Homem de Ferro"], ["homem-aranha", "Homem-Aranha"], ["gwen", "Gwen"],
  ["wanda", "Wanda"], ["loki", "Loki"], ["thanos", "Thanos"],
  ["doutor-destino", "Doutor Destino"], ["silhueta", "Misterioso"]
];
const CHAVE_PERFIL = "casa-nova-perfil";
let perfil = null, escolhido = AVATARES[0][0], trocando = false;
const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const img = id => `avatares/${id}.webp`;

function montarCarrossel() {
  const c = $("#carro");
  c.innerHTML = AVATARES.map(([id, n]) => `<button type="button" class="av" data-id="${id}" aria-label="${esc(n)}"><img src="${img(id)}" alt="" draggable="false"></button>`).join("");
  c.onclick = e => { const b = e.target.closest(".av"); if (b) escolher(b.dataset.id, true); };
  let t; c.onscroll = () => { clearTimeout(t); t = setTimeout(() => {
    const mid = c.getBoundingClientRect().left + c.clientWidth / 2;
    let best = null, d = 1e9;
    c.querySelectorAll(".av").forEach(b => { const r = b.getBoundingClientRect(), x = Math.abs(r.left + r.width / 2 - mid); if (x < d) { d = x; best = b; } });
    if (best) escolher(best.dataset.id, false);
  }, 80); };
  // arrastar com o mouse no PC
  let down = false, x0 = 0, s0 = 0;
  c.onmousedown = e => { down = true; x0 = e.pageX; s0 = c.scrollLeft; c.style.scrollSnapType = "none"; };
  window.addEventListener("mouseup", () => { if (down) { down = false; c.style.scrollSnapType = ""; } });
  c.onmousemove = e => { if (down) c.scrollLeft = s0 - (e.pageX - x0); };
}
function escolher(id, rolar) {
  escolhido = id;
  document.querySelectorAll(".av").forEach(b => b.classList.toggle("sel", b.dataset.id === id));
  $("#eNome").textContent = AVATARES.find(a => a[0] === id)[1];
  if (rolar) document.querySelector(`.av[data-id="${id}"]`).scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
}

function mostrarEntrada(troca) {
  trocando = !!troca;
  document.body.classList.add("noPerfil");
  $("#flut").hidden = true; $("#entrada").hidden = false;
  $("#eSub").textContent = troca ? "Escolha outro personagem" : "Quem está entrando?";
  $("#inNome").value = troca && perfil ? perfil.nome : "";
  $("#inNome").readOnly = !!troca;
  $("#eMsg").textContent = "";
  montarCarrossel();
  escolher(troca && perfil ? perfil.avatar : escolhido, true);
}
function entrar(p) {
  perfil = p; localStorage.setItem(CHAVE_PERFIL, JSON.stringify(p));
  document.body.classList.remove("noPerfil");
  $("#entrada").hidden = true; $("#flut").hidden = false;
  $("#flutImg").src = img(p.avatar); $("#flutNome").textContent = p.nome.split(" ")[0];
}

async function api(acao, dados) {
  const r = await fetch(URL_SCRIPT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ acao, ...dados }) });
  return r.json();
}
$("#fEntrar").onsubmit = async e => {
  e.preventDefault();
  const nome = $("#inNome").value.trim().replace(/\s+/g, " "), btn = $("#bEntrar");
  if (nome.length < 2) return;
  btn.disabled = true; $("#eMsg").textContent = "Entrando…";
  try {
    if (!URL_SCRIPT.startsWith("https://")) { entrar({ nome, avatar: escolhido }); return; } // sem planilha: só neste aparelho
    const chave = norm(nome);
    if (trocando) {
      const j = await api("perfil_trocar", { chave, nome, avatar: escolhido });
      if (!j.ok) throw 0; entrar({ nome, avatar: escolhido }); return;
    }
    const j = await api("perfil_entrar", { chave, nome, avatar: escolhido });
    if (!j.ok) throw 0;
    entrar({ nome: j.nome, avatar: j.avatar });   // já existia: usa o personagem salvo
  } catch { $("#eMsg").textContent = "Não consegui conectar. Verifique a internet e tente de novo."; }
  finally { btn.disabled = false; }
};
$("#flutBtn").onclick = () => $("#flutMenu").hidden = !$("#flutMenu").hidden;
$("#bTroca").onclick = () => { $("#flutMenu").hidden = true; mostrarEntrada(true); };
$("#bSair").onclick = () => { localStorage.removeItem(CHAVE_PERFIL); perfil = null; $("#flutMenu").hidden = true; mostrarEntrada(false); };
document.addEventListener("click", e => { if (!e.target.closest("#flut")) $("#flutMenu").hidden = true; });

(function iniciarPerfil() {
  let p = null; try { p = JSON.parse(localStorage.getItem(CHAVE_PERFIL)); } catch {}
  if (p && p.nome && AVATARES.some(a => a[0] === p.avatar)) entrar(p); else mostrarEntrada(false);
})();
