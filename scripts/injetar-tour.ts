// Injeta (idempotente) o TOUR GUIADO nas demos-sistema de public/trabalhos/.
// Rodar com: npm run tour:injetar
// Regras: 1 bloco <style> + <script> entre marcadores antes do </body>;
// botao criado por JS (zero edicao no markup verificado); sob ?e2e=1 ou
// prefers-reduced-motion o tour NEM EXISTE (no-op total). Passo cujo alvo
// nao esta visivel e pulado, nunca forcando o estado do app.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

type Passo = { sel: string; titulo: string; texto: string };

const RAIZ = join(__dirname, "..");

const PASSOS: Record<string, Passo[]> = {
  "iris-atendimento": [
    {
      sel: '[data-testid="kpi-total"]',
      titulo: "Tickets abertos",
      texto:
        "Recalculado a cada ticket criado, respondido ou resolvido, junto com 1a resposta e taxa de resolucao.",
    },
    {
      sel: '[data-testid="lista-principal"]',
      titulo: "A fila de atendimento",
      texto:
        "Tickets por status, canal e prioridade, com WhatsApp dominante como no Brasil real.",
    },
    {
      sel: '[data-testid="triagem-intencao"]',
      titulo: "Triagem automatica",
      texto:
        "Intencao detectada, confianca em porcentagem e os 3 artigos mais proximos. Abaixo de 40%, escala para humano. Deterministica: mesma mensagem, mesmo resultado.",
    },
    {
      sel: '[data-testid="chat-input"]',
      titulo: "Resposta sugerida",
      texto:
        "O melhor artigo vira resposta pronta com um clique em Usar resposta; o envio entra na conversa.",
    },
    {
      sel: '[data-testid="ia-optin"]',
      titulo: "IA real, se voce quiser",
      texto:
        "Opcional e consentida: baixa ~23 MB e roda 100% no seu aparelho, sem enviar nada a servidor. Sem rede, volta ao modo deterministico sozinho.",
    },
    {
      sel: '[data-testid="restaurar-demo"]',
      titulo: "Sem medo de mexer",
      texto:
        "Isto devolve a demonstracao ao estado original, com os 70 tickets do seed.",
    },
  ],
  "vetor-analytics": [
    {
      sel: '[data-testid="kpi-total"]',
      titulo: "MRR ao vivo",
      texto:
        "Este numero recalcula a cada assinatura criada, editada ou cancelada.",
    },
    {
      sel: "#waterfallSvg",
      titulo: "A cascata do mes",
      texto:
        "Novo, expansao, contracao e churn somando o MRR: o grafico que todo founder de SaaS reconhece.",
    },
    {
      sel: "#inadimplentes",
      titulo: "Inadimplencia recuperavel",
      texto:
        "Valor em reais, dias de atraso e a regua D+1, D+3, D+7. No Brasil, boa parte do churn e cartao recusado.",
    },
    {
      sel: "#cohort",
      titulo: "Cohort de retencao",
      texto:
        "Cada safra de clientes acompanhada mes a mes. Safra nova retendo melhor e crescimento saudavel.",
    },
    {
      sel: '[data-testid="novo-registro"]',
      titulo: "Crie uma assinatura",
      texto:
        "O CRUD e real: crie, edite, cancele e veja tudo recalcular na hora.",
    },
    {
      sel: '[data-testid="restaurar-demo"]',
      titulo: "Sem medo de mexer",
      texto:
        "Isto devolve a demonstracao ao estado original. Os dados ficam so no seu navegador.",
    },
  ],
  "lastro-estoque": [
    {
      sel: '[data-testid="kpi-total"]',
      titulo: "Estoque a custo",
      texto:
        "O valor total recalcula a cada entrada, saida ou ajuste de produto.",
    },
    {
      sel: "#abaCompra",
      titulo: "Compra sugerida e curva ABC",
      texto:
        "Nesta aba: itens abaixo do ponto de pedido viram lista de compra com investimento somado, e o grafico da curva ABC.",
    },
    {
      sel: '[data-testid="lista-principal"]',
      titulo: "Tres saldos por SKU",
      texto:
        "Fisico, reservado e disponivel em colunas separadas, como a operacao pensa. Clique num item para ver o ponto de pedido com a formula.",
    },
    {
      sel: '[data-testid="busca"]',
      titulo: "Filtre a operacao",
      texto: "Por SKU, descricao, fornecedor, curva ou status de reposicao.",
    },
    {
      sel: '[data-testid="novo-registro"]',
      titulo: "Cadastre um produto",
      texto:
        "Validacao real: custo e preco precisam ser numeros, SKU nao pode repetir.",
    },
    {
      sel: '[data-testid="restaurar-demo"]',
      titulo: "Sem medo de mexer",
      texto:
        "Isto devolve a demonstracao ao estado original, com os 123 SKUs do seed.",
    },
  ],
  "mare-commerce": [
    {
      sel: '[data-testid="kpi-total"]',
      titulo: "Vendas do mes",
      texto: "Recalculado do estado a cada pedido criado, pago ou cancelado.",
    },
    {
      sel: "#abas",
      titulo: "O dia por status",
      texto:
        "Aguardando pagamento, prontos para enviar, enviados: a manha do lojista organizada.",
    },
    {
      sel: '[data-testid="lista-principal"]',
      titulo: "A fila de pedidos",
      texto:
        "PIX pendente mostra o relogio correndo; expirou, vira vencido e devolve o estoque. Abra um pedido para ver a timeline.",
    },
    {
      sel: "#graficoLinha",
      titulo: "Vendas em 30 dias",
      texto: "Grafico derivado dos proprios pedidos, nunca desenhado a mao.",
    },
    {
      sel: '[data-testid="novo-registro"]',
      titulo: "Crie um pedido manual",
      texto:
        "Telefone, WhatsApp ou balcao: adicione itens e o total soma na hora.",
    },
    {
      sel: '[data-testid="restaurar-demo"]',
      titulo: "Sem medo de mexer",
      texto:
        "Isto devolve a demonstracao ao estado original, com os 80 pedidos do seed.",
    },
  ],
  "tracao-crm": [
    {
      sel: '[data-testid="kpi-total"]',
      titulo: "Pipeline em reais",
      texto:
        "A soma de tudo que esta aberto no funil, recalculada a cada movimento.",
    },
    {
      sel: "#board",
      titulo: "Kanban arrastavel",
      texto:
        "Seis etapas, do sem contato ao fechamento. Arraste um card ou use o botao Mover. Card vermelho esta esquecido: sem proximo passo ha dias.",
    },
    {
      sel: "#abaRelatorios",
      titulo: "Funil e conversao",
      texto:
        "Nesta aba: valor por etapa, conversao etapa a etapa e o ranking de motivos de perda.",
    },
    {
      sel: '[data-testid="busca"]',
      titulo: "Filtre oportunidades",
      texto: "Por origem, temperatura ou texto livre.",
    },
    {
      sel: '[data-testid="novo-registro"]',
      titulo: "Nova oportunidade",
      texto:
        "Marcar como perdida vai exigir o motivo: e dele que sai o relatorio de objecoes.",
    },
    {
      sel: '[data-testid="restaurar-demo"]',
      titulo: "Sem medo de mexer",
      texto:
        "Isto devolve a demonstracao ao estado original, com as 60 oportunidades do seed.",
    },
  ],
  "amparo-clinica": [
    {
      sel: '[data-testid="kpi-total"]',
      titulo: "Ocupacao da agenda",
      texto: "Percentual de slots preenchidos, recalculado a cada agendamento.",
    },
    {
      sel: "#grade",
      titulo: "A grade colorida",
      texto:
        "Cada cor e um status: confirmado, aguardando, em atendimento, faltou. A recepcao enxerga o dia de uma olhada.",
    },
    {
      sel: "#regua",
      titulo: "Confirmacoes de amanha",
      texto:
        "A regua de WhatsApp da vespera: respondeu sim, confirmou; silencio libera encaixe.",
    },
    {
      sel: "#donut",
      titulo: "Convenio e particular",
      texto:
        "Faturamento separado por origem, a distincao que toda secretaria faz no telefone.",
    },
    {
      sel: '[data-testid="novo-registro"]',
      titulo: "Marque uma consulta",
      texto:
        "Convenio pede carteirinha; particular mostra o valor. Retorno em ate 30 dias sai por R$ 0.",
    },
    {
      sel: '[data-testid="restaurar-demo"]',
      titulo: "Sem medo de mexer",
      texto:
        "Isto devolve a demonstracao ao estado original, com a agenda cheia do seed.",
    },
  ],
  "cobre-cobrancas": [
    {
      sel: '[data-testid="kpi-total"]',
      titulo: "A receber no mes",
      texto: "Recalculado a cada cobranca criada, recebida ou estornada.",
    },
    {
      sel: "#graficoFluxo",
      titulo: "Fluxo de caixa",
      texto:
        "Entradas confirmadas contra valores a receber, com a linha de hoje marcada.",
    },
    {
      sel: "#cardRecuperacao",
      titulo: "O que a regua recuperou",
      texto:
        "Lembrete D-3, aviso no vencimento, segunda via em D+1, D+3 e D+7. O cartao soma a recuperacao do mes.",
    },
    {
      sel: '[data-testid="lista-principal"]',
      titulo: "PIX e boleto de verdade",
      texto:
        "Abra uma cobranca para ver o PIX copia e cola com txid e a linha digitavel em cinco blocos.",
    },
    {
      sel: '[data-testid="novo-registro"]',
      titulo: "Crie uma cobranca",
      texto:
        "Escolha a forma e veja a tarifa por cobranca recebida no detalhe.",
    },
    {
      sel: '[data-testid="restaurar-demo"]',
      titulo: "Sem medo de mexer",
      texto:
        "Isto devolve a demonstracao ao estado original, com as 90 cobrancas do seed.",
    },
  ],
  "cume-cursos": [
    {
      sel: "#catalogo",
      titulo: "Area do aluno",
      texto:
        "Cards de curso com barra de progresso. A demo abre logada como aluna, com 68% de um curso concluido.",
    },
    {
      sel: "[data-abrir]",
      titulo: "Entre num curso",
      texto:
        "Dentro: modulos com cadeado de liberacao programada, aulas que marcam progresso e a prova que libera o certificado.",
    },
    {
      sel: "#tabProdutor",
      titulo: "Painel do produtor",
      texto:
        "Do outro lado do toggle: matriculas com ultimo acesso, filtro de alunos em risco e o CRUD completo.",
    },
    {
      sel: "#tabAluno",
      titulo: "Duas visoes, um sistema",
      texto:
        "Aluno e produtor no mesmo arquivo. Tudo roda no seu navegador, com dados ficticios.",
    },
  ],
  "farol-logistica": [
    {
      sel: '[data-testid="kpi-total"]',
      titulo: "OTD do mes",
      texto: "Entregas no prazo, recalculadas a cada parada concluida.",
    },
    {
      sel: "#mapaSvg",
      titulo: "A rota no mapa",
      texto:
        "Paradas numeradas mudam de cor: amarelo pendente, verde entregue, vermelho insucesso.",
    },
    {
      sel: '[data-testid="lista-principal"]',
      titulo: "Paradas do romaneio",
      texto:
        "Abra uma parada para registrar a entrega com nome e documento, ou uma ocorrencia com codigo. Tres falhas e o pedido devolve sozinho.",
    },
    {
      sel: '[data-testid="busca"]',
      titulo: "Busque por rastreio",
      texto: "Codigo no formato nacional ou nome do destinatario.",
    },
    {
      sel: '[data-testid="novo-registro"]',
      titulo: "Adicione uma parada",
      texto: "Endereco, CEP, janela de entrega e sequencia na rota.",
    },
    {
      sel: '[data-testid="restaurar-demo"]',
      titulo: "Sem medo de mexer",
      texto:
        "Isto devolve a demonstracao ao estado original, com o romaneio do dia.",
    },
  ],
  "chave-os": [
    {
      sel: '[data-testid="kpi-total"]',
      titulo: "Concluidas no mes",
      texto:
        "Com tempo medio de atendimento e taxa de resolucao na primeira visita ao lado.",
    },
    {
      sel: "#abas",
      titulo: "OS por status",
      texto:
        "Aberta, agendada, em execucao, concluida e faturada: o workbench do gestor.",
    },
    {
      sel: '[data-testid="lista-principal"]',
      titulo: "Abra uma OS",
      texto:
        "O checklist trava a conclusao ate os itens obrigatorios estarem preenchidos, e o cliente assina na tela.",
    },
    {
      sel: "#grafico",
      titulo: "Produtividade",
      texto: "OS por tecnico e faturamento do mes, derivados do estado.",
    },
    {
      sel: '[data-testid="novo-registro"]',
      titulo: "Abra uma nova OS",
      texto:
        "Cliente, equipamento com numero de serie, prioridade e tecnico designado.",
    },
    {
      sel: '[data-testid="restaurar-demo"]',
      titulo: "Sem medo de mexer",
      texto:
        "Isto devolve a demonstracao ao estado original, com as 70 OS do seed.",
    },
  ],
  "marco-imob": [
    {
      sel: '[data-testid="kpi-total"]',
      titulo: "VGV vendido",
      texto:
        "Percentual do empreendimento vendido, recalculado a cada reserva, proposta ou venda.",
    },
    {
      sel: "#espelho",
      titulo: "O espelho de vendas",
      texto:
        "Andares nas linhas, finais nas colunas, celula colorida por status. A tela-assinatura do mercado imobiliario.",
    },
    {
      sel: '[data-testid="lista-principal"]',
      titulo: "Reservas com validade",
      texto:
        "Contagem regressiva na tela; expirou sem proposta, a unidade volta a disponivel sozinha.",
    },
    {
      sel: '[data-testid="busca"]',
      titulo: "Busque corretor ou unidade",
      texto: "Filtra a lista e destaca no espelho.",
    },
    {
      sel: '[data-testid="novo-registro"]',
      titulo: "Faca uma reserva",
      texto:
        "Escolha torre e unidade disponivel, corretor com CRECI e validade de 24 a 72 horas.",
    },
    {
      sel: '[data-testid="restaurar-demo"]',
      titulo: "Sem medo de mexer",
      texto:
        "Isto devolve a demonstracao ao estado original, com as 96 unidades do seed.",
    },
  ],
};

