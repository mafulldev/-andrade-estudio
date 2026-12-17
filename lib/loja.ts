// Fonte única da Loja (/loja): o que se compra pelo site.
// O preço vale SÓ daqui: o checkout no servidor lê este arquivo e nunca
// confia em valor vindo do navegador. Preços em centavos.
//
// Categorias por dificuldade, funcionalidades e retorno para quem compra
// (faixas pedidas pelo dono em 16/12; valores escolhidos pelo estúdio):
//   1 Templates        R$ 200 a 600    você mesmo edita e publica
//   2 Sites prontos    R$ 600 a 3.000  o estúdio personaliza e publica
//   3 Estruturados     acima de 3.000  loja virtual (6.500+) e plataforma (9.000+),
//                                      os mesmos valores de partida do motor do diagnóstico
//   + Assinaturas      mensais         ferramentas da Fase 2 (em breve)

import { NEGOCIOS } from "./negocios";

export type Categoria = "template" | "site" | "estruturado" | "assinatura";

export type TipoProduto =
  | "template-apresentacao"
  | "template-sistema"
  | "template-premium"
  | "site-apresentacao"
  | "site-sistema"
  | "loja-virtual"
  | "plataforma"
  | "assinatura";

// comprar: paga direto no site · proposta: vai ao diagnóstico ·
// assinar: teste grátis e assinatura na página do produto · em-breve: só vitrine
export type Acao = "comprar" | "proposta" | "assinar" | "em-breve";

export type Produto = {
  slug: string;
  nome: string;
  nicho: string;
  categoria: Categoria;
  tipo: TipoProduto;
  resumo: string;
  // centavos; assinatura: valor mensal; proposta: valor de partida
  precoCentavos: number;
  prazo: string;
  inclui: string[];
  acao: Acao;
  // demonstração ao vivo (nova aba)
  demo?: string;
  img?: string;
  // o mesmo desenho na outra categoria (template <-> site pronto)
  alternativa?: string;
  /** página do produto para testar antes de assinar (assinaturas) */
  pagina?: string;
  // atalho: à venda direto no site
  disponivel: boolean;
};

export const ROTULO_TIPO: Record<TipoProduto, string> = {
  "template-apresentacao": "Template de apresentação",
  "template-sistema": "Template com sistema",
  "template-premium": "Template premium",
  "site-apresentacao": "Site de apresentação",
  "site-sistema": "Site com sistema",
  "loja-virtual": "Loja virtual",
  plataforma: "Plataforma sob medida",
  assinatura: "Assinatura",
};

export type InfoCategoria = {
  categoria: Categoria;
  id: string;
  nivel: string;
  titulo: string;
  faixa: string;
  desc: string;
  // o que muda no faturamento de quem compra
  retorno: string;
  dificuldade: string;
};

export const CATEGORIAS: InfoCategoria[] = [
  {
    categoria: "template",
    id: "templates",
    nivel: "Nível 1",
    titulo: "Templates",
    faixa: "R$ 290 a R$ 490",
    desc: "O código completo do site para você mesmo trocar textos, fotos e cores e publicar. Ideal para quem tem pouco orçamento e algum jeito com computador.",
    retorno: "Coloca o negócio no Google e no WhatsApp gastando pouco.",
    dificuldade: "Você edita e publica, com guia passo a passo.",
  },
  {
    categoria: "site",
    id: "sites-prontos",
    nivel: "Nível 2",
    titulo: "Sites prontos personalizados",
    faixa: "R$ 990 a R$ 2.400",
    desc: "O estúdio aplica a sua marca, publica com domínio em seu nome e entrega funcionando. Você não mexe em nada.",
    retorno: "Transforma visitas em contatos, pedidos e agendamentos.",
    dificuldade: "Feito pelo estúdio, pronto em poucos dias.",
  },
  {
    categoria: "estruturado",
    id: "estruturados",
    nivel: "Nível 3",
    titulo: "Projetos estruturados",
    faixa: "A partir de R$ 6.500",
    desc: "Loja virtual com pagamento online e plataformas com área de clientes, painéis e integrações, desenhadas para o seu processo.",
    retorno: "Vende e atende sozinho, 24 horas, com pagamento online.",
    dificuldade: "Sob medida, com proposta por escrito.",
  },
  {
    categoria: "assinatura",
    id: "assinaturas",
    nivel: "Mensal",
    titulo: "Ferramentas por assinatura",
    faixa: "R$ 29 a R$ 79 por mês",
    desc: "Ferramentas com IA que trabalham todo mês pelo seu negócio. Teste grátis em cada uma e assine quando quiser.",
    retorno: "Atendimento, cobrança, posts e avaliações no automático.",
    dificuldade: "Ativação no mesmo dia, cancela quando quiser.",
  },
];

