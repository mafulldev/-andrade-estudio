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
  {
    slug: "nascente-refis",
    nome: "NASCENTE",
    nicho: "Loja de refis de filtro",
    desc: "O cliente acha o refil pela marca do purificador ou pelo desenho do encaixe, e o carrinho trava o que não serve. A loja avisa quem está perto da troca e mede quem volta a comprar.",
    funciona: "Loja com compatibilidade · painel de recompra",
    img: "/trabalhos/nascente-refis/img/capa.svg",
    extras: [{ arquivo: "painel.html", rotulo: "Painel da loja" }],
  },
  {
    slug: "grao-treinamentos",
    nome: "GRÃO",
    nicho: "Treinamento de rede de cafeterias",
    desc: "O novato entra com um código, faz aula curta e prova por módulo e sai com certificado. O gerente vê quem parou, quanto tempo a trilha leva e qual aula passou da revisão.",
    funciona: "Trilha do novato · painel da rede",
    img: "/trabalhos/grao-treinamentos/img/capa.svg",
    extras: [{ arquivo: "painel.html", rotulo: "Painel da rede" }],
  },
  {
    slug: "cerne-valvulas",
    nome: "CERNE",
    nicho: "Fabricante exportador de válvulas",
    desc: "Site e ficha técnica em português, inglês e espanhol. Termo técnico só aparece traduzido depois que a engenharia aprova, e cada amostra vai ao representante do território.",
    funciona: "Site em 3 idiomas · painel de exportação",
    img: "/trabalhos/cerne-valvulas/img/capa.svg",
    extras: [
      { arquivo: "ficha.html?p=esf&l=en", rotulo: "Ficha em inglês" },
      { arquivo: "painel.html", rotulo: "Painel de exportação" },
    ],
  },
  {
    slug: "escora-andaimes",
    nome: "ESCORA",
    nicho: "Diretório de locação de andaimes",
    desc: "A obra pede cotação a até 3 locadoras do bairro e acompanha cada resposta. O dono do diretório vê quem aceita pedidos, de onde vêm as obras e quais contratos passam numa venda.",
    funciona: "Diretório com cotação · painel do dono",
    img: "/trabalhos/escora-andaimes/img/capa.svg",
    extras: [{ arquivo: "painel.html", rotulo: "Painel do diretório" }],
  },
  {
    slug: "ciclo-renovacoes",
    nome: "CICLO",
    nicho: "Renovação de contratos de climatização",
    desc: "A empresa de manutenção importa a planilha de contratos e ganha uma fila semanal por vendedor, do vencido ao que vence em 60 dias. Contrato de quem saiu da empresa é redistribuído, e o painel compara as renovações antes do prazo com a planilha.",
    funciona: "Fila de renovações · resultado do piloto",
    img: "/trabalhos/ciclo-renovacoes/img/capa.svg",
    extras: [{ arquivo: "app.html", rotulo: "Fila de renovações" }],
  },
  {
    slug: "trama-editais",
    nome: "TRAMA",
    nicho: "Radar de editais de uniforme escolar",
    desc: "Lê o item de cada edital, acha tecido, composição e gramatura e só avisa a confecção do que ela produz, na UF e no prazo dela. Mede a precisão dos alertas e confere uma amostra na fonte para achar o que escapou.",
    funciona: "Boletim por perfil · conferência na fonte",
    img: "/trabalhos/trama-editais/img/capa.svg",
    extras: [{ arquivo: "app.html", rotulo: "Radar de editais" }],
  },
  {
    slug: "esquadro-aprovacao",
    nome: "ESQUADRO",
    nicho: "Aprovação de projeto para marcenarias",
    desc: "Cada desenho vira uma versão numerada. O cliente aprova pelo link com código no e-mail, e a oficina só libera o plano de corte da versão aprovada. O painel mede as peças refeitas por versão errada.",
    funciona: "Link de aprovação · corte travado por versão",
    img: "/trabalhos/esquadro-aprovacao/img/capa.svg",
    extras: [
      { arquivo: "app.html", rotulo: "Painel da oficina" },
      { arquivo: "aprovar.html?t=prado3serv", rotulo: "Link do cliente" },
    ],
  },
];