const CSS = `
.tour-botao{position:fixed;right:18px;bottom:56px;z-index:200;padding:10px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.4);background:#111827;color:#fff;font-family:inherit;font-weight:600;font-size:13px;letter-spacing:.04em;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.35)}
.tour-botao:hover{background:#1f2937}
.tour-botao:focus-visible{outline:2px solid #93c5fd;outline-offset:2px}
.tour-veu{position:fixed;z-index:210;pointer-events:none;border-radius:10px;box-shadow:0 0 0 9999px rgba(8,10,16,.62);transition:left .25s ease,top .25s ease,width .25s ease,height .25s ease}
.tour-caixa{position:fixed;z-index:220;max-width:min(340px,calc(100vw - 24px));background:#fff;color:#111827;border-radius:12px;padding:16px;box-shadow:0 18px 50px rgba(0,0,0,.4)}
.tour-titulo{font-weight:700;margin:0 0 6px;font-size:15px}
.tour-texto{margin:0 0 12px;font-size:13.5px;line-height:1.55;color:#374151}
.tour-acoes{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.tour-conta{margin-right:auto;font-size:12px;color:#6b7280;font-variant-numeric:tabular-nums}
.tour-acoes button{padding:7px 12px;border-radius:8px;border:1px solid #d1d5db;background:#fff;color:#111827;font-family:inherit;font-size:12.5px;cursor:pointer}
.tour-acoes button[data-tour-acao="prox"]{background:#111827;color:#fff;border-color:#111827}
.tour-acoes button:disabled{opacity:.45;cursor:default}
.tour-acoes button:focus-visible{outline:2px solid #2563eb;outline-offset:2px}
@media (max-width:480px){.tour-botao{right:12px;bottom:64px;padding:9px 13px}}
`.trim();

