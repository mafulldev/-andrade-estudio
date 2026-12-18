// Páginas por segmento (/sites/<slug>): a porta de entrada pelo Google para
// quem procura "site para barbearia", "site para dentista" e afins.
// Fonte única: página, sitemap, ficha de dados estruturados e prefill do
// diagnóstico (?segmento=<slug>) derivam daqui. Cada segmento aponta para uma
// demonstração que já existe e para os produtos reais da Loja; nada de
// cliente, número ou depoimento inventado.

import type { Funcionalidade, Objetivo, Segmento } from "./motor";

export type PaginaSegmento = {
  slug: string;
  /** como aparece no título: "Site para barbearia" */
  rotulo: string;
  /** o negócio no plural, em minúsculas: "barbearias" */
  plural: string;
  tituloSeo: string;
  descricaoSeo: string;
  /** o problema do dono, em 2 ou 3 frases */
  dor: string;
  /** o que o site faz, item por item */
  faz: string[];
  demo: { nome: string; url: string; img: string };
  /** slugs da Loja: site pronto e template do mesmo desenho */
  produtoSite: string;
  produtoTemplate: string;
  prefill: { segmento: Segmento; objetivo: Objetivo; func: Funcionalidade[] };
  perguntas: { pergunta: string; resposta: string }[];
};

export const CIDADES = ["Sumaré", "Hortolândia", "Nova Odessa", "Americana", "Campinas", "Paulínia"];

const PERGUNTA_PRAZO = {
  pergunta: "Em quanto tempo o site fica no ar?",
  resposta:
    "O site pronto com o seu nome, logo, fotos e textos tem prévia em 1 dia útil, ou em até 5 dias úteis quando inclui sistema (agenda, pedidos ou orçamentos). Depois da prévia há uma rodada de ajustes.",
};
const PERGUNTA_DOMINIO = {
  pergunta: "O domínio e o site ficam em nome de quem?",
  resposta:
    "Sempre em seu nome. O estúdio configura e entrega os acessos documentados. Se preferir fazer sozinho, o template traz o código completo e o passo a passo para publicar de graça.",
};