// ---------- desenhos disponíveis ----------

type Desenho = {
  slug: string;
  nome: string;
  nicho: string;
  resumo: string;
  demo: string;
  img: string;
  sistema: boolean;
};

const APRESENTACAO: [string, string, string, string, string][] = [
  ["brasa", "BRASA", "Restaurantes", "Cardápio, ambiente e reservas para restaurantes e bares, com galeria de pratos e mapa.", "hero"],
  ["vitta", "VITTA", "Saúde", "Clínicas e consultórios: especialidades, equipe e pedido de agendamento.", "corredor"],
  ["foro", "FORO", "Advocacia", "Escritórios de advocacia: áreas de atuação, equipe e contato qualificado.", "arquivo"],
  ["prumo", "PRUMO", "Serviços locais", "Prestadores de serviço: serviços, área atendida e orçamento rápido.", "hero-equipe"],
  ["solar", "SOLAR", "Imobiliário", "Imobiliárias e corretores: imóveis em destaque, filtros e contato por imóvel.", "casa-patio-fachada"],
];

const DESENHOS: Desenho[] = [
  ...NEGOCIOS.map((n) => ({
    slug: n.slug,
    nome: n.nome,
    nicho: n.nicho,
    resumo: n.desc,
    demo: `/trabalhos/${n.slug}/index.html`,
    img: n.img,
    sistema: true,
  })),
  ...APRESENTACAO.map(([slug, nome, nicho, resumo, foto]) => ({
    slug,
    nome,
    nicho,
    resumo,
    demo: `/demos/${slug}`,
    img: `/demos/${slug}/${foto}.avif`,
    sistema: false,
  })),
];

// ---------- nível 1: templates ----------

const INCLUI_TEMPLATE_APRESENTACAO = [
  "Código completo do site, pronto para editar",
  "Guia em português para trocar textos, fotos e cores",
  "Passo a passo para publicar de graça na internet",
  "Uso liberado para um negócio",
];

const INCLUI_TEMPLATE_SISTEMA = [
  "Código completo do site e do painel do dono",
  "Guia em português para trocar textos, fotos e cores",
  "Passo a passo para publicar de graça na internet",
  "Painel demonstrativo: os dados ficam no navegador, sem servidor",
];

const TEMPLATES: Produto[] = DESENHOS.map((d) => ({
  slug: `template-${d.slug}`,
  nome: d.nome,
  nicho: d.nicho,
  categoria: "template",
  tipo: d.sistema ? "template-sistema" : "template-apresentacao",
  resumo: d.resumo,
  precoCentavos: d.sistema ? 49000 : 29000,
  prazo: "Link de download por e-mail assim que o pagamento é aprovado",
  inclui: d.sistema ? INCLUI_TEMPLATE_SISTEMA : INCLUI_TEMPLATE_APRESENTACAO,
  acao: "comprar",
  demo: d.demo,
  img: d.img,
  alternativa: d.slug,
  disponivel: true,
}));

// ---------- nível 1: templates premium (sites conceito do portfólio) ----------
// Página única com animações de alto padrão, em HTML, CSS e JavaScript.
// Só template: não há versão "site pronto" destes desenhos.