const ENGINE = `
(function () {
  var q = new URLSearchParams(location.search);
  if (q.has("e2e") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var TOUR_PASSOS = __PASSOS__;
  var i = -1, veu = null, caixa = null, foco = null;
  var btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = "Tour \\u00b7 60s";
  btn.setAttribute("data-testid", "tour-abrir");
  btn.setAttribute("aria-label", "Tour guiado de 60 segundos pelas funcoes do sistema");
  btn.className = "tour-botao";
  document.body.appendChild(btn);
  function visivel(el) {
    if (!el) return false;
    var r = el.getClientRects();
    return r.length > 0 && r[0].width > 0;
  }
  function alvoDo(n) {
    var p = TOUR_PASSOS[n];
    if (!p) return null;
    var el = document.querySelector(p.sel);
    return visivel(el) ? el : null;
  }
  function proxVisivel(n, dir) {
    var m = n;
    while (m >= 0 && m < TOUR_PASSOS.length) { if (alvoDo(m)) return m; m += dir; }
    return -1;
  }
  function pos() {
    var el = alvoDo(i);
    if (!el || !veu || !caixa) return;
    var r = el.getBoundingClientRect();
    veu.style.left = r.left - 8 + "px";
    veu.style.top = r.top - 8 + "px";
    veu.style.width = r.width + 16 + "px";
    veu.style.height = r.height + 16 + "px";
    var cb = caixa.getBoundingClientRect();
    var top = r.bottom + 14;
    if (top + cb.height > innerHeight - 12) top = Math.max(12, r.top - cb.height - 14);
    var left = Math.min(Math.max(12, r.left), Math.max(12, innerWidth - cb.width - 12));
    caixa.style.top = top + "px";
    caixa.style.left = left + "px";
  }
  function render() {
    var p = TOUR_PASSOS[i];
    var el = alvoDo(i);
    if (!el || !caixa) { fechar(); return; }
    el.scrollIntoView({ block: "center" });
    caixa.innerHTML =
      '<p class="tour-titulo"></p><p class="tour-texto"></p>' +
      '<div class="tour-acoes"><span class="tour-conta"></span>' +
      '<button type="button" data-tour-acao="ant">Anterior</button>' +
      '<button type="button" data-tour-acao="prox">Pr\\u00f3ximo</button>' +
      '<button type="button" data-tour-acao="sair">Sair</button></div>';
    caixa.querySelector(".tour-titulo").textContent = p.titulo;
    caixa.querySelector(".tour-texto").textContent = p.texto;
    caixa.querySelector(".tour-conta").textContent = i + 1 + "/" + TOUR_PASSOS.length;
    if (proxVisivel(i - 1, -1) < 0) caixa.querySelector('[data-tour-acao="ant"]').disabled = true;
    var prox = caixa.querySelector('[data-tour-acao="prox"]');
    if (proxVisivel(i + 1, 1) < 0) prox.textContent = "Concluir";
    setTimeout(pos, 50);
    setTimeout(pos, 350);
    prox.focus();
  }
  function abrir() {
    foco = document.activeElement;
    veu = document.createElement("div");
    veu.className = "tour-veu";
    caixa = document.createElement("div");
    caixa.className = "tour-caixa";
    caixa.setAttribute("role", "dialog");
    caixa.setAttribute("aria-modal", "true");
    caixa.setAttribute("aria-label", "Tour guiado");
    caixa.setAttribute("data-testid", "tour-caixa");
    document.body.appendChild(veu);
    document.body.appendChild(caixa);
    i = proxVisivel(0, 1);
    if (i < 0) { fechar(); return; }
    render();
    addEventListener("resize", pos);
    addEventListener("scroll", pos, true);
  }
  function fechar() {
    if (veu) veu.remove();
    if (caixa) caixa.remove();
    veu = caixa = null;
    i = -1;
    removeEventListener("resize", pos);
    removeEventListener("scroll", pos, true);
    if (foco && document.contains(foco)) foco.focus();
    else btn.focus();
  }
  function ir(dir) {
    var n = proxVisivel(i + dir, dir);
    if (n < 0) { if (dir > 0) fechar(); return; }
    i = n;
    render();
  }
  btn.addEventListener("click", function () { if (veu) fechar(); else abrir(); });
  document.addEventListener("click", function (e) {
    var alvo = e.target && e.target.closest ? e.target.closest("[data-tour-acao]") : null;
    if (!alvo) return;
    var acao = alvo.getAttribute("data-tour-acao");
    if (acao === "sair") fechar();
    else if (acao === "ant") ir(-1);
    else ir(1);
  });
  document.addEventListener("keydown", function (e) {
    if (!veu) return;
    if (e.key === "Escape") fechar();
    else if (e.key === "ArrowRight") ir(1);
    else if (e.key === "ArrowLeft") ir(-1);
  });
})();
`.trim();