export const SEGMENTOS_PAGINA: PaginaSegmento[] = [
  {
    slug: "barbearia",
    rotulo: "Site para barbearia",
    plural: "barbearias",
    tituloSeo: "Site para barbearia com agendamento online",
    descricaoSeo: "Site para barbearia com agendamento online em 5 passos e agenda do dia no painel do barbeiro. Prévia em até 5 dias úteis. Sumaré e região.",
    dor: "Cliente que manda mensagem às 23h para marcar corte e só recebe resposta no dia seguinte vai para a barbearia que respondeu primeiro. E o caderno de horários some, molha ou fica no balcão.",
    faz: [
      "Agendamento em 5 passos: serviço, barbeiro, horário, dados e confirmação",
      "Agenda do dia no painel do barbeiro, com os horários livres de cada um",
      "Preços e duração de cada serviço à vista, sem precisar perguntar",
      "Botão de WhatsApp e mapa para chegar",
    ],
    demo: { nome: "RISCO", url: "/trabalhos/risco-barbearia/index.html", img: "/trabalhos/risco-barbearia/img/hero-sm.webp" },
    produtoSite: "risco-barbearia",
    produtoTemplate: "template-risco-barbearia",
    prefill: { segmento: "servicos", objetivo: "agendamentos", func: ["agendamento", "admin"] },
    perguntas: [
      { pergunta: "O cliente consegue escolher o barbeiro?", resposta: "Sim. O agendamento pergunta o serviço, depois o barbeiro e só mostra os horários livres daquele barbeiro." },
      PERGUNTA_PRAZO,
      PERGUNTA_DOMINIO,
    ],
  },
  {
    slug: "dentista",
    rotulo: "Site para dentista",
    plural: "consultórios odontológicos",
    tituloSeo: "Site para dentista e clínica odontológica com agendamento",
    descricaoSeo: "Site para dentista com agendamento de consulta e ficha pré-consulta que chega à recepção antes do paciente. Sumaré, Campinas e região.",
    dor: "A recepção passa o dia respondendo as mesmas perguntas e preenchendo ficha no balcão. Paciente novo procura no Google, não acha horário nem convênio e liga para outro consultório.",
    faz: [
      "Agendamento de consulta pelo site, por especialidade",
      "Ficha pré-consulta preenchida em casa e entregue à recepção",
      "Tratamentos, equipe e convênios explicados em linguagem simples",
      "Painel da recepção com as consultas do dia",
    ],
    demo: { nome: "ALVA", url: "/trabalhos/alva-odontologia/index.html", img: "/trabalhos/alva-odontologia/img/cadeira-sm.webp" },
    produtoSite: "alva-odontologia",
    produtoTemplate: "template-alva-odontologia",
    prefill: { segmento: "saude", objetivo: "agendamentos", func: ["agendamento", "admin"] },
    perguntas: [
      { pergunta: "A ficha do paciente fica guardada com segurança?", resposta: "No site pronto, a ficha vai para o painel da clínica com acesso por senha. Dados de saúde seguem a LGPD: o paciente autoriza o uso na hora de enviar." },
      PERGUNTA_PRAZO,
      PERGUNTA_DOMINIO,
    ],
  },
  {
    slug: "mercadinho",
    rotulo: "Site para mercadinho",
    plural: "mercadinhos e empórios",
    tituloSeo: "Site para mercadinho com catálogo e pedido pelo WhatsApp",
    descricaoSeo: "Site para mercadinho de bairro: catálogo com sacola, pedido pronto no WhatsApp da loja e painel de separação. Sem taxa por pedido.",
    dor: "Pedido por áudio no WhatsApp vira lista escrita à mão, item esquecido e cliente irritado. Aplicativo de entrega cobra comissão de cada venda do bairro.",
    faz: [
      "Catálogo por categoria, com sacola e total na hora",
      "Pedido que chega pronto, item por item, no WhatsApp da loja",
      "Painel de pedidos com status de separação e entrega",
      "Sem comissão por pedido: o site é seu",
    ],
    demo: { nome: "ESQUINA", url: "/trabalhos/esquina-mercadinho/index.html", img: "/trabalhos/esquina-mercadinho/img/hortifruti-sm.webp" },
    produtoSite: "esquina-mercadinho",
    produtoTemplate: "template-esquina-mercadinho",
    prefill: { segmento: "loja", objetivo: "vender", func: ["admin"] },
    perguntas: [
      { pergunta: "Preciso cadastrar todos os produtos?", resposta: "Não no começo. O site pode abrir com os produtos que mais saem e crescer aos poucos. A troca de preço é feita no próprio arquivo de dados, com guia em português." },
      PERGUNTA_PRAZO,
      PERGUNTA_DOMINIO,
    ],
  },
  {
    slug: "pilates",
    rotulo: "Site para estúdio de pilates",
    plural: "estúdios de pilates",
    tituloSeo: "Site para estúdio de pilates com aula experimental",
    descricaoSeo: "Site para estúdio de pilates com calculadora de planos, pedido de aula experimental, grade de horários e área do aluno. Sumaré e região.",
    dor: "Quem procura pilates quer saber preço e horário antes de visitar. Se o site não mostra, a pessoa manda mensagem, espera e muitas vezes desiste antes da aula experimental.",
    faz: [
      "Calculadora de planos: vezes por semana e valor do mês na hora",
      "Pedido de aula experimental com horário preferido",
      "Grade de horários com vagas por turma",
      "Área do aluno para acompanhar as aulas",
    ],
    demo: { nome: "NÚCLEO", url: "/trabalhos/nucleo-pilates/index.html", img: "/trabalhos/nucleo-pilates/img/hero-sm.webp" },
    produtoSite: "nucleo-pilates",
    produtoTemplate: "template-nucleo-pilates",
    prefill: { segmento: "saude", objetivo: "agendamentos", func: ["agendamento", "membros"] },
    perguntas: [
      { pergunta: "Serve para academia ou estúdio de funcional?", resposta: "Sim. O desenho é o mesmo para qualquer estúdio com planos mensais e turmas: muda o nome das modalidades, os preços e a grade." },
      PERGUNTA_PRAZO,
      PERGUNTA_DOMINIO,
    ],
  },
  {
    slug: "oficina-mecanica",
    rotulo: "Site para oficina mecânica",
    plural: "oficinas mecânicas",
    tituloSeo: "Site para oficina mecânica com orçamento e acompanhamento",
    descricaoSeo: "Site para oficina mecânica com orçamento guiado com foto do problema e acompanhamento do serviço por etapas, como rastreio. Sumaré e região.",
    dor: "O cliente liga três vezes para saber se o carro ficou pronto e a equipe para o serviço para atender. Orçamento por telefone, sem foto, vira retrabalho.",
    faz: [
      "Orçamento guiado com foto do problema, enviado pelo site",
      "Acompanhamento do serviço etapa por etapa, como rastreio de entrega",
      "Painel da oficina para mudar a etapa de cada carro",
      "Serviços, marcas atendidas e mapa de chegada",
    ],
    demo: { nome: "BIELA", url: "/trabalhos/biela-oficina/index.html", img: "/trabalhos/biela-oficina/img/hero-sm.webp" },
    produtoSite: "biela-oficina",
    produtoTemplate: "template-biela-oficina",
    prefill: { segmento: "servicos", objetivo: "contatos", func: ["admin"] },
    perguntas: [
      { pergunta: "O cliente precisa baixar aplicativo para acompanhar?", resposta: "Não. Ele recebe um link e vê a etapa do carro no navegador do celular." },
      PERGUNTA_PRAZO,
      PERGUNTA_DOMINIO,
    ],
  },
  {
    slug: "restaurante",
    rotulo: "Site para restaurante",
    plural: "restaurantes e bares",
    tituloSeo: "Site para restaurante com cardápio e reservas",
    descricaoSeo: "Site para restaurante e bar com cardápio, galeria de pratos, ambiente, pedido de reserva e mapa. Prévia em 1 dia útil. Sumaré e região.",
    dor: "Cardápio em PDF não abre bem no celular, ninguém sabe se precisa reservar e a foto do Google é a que um cliente tirou com pouca luz.",
    faz: [
      "Cardápio que abre rápido no celular, com preços",
      "Galeria de pratos e do ambiente",
      "Pedido de reserva com data, horário e número de pessoas",
      "Mapa, horários e botão de WhatsApp",
    ],
    demo: { nome: "BRASA", url: "/demos/brasa", img: "/demos/brasa/hero.avif" },
    produtoSite: "brasa",
    produtoTemplate: "template-brasa",
    prefill: { segmento: "restaurante", objetivo: "contatos", func: [] },
    perguntas: [
      { pergunta: "Dá para trocar o cardápio sozinho?", resposta: "Sim. Os pratos e preços ficam num arquivo de dados simples, com guia em português para editar." },
      PERGUNTA_PRAZO,
      PERGUNTA_DOMINIO,
    ],
  },
  {
    slug: "clinica",
    rotulo: "Site para clínica e consultório",
    plural: "clínicas e consultórios",
    tituloSeo: "Site para clínica e consultório com pedido de agendamento",
    descricaoSeo: "Site para clínica e consultório: especialidades, equipe, convênios e pedido de agendamento em poucos passos. Prévia em 1 dia útil. Sumaré e região.",
    dor: "Paciente compara clínicas pelo celular. Sem especialidades claras, equipe e um jeito simples de pedir horário, ele liga para a próxima da lista.",
    faz: [
      "Especialidades e equipe com foto e registro profissional",
      "Pedido de agendamento em poucos passos",
      "Convênios e preparo de exames explicados",
      "Mapa, horários e botão de WhatsApp",
    ],
    demo: { nome: "VITTA", url: "/demos/vitta", img: "/demos/vitta/corredor.avif" },
    produtoSite: "vitta",
    produtoTemplate: "template-vitta",
    prefill: { segmento: "saude", objetivo: "agendamentos", func: [] },
    perguntas: [
      { pergunta: "Serve para psicólogo, nutricionista ou fisioterapeuta?", resposta: "Sim. O desenho funciona para qualquer consultório: muda o nome das especialidades, a equipe e as fotos." },
      PERGUNTA_PRAZO,
      PERGUNTA_DOMINIO,
    ],
  },
  {
    slug: "advocacia",
    rotulo: "Site para escritório de advocacia",
    plural: "escritórios de advocacia",
    tituloSeo: "Site para advogado e escritório de advocacia",
    descricaoSeo: "Site para advogado e escritório de advocacia: áreas de atuação, equipe e contato qualificado, dentro das regras de publicidade da OAB.",
    dor: "Quem precisa de advogado pesquisa a área antes de ligar. Perfil em rede social não mostra áreas de atuação nem passa a seriedade que o cliente espera.",
    faz: [
      "Áreas de atuação explicadas em linguagem simples",
      "Equipe com formação e número da OAB",
      "Contato qualificado: o cliente diz a área e o assunto antes de falar",
      "Texto informativo, sem promessa de resultado, como pede a OAB",
    ],
    demo: { nome: "FORO", url: "/demos/foro", img: "/demos/foro/arquivo.avif" },
    produtoSite: "foro",
    produtoTemplate: "template-foro",
    prefill: { segmento: "advocacia", objetivo: "contatos", func: [] },
    perguntas: [
      { pergunta: "O site segue as regras de publicidade da OAB?", resposta: "O texto é informativo e sóbrio, sem promessa de resultado nem captação ativa. A revisão final do conteúdo é sua, como responsável pelo escritório." },
      PERGUNTA_PRAZO,
      PERGUNTA_DOMINIO,
    ],
  },
  {
    slug: "prestador-de-servicos",
    rotulo: "Site para prestador de serviços",
    plural: "eletricistas, encanadores, pintores e outros prestadores",
    tituloSeo: "Site para prestador de serviços com orçamento rápido",
    descricaoSeo: "Site para eletricista, encanador, pintor e outros prestadores: serviços, bairros atendidos e pedido de orçamento rápido. Sumaré e região.",
    dor: "Indicação boca a boca tem limite. Quem procura no Google \"eletricista perto de mim\" chama quem aparece com serviços, região atendida e um jeito fácil de pedir orçamento.",
    faz: [
      "Serviços com o que está incluso",
      "Bairros e cidades atendidos",
      "Pedido de orçamento rápido, direto para o seu WhatsApp",
      "Fotos de trabalhos feitos",
    ],
    demo: { nome: "PRUMO", url: "/demos/prumo", img: "/demos/prumo/hero-equipe.avif" },
    produtoSite: "prumo",
    produtoTemplate: "template-prumo",
    prefill: { segmento: "servicos", objetivo: "contatos", func: [] },
    perguntas: [
      { pergunta: "Também consigo mandar orçamento com Pix?", resposta: "Sim, com o Orçamento e Cobrança com Pix da ANDRADE: orçamento em link, aceite com um clique e QR do Pix, por assinatura mensal." },
      PERGUNTA_PRAZO,
      PERGUNTA_DOMINIO,
    ],
  },
  {
    slug: "imobiliaria",
    rotulo: "Site para imobiliária e corretor",
    plural: "imobiliárias e corretores",
    tituloSeo: "Site para imobiliária e corretor de imóveis",
    descricaoSeo: "Site para imobiliária e corretor: imóveis em destaque, filtros por tipo e bairro e contato por imóvel. Prévia em 1 dia útil. Sumaré e região.",
    dor: "Portal de imóveis mistura o seu anúncio com o do concorrente ao lado. No site próprio, o cliente só vê os seus imóveis e fala direto com você.",
    faz: [
      "Imóveis em destaque com fotos e características",
      "Filtros por tipo, bairro e faixa de preço",
      "Contato por imóvel: você sabe de qual anúncio veio o interesse",
      "Página do corretor com CRECI",
    ],
    demo: { nome: "SOLAR", url: "/demos/solar", img: "/demos/solar/casa-patio-fachada.avif" },
    produtoSite: "solar",
    produtoTemplate: "template-solar",
    prefill: { segmento: "imobiliario", objetivo: "contatos", func: [] },
    perguntas: [
      { pergunta: "Dá para cadastrar imóveis sozinho?", resposta: "No site pronto, os imóveis ficam num arquivo de dados com guia de edição. Para cadastro com painel e muitos imóveis, o diagnóstico estima um sistema sob medida." },
      PERGUNTA_PRAZO,
      PERGUNTA_DOMINIO,
    ],
  },
];

export function segmentoPorSlug(slug: string): PaginaSegmento | undefined {
  return SEGMENTOS_PAGINA.find((s) => s.slug === slug);
}