const INCLUI_TEMPLATE_PREMIUM = [
  "Código completo do site, em HTML, CSS e JavaScript",
  "Animações de rolagem e efeitos de alto padrão prontos",
  "Guia em português para trocar textos, fotos e cores",
  "Uso liberado para um negócio",
];

const PREMIUM: [string, string, string, string, string, boolean][] = [
  ["meridiano", "MERIDIANO", "Turismo e expedições", "Agências de viagem e turismo de experiência: roteiros em capítulos, paisagens em tela cheia e pedido de viagem.", "img/patagonia.jpg", false],
  ["the-silent-vault", "THE SILENT VAULT", "Finanças e investimentos", "Gestoras, family offices e consultorias financeiras: posicionamento discreto, números e área de contato reservado.", "img/photo-1486406146926-c627a92ad1ab-w1920-4cb6e2.jpg", true],
  ["the-longevity-sanctuary", "THE LONGEVITY SANCTUARY", "Bem-estar e spa", "Spas, clínicas de bem-estar e retiros: programas, ambientes, equipe e reserva de avaliação.", "img/photo-1506126613408-eca07ce68773-w1900-7a9d33.jpg", true],
  ["the-invisible-engine", "THE INVISIBLE ENGINE", "Tecnologia e IA", "Empresas de tecnologia e software: produto, números de desempenho, casos e contato comercial.", "img/photo-1558494949-ef010cbdcc31-w1920-b8df78.jpg", true],
  ["precision-smile-atelier", "PRECISION SMILE ATELIER", "Odontologia estética", "Clínicas de odontologia estética: tratamentos, antes e depois, equipe e agendamento de consulta.", "img/photo-1629909613654-28e377c37b09-w1920-db1e16.jpg", true],
];

const TEMPLATES_PREMIUM: Produto[] = PREMIUM.map(([slug, nome, nicho, resumo, foto, ingles]) => ({
  slug: `template-${slug}`,
  nome,
  nicho,
  categoria: "template",
  tipo: "template-premium",
  resumo: ingles ? `${resumo} Textos de exemplo em inglês.` : resumo,
  precoCentavos: 39000,
  prazo: "Link de download por e-mail assim que o pagamento é aprovado",
  inclui: ingles ? [...INCLUI_TEMPLATE_PREMIUM, "Textos de exemplo em inglês: troque pelos seus"] : INCLUI_TEMPLATE_PREMIUM,
  acao: "comprar",
  demo: `/trabalhos/${slug}/index.html`,
  img: `/trabalhos/${slug}/${foto}`,
  disponivel: true,
}));

// ---------- nível 2: sites prontos personalizados ----------

const INCLUI_SITE_APRESENTACAO = [
  "O desenho do seu segmento com a sua logo, cores, textos e fotos",
  "Botão de WhatsApp, mapa e formulário de contato funcionando",
  "Publicação com domínio e acessos em seu nome",
  "Uma rodada de ajustes depois da prévia",
];

const INCLUI_SITE_SISTEMA = [
  "Site completo com a sua logo, cores, textos e fotos",
  "Sistema funcionando de verdade: agenda, pedidos ou orçamentos no painel do dono",
  "Publicação com domínio e acessos em seu nome",
  "Treinamento de uso e uma rodada de ajustes",
];

const SITES: Produto[] = DESENHOS.map((d) => ({
  slug: d.slug,
  nome: d.nome,
  nicho: d.nicho,
  categoria: "site",
  tipo: d.sistema ? "site-sistema" : "site-apresentacao",
  resumo: d.resumo,
  precoCentavos: d.sistema ? 240000 : 99000,
  prazo: d.sistema ? "Prévia em até 5 dias úteis" : "Prévia em 1 dia útil",
  inclui: d.sistema ? INCLUI_SITE_SISTEMA : INCLUI_SITE_APRESENTACAO,
  acao: "comprar",
  demo: d.demo,
  img: d.img,
  alternativa: `template-${d.slug}`,
  disponivel: true,
}));