const ABRE = "<!-- tour:inicio -->";
const FECHA = "<!-- tour:fim -->";

let falhas = 0;
for (const [slug, passos] of Object.entries(PASSOS)) {
  const arquivo = join(RAIZ, "public", "trabalhos", slug, "index.html");
  if (!existsSync(arquivo)) {
    console.log(`[FAIL] ${slug}: index.html nao existe`);
    falhas += 1;
    continue;
  }
  let html = readFileSync(arquivo, "utf8");

  // valida que todo seletor dos passos existe no proprio arquivo
  const ausentes = passos.filter((p) => {
    if (p.sel.startsWith("#")) return !html.includes(`id="${p.sel.slice(1)}"`);
    const m = p.sel.match(/^\[data-testid="([^"]+)"\]$/);
    if (m) return !html.includes(`data-testid="${m[1]}"`);
    return false;
  });
  if (ausentes.length) {
    console.log(
      `[FAIL] ${slug}: seletor(es) ausente(s): ${ausentes.map((p) => p.sel).join(", ")}`,
    );
    falhas += 1;
    continue;
  }

  const bloco =
    `${ABRE}\n<style>\n${CSS}\n</style>\n<script>\n` +
    ENGINE.replace("__PASSOS__", JSON.stringify(passos)) +
    `\n</script>\n${FECHA}`;

  if (html.includes(ABRE)) {
    // reinjecao idempotente: troca o que esta entre marcadores
    const inicio = html.indexOf(ABRE);
    const fim = html.indexOf(FECHA) + FECHA.length;
    html = html.slice(0, inicio) + bloco + html.slice(fim);
  } else {
    html = html.replace("</body>", `${bloco}\n</body>`);
  }
  writeFileSync(arquivo, html);
  console.log(`[OK] ${slug}: tour injetado (${passos.length} passos)`);
}

if (falhas > 0) {
  console.log(`\n${falhas} demo(s) em FAIL.`);
  process.exit(1);
}
console.log("\nTour injetado em todas as demos.");
