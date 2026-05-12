/* ============================================================
   PESQUISA TCC — "A Arquitetura da Escolha no Consumo Digital"
   SPA estática: aleatoriza 1 de 4 cenários, coleta respostas
   e envia para um endpoint Formspree (configurável) + localStorage.
   ============================================================ */

/* ---------- 1. CONFIGURAÇÃO ---------- */

const CONFIG = {
  // Cole aqui o endpoint do Formspree (ex: "https://formspree.io/f/abcd1234").
  // Enquanto vazio, as respostas ficam salvas só no localStorage do navegador.
  formspreeEndpoint: "",

  // Chaves de localStorage
  storageKeyParticipou: "pesquisa_tcc_arquitetura_escolha__participou_v1",
  storageKeyRespostas: "pesquisa_tcc_arquitetura_escolha__respostas_v1",
  storageKeyBloco:     "pesquisa_tcc_arquitetura_escolha__bloco_v1",

  // Mensagem do hint do botão enviar
  hints: {
    enviando: "Enviando suas respostas…",
    erro: "Tivemos um problema ao enviar online, mas suas respostas foram salvas localmente. Avise o pesquisador.",
    offlineOnly: "Suas respostas serão salvas neste dispositivo."
  }
};

/* ---------- 2. DADOS DOS CENÁRIOS ---------- */

const CENARIOS = {
  A: {
    imagem: "images/cenario_A_controle.png",
    p8: "P8. Eu me sentiria confiante comprando nesta loja.",
    p9: {
      pergunta: "P9. Ao observar a página, o que mais chamou sua atenção?",
      opcoes: [
        "O produto em si",
        "O preço",
        "As informações técnicas",
        "O botão de compra",
        "Nada em especial"
      ]
    }
  },
  B: {
    imagem: "images/cenario_B_escassez.png",
    p8: "P8. Ao observar esta oferta, eu senti urgência para tomar uma decisão.",
    p9: {
      pergunta: "P9. Você percebeu alguma informação sobre disponibilidade limitada do produto (estoque ou tempo)?",
      opcoes: [
        "Sim, notei informação sobre estoque limitado",
        "Sim, notei um cronômetro/contagem regressiva",
        "Sim, notei ambos (estoque e cronômetro)",
        "Não percebi nada sobre isso"
      ]
    }
  },
  C: {
    imagem: "images/cenario_C_prova_social.png",
    p8: "P8. Ao observar esta oferta, eu me senti mais seguro(a) sobre a qualidade do produto.",
    p9: {
      pergunta: "P9. Você percebeu avaliações ou opiniões de outros compradores na página?",
      opcoes: [
        "Sim, notei estrelas/nota de avaliação",
        "Sim, notei depoimento de outro comprador",
        "Sim, notei informação sobre quantas pessoas compraram",
        "Sim, notei mais de um desses elementos",
        "Não percebi nada sobre isso"
      ]
    }
  },
  D: {
    imagem: "images/cenario_D_ancoragem.png",
    p8: "P8. Ao observar esta oferta, eu senti que estava diante de uma boa oportunidade de compra.",
    p9: {
      pergunta: "P9. Você percebeu alguma informação sobre desconto ou preço anterior na página?",
      opcoes: [
        "Sim, notei um preço original riscado",
        "Sim, notei uma porcentagem de desconto",
        "Sim, notei informação sobre economia em reais",
        "Sim, notei mais de um desses elementos",
        "Não percebi nada sobre isso"
      ]
    }
  }
};

/* ---------- 3. ESTADO ---------- */

const state = {
  cenario: null,
  respostas: {}
};

/* ---------- 4. ALEATORIZAÇÃO ---------- */
/* Block randomization por dispositivo: embaralha [A,B,C,D] e sorteia o
   próximo da fila (com fallback aleatório). Como cada visitante só responde
   uma vez, isso não garante balanceamento global — mas a aleatoriedade
   pura com n≥120 já fica próxima do equilíbrio, e o backend permite checar. */
function sortearCenario() {
  const cenarios = ["A", "B", "C", "D"];
  let bloco = JSON.parse(localStorage.getItem(CONFIG.storageKeyBloco) || "[]");
  if (!Array.isArray(bloco) || bloco.length === 0) {
    bloco = [...cenarios].sort(() => Math.random() - 0.5);
  }
  const sorteado = bloco.shift();
  localStorage.setItem(CONFIG.storageKeyBloco, JSON.stringify(bloco));
  return sorteado;
}

/* ---------- 5. FINGERPRINT LEVE ---------- */
function fingerprintLeve() {
  return [
    navigator.userAgent || "",
    screen.width + "x" + screen.height,
    new Date().getTimezoneOffset(),
    navigator.language || ""
  ].join("|");
}

/* ---------- 6. NAVEGAÇÃO ENTRE TELAS ---------- */
function mostrarTela(nome) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  const alvo = document.querySelector(`[data-screen="${nome}"]`);
  if (alvo) alvo.classList.add("active");
  window.scrollTo({ top: 0, behavior: "instant" });
}

/* ---------- 7. UTILIDADES DE FORM ---------- */
function coletarRespostasDoForm(form) {
  const data = new FormData(form);
  const obj = {};
  for (const [k, v] of data.entries()) obj[k] = v;
  return obj;
}