// ---------- nível 3: estruturados (proposta) ----------

const ESTRUTURADOS: Produto[] = [
  {
    slug: "loja-virtual",
    nome: "Loja virtual",
    nicho: "Quem vende produtos",
    categoria: "estruturado",
    tipo: "loja-virtual",
    resumo: "Catálogo, carrinho, frete e pagamento online no Pix e no cartão, com painel de pedidos e estoque.",
    precoCentavos: 650000,
    prazo: "4 a 8 semanas",
    inclui: ["Pagamento online e cálculo de frete", "Painel de pedidos, estoque e clientes", "Cupons e e-mails automáticos de pedido"],
    acao: "proposta",
    disponivel: false,
  },
  {
    slug: "plataforma-sob-medida",
    nome: "Plataforma sob medida",
    nicho: "Processos próprios",
    categoria: "estruturado",
    tipo: "plataforma",
    resumo: "Área de clientes, assinaturas, painéis administrativos e integrações, desenhados para o seu processo.",
    precoCentavos: 900000,
    prazo: "6 a 12 semanas",
    inclui: ["Área de membros ou clientes com login", "Painéis administrativos e relatórios", "Integrações com os sistemas que você já usa"],
    acao: "proposta",
    disponivel: false,
  },
];

// ---------- assinaturas (Fase 2, em breve) ----------

const ASSINATURAS: Produto[] = [
  ["atendente-ia", "Atendente com IA", "Negócios locais", "Um chat no seu site que responde clientes 24 horas com os dados do seu negócio e entrega o contato pronto.", 7900, ["Treinado com os dados do seu negócio", "Contatos entregues no painel", "Cancelamento quando quiser"]],
  ["orcamento-pix", "Orçamento e Cobrança com Pix", "Autônomos e prestadores", "Orçamento em link, aceite com um clique, cobrança Pix com QR e aviso de vencimento para você.", 3900, ["Orçamento em link com aceite", "Cobrança Pix com QR", "Aviso de resposta e de vencimento"]],
  ["estudio-posts", "Estúdio de Posts com IA", "Quem posta no Instagram", "Calendário do mês com legendas, ideias e hashtags no tom do seu negócio.", 4900, ["Até 4 calendários por mês", "Legendas no seu tom, editáveis", "Ideias por data comemorativa"]],
  ["avalia-aqui", "Avalia Aqui", "Negócios com balcão", "QR no balcão: todo cliente avalia no Google e quem quiser manda um recado só para você.", 2900, ["QR pronto para imprimir", "Painel com as notas", "Aviso de recado na hora"]],
].map(([slug, nome, nicho, resumo, preco, inclui]) => ({
  slug: slug as string,
  nome: nome as string,
  nicho: nicho as string,
  categoria: "assinatura" as const,
  tipo: "assinatura" as const,
  resumo: resumo as string,
  precoCentavos: preco as number,
  prazo: "Ativação no mesmo dia",
  inclui: inclui as string[],
  acao: "assinar" as const,
  disponivel: true,
  pagina: slug === "atendente-ia" ? "/atendente" : slug === "orcamento-pix" ? "/orcamento" : slug === "estudio-posts" ? "/posts" : slug === "avalia-aqui" ? "/avalia" : undefined,
}));

export const PRODUTOS: Produto[] = [
  ...TEMPLATES,
  ...TEMPLATES_PREMIUM,
  ...SITES,
  ...ESTRUTURADOS,
  ...ASSINATURAS,
];

export function produtoPorSlug(slug: string): Produto | undefined {
  return PRODUTOS.find((p) => p.slug === slug);
}

export function formatarPreco(
  p: Pick<Produto, "precoCentavos" | "tipo" | "acao">,
): string {
  const valor = (p.precoCentavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  if (p.tipo === "assinatura") return `${valor}/mês`;
  if (p.acao === "proposta") return `A partir de ${valor}`;
  return valor;
}
