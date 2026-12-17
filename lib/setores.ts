// Fonte única da seção "Sistemas por setor" do portfólio (#sistemas-setor):
// demos de sistemas sob medida para nichos com uma dor operacional clara
// (orçamento técnico, preço por lote, rota fixa). Mesmo formato de
// lib/negocios.ts, mas fora da loja: são projetos sob medida, não templates.
// Cada demo vive em /trabalhos/<slug>/ (HTML estático, dados fictícios).
// O selftest (E9b2) confere que todo slug, página extra e imagem existe.

import type { Negocio } from "./negocios";

export const SETORES: Negocio[] = [
  {
    slug: "alisio-climatizacao",
    nome: "ALÍSIO",
    nicho: "Instalação de ar-condicionado",
    desc: "Orçamento técnico em cinco passos: o cliente informa o CEP, vê se está na área atendida, recebe a faixa de preço e reserva a visita pelos turnos livres.",
    funciona: "Orçamento e visita · painel da equipe",
    img: "/trabalhos/alisio-climatizacao/img/capa.svg",
    extras: [{ arquivo: "painel.html", rotulo: "Painel da equipe" }],
  },
  {
    slug: "dobra-embalagens",
    nome: "DOBRA",
    nicho: "Gráfica de embalagens",
    desc: "O cliente digita as medidas da caixa, vê a planificação desenhada e o preço por unidade em quatro tamanhos de lote. O vendedor confere antes da proposta.",
    funciona: "Calculadora de lote · painel de cotações",
    img: "/trabalhos/dobra-embalagens/img/capa.svg",
    extras: [{ arquivo: "painel.html", rotulo: "Painel de cotações" }],
  },
  {
    slug: "bolha-pet",
    nome: "BOLHA",
    nicho: "Banho e tosa em van",
    desc: "A van roda bairros fixos por dia. O tutor escolhe o horário em que ela passa na rua dele, paga o sinal, e quem cancela libera a vaga para a fila do bairro.",
    funciona: "Agenda por rota · painel da van",
    img: "/trabalhos/bolha-pet/img/capa.svg",
    extras: [{ arquivo: "painel.html", rotulo: "Rota da van" }],
  },
  {
    slug: "lastro-contabil",
    nome: "LASTRO",
    nicho: "Escritório de contabilidade",
    desc: "Cada empresa entra com o próprio código e vê a lista do mês por regime. O escritório confere, recusa com motivo e copia a cobrança pronta, sem caçar documento no WhatsApp.",
    funciona: "Portal do cliente · painel do escritório",
    img: "/trabalhos/lastro-contabil/img/capa.svg",
    extras: [
      { arquivo: "portal.html#TRIGO-2041", rotulo: "Portal do cliente" },
      { arquivo: "painel.html", rotulo: "Painel do escritório" },
    ],
  },
  {
    slug: "veio-irrigacao",
    nome: "VEIO",
    nicho: "Distribuidor de irrigação",
    desc: "O lojista repete o pedido de cada fazenda, acha a peça pelo diâmetro quando não sabe o código e recebe o aviso de conexão que não bate com o tubo antes de enviar.",
    funciona: "Catálogo de recompra · painel do distribuidor",
    img: "/trabalhos/veio-irrigacao/img/capa.svg",
    extras: [{ arquivo: "painel.html", rotulo: "Painel do distribuidor" }],
  },
  {
    slug: "farol-energia",
    nome: "FAROL",
    nicho: "Energia solar para galpões",
    desc: "Calculadora de potência, economia e retorno em faixa, com memória de cálculo e folha de premissas para imprimir. A equipe recebe o lead já qualificado por regra.",
    funciona: "Calculadora solar · painel da equipe",
    img: "/trabalhos/farol-energia/img/capa.svg",
    extras: [{ arquivo: "painel.html", rotulo: "Painel da equipe" }],
  },
];