function marcarInvalidos(form) {
  const grupos = form.querySelectorAll("[data-name]");
  let primeiroInvalido = null;
  grupos.forEach(grupo => {
    const name = grupo.dataset.name;
    const algumMarcado = form.querySelector(`input[name="${name}"]:checked`);
    if (!algumMarcado) {
      grupo.classList.add("invalid");
      if (!primeiroInvalido) primeiroInvalido = grupo;
    } else {
      grupo.classList.remove("invalid");
    }
  });
  if (primeiroInvalido) {
    primeiroInvalido.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  return !primeiroInvalido;
}

/* ---------- 8. UUID ---------- */
function gerarUUID() {
  if (crypto && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    const v = c === "x" ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/* ---------- 9. PERSISTÊNCIA LOCAL ---------- */
function salvarLocalmente(registro) {
  const lista = JSON.parse(localStorage.getItem(CONFIG.storageKeyRespostas) || "[]");
  lista.push(registro);
  localStorage.setItem(CONFIG.storageKeyRespostas, JSON.stringify(lista));
}

/* ---------- 10. ENVIO REMOTO ---------- */
async function enviarRemoto(registro) {
  if (!CONFIG.formspreeEndpoint) return { ok: false, motivo: "no-endpoint" };
  try {
    const resp = await fetch(CONFIG.formspreeEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(registro)
    });
    return { ok: resp.ok, status: resp.status };
  } catch (e) {
    return { ok: false, motivo: "network", erro: String(e) };
  }
}

/* ---------- 11. RENDER DAS PERGUNTAS DEPENDENTES DO CENÁRIO ---------- */
function renderizarCenario(letra) {
  const c = CENARIOS[letra];
  document.getElementById("img-cenario").src = c.imagem;
  document.getElementById("img-cenario").alt = "Página de produto — cenário do estudo";
  document.getElementById("legend-p8").textContent = c.p8;
  document.getElementById("legend-p9").textContent = c.p9.pergunta;

  const p9 = document.getElementById("p9-options");
  p9.innerHTML = "";
  c.p9.opcoes.forEach((texto, idx) => {
    const id = `p9_opt_${idx}`;
    const label = document.createElement("label");
    label.className = "option";
    label.innerHTML = `<input type="radio" name="p9_checagem_manipulacao" value="${texto.replace(/"/g, "&quot;")}" id="${id}" ${idx === 0 ? "required" : ""}><span>${texto}</span>`;
    p9.appendChild(label);
  });
}

/* ---------- 12. HANDLERS ---------- */

function iniciarPesquisa() {
  // duplicate check
  if (localStorage.getItem(CONFIG.storageKeyParticipou)) {
    mostrarTela("ja-participou");
    return;
  }
  state.cenario = sortearCenario();
  renderizarCenario(state.cenario);
  mostrarTela("demografia");
}

function onSubmitDemografia(e) {
  e.preventDefault();
  if (!marcarInvalidos(e.target)) return;
  Object.assign(state.respostas, coletarRespostasDoForm(e.target));
  mostrarTela("cenario");
}

function onSubmitCenario(e) {
  e.preventDefault();
  if (!marcarInvalidos(e.target)) return;
  Object.assign(state.respostas, coletarRespostasDoForm(e.target));
  mostrarTela("percepcao");
}

async function onSubmitPercepcao(e) {
  e.preventDefault();
  if (!marcarInvalidos(e.target)) return;
  Object.assign(state.respostas, coletarRespostasDoForm(e.target));

  const btn = document.getElementById("btn-enviar");
  const hint = document.getElementById("enviar-hint");
  btn.disabled = true;
  hint.classList.remove("error");
  hint.textContent = CONFIG.formspreeEndpoint ? CONFIG.hints.enviando : "";

  const registro = {
    id: gerarUUID(),
    timestamp: new Date().toISOString(),
    cenario: state.cenario,
    fingerprint: fingerprintLeve(),
    p1_idade: state.respostas.p1_idade || "",
    p2_genero: state.respostas.p2_genero || "",
    p3_escolaridade: state.respostas.p3_escolaridade || "",
    p4_frequencia: state.respostas.p4_frequencia || "",
    p5_dispositivo: state.respostas.p5_dispositivo || "",
    p6_intencao_compra: Number(state.respostas.p6_intencao_compra) || null,
    p7_preco_justo: Number(state.respostas.p7_preco_justo) || null,
    p8_percepcao_especifica: Number(state.respostas.p8_percepcao_especifica) || null,
    p9_checagem_manipulacao: state.respostas.p9_checagem_manipulacao || "",
    p10_influencia_geral: Number(state.respostas.p10_influencia_geral) || null
  };

  // 1) sempre salva localmente (offline-first)
  salvarLocalmente(registro);
  localStorage.setItem(CONFIG.storageKeyParticipou, state.cenario);

  // 2) tenta enviar remoto
  const resultado = await enviarRemoto(registro);

  if (resultado.ok || resultado.motivo === "no-endpoint") {
    mostrarTela("obrigado");
  } else {
    // mesmo com falha de rede, mostramos obrigado pois ficou salvo local
    hint.textContent = CONFIG.hints.erro;
    hint.classList.add("error");
    setTimeout(() => mostrarTela("obrigado"), 1800);
  }
}

/* ---------- 13. BOOT ---------- */
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("btn-iniciar").addEventListener("click", iniciarPesquisa);
  document.getElementById("form-demografia").addEventListener("submit", onSubmitDemografia);
  document.getElementById("form-cenario").addEventListener("submit", onSubmitCenario);
  document.getElementById("form-percepcao").addEventListener("submit", onSubmitPercepcao);
});
