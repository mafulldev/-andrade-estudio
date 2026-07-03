// Fonte única da galeria de conceitos: consumida pela galeria (/conceitos),
// pelas páginas de estudo (/conceitos/[slug]) e pelo selftest (E9).
// "sistema" = demonstração FUNCIONAL (roda no navegador, dados fictícios);
// "site" = estudo de interface/motion. Cada demo vive em /trabalhos/<slug>/.
// Honestidade: rotulados como demo/conceito, nunca como cliente real.

export type Conceito = {
  slug: string;
  nome: string;
  nicho: string;
  desc: string;
  stack: string;
  img: string;
  tipo: "site" | "sistema";
};

export const CONCEITOS: Conceito[] = [
  {
    slug: "iris-atendimento",
    nome: "ÍRIS",
    nicho: "Atendimento e suporte",
    desc: "Central de tickets com triagem automática: intenção, confiança e resposta sugerida. Modo de IA real opcional, rodando no seu navegador.",
    stack: "JS puro · BM25 · IA opcional no navegador",
    img: "/trabalhos/iris-atendimento/thumb.svg",
    tipo: "sistema",
  },
  {
    slug: "cobre-cobrancas",
    nome: "COBRE",
    nicho: "Fintech e cobranças",
    desc: "Cobranças com PIX copia-e-cola, boleto com linha digitável e régua de recuperação D-3 a D+7. Baixa mostra o valor líquido.",
    stack: "JS puro · gráficos SVG · dados no navegador",
    img: "/trabalhos/cobre-cobrancas/thumb.svg",
    tipo: "sistema",
  },
  {
    slug: "cume-cursos",
    nome: "CUME",
    nicho: "Cursos e educação",
    desc: "Área de membros com progresso por aula, liberação por drip, quiz de conclusão e certificado. Painel do produtor vê alunos em risco.",
    stack: "JS puro · gráficos SVG · dados no navegador",
    img: "/trabalhos/cume-cursos/thumb.svg",
    tipo: "sistema",
  },
  {
    slug: "farol-logistica",
    nome: "FAROL",
    nicho: "Logística e entregas",
    desc: "Rastreamento last-mile: rota no mapa, prova de entrega, regra das 3 tentativas e acerto do motorista por km rodado.",
    stack: "JS puro · mapa e gráficos SVG · dados no navegador",
    img: "/trabalhos/farol-logistica/thumb.svg",
    tipo: "sistema",
  },
  {
    slug: "chave-os",
    nome: "CHAVE",
    nicho: "Ordens de serviço",
    desc: "Field service com checklist que trava a conclusão, assinatura do cliente no canvas, peças e mão de obra, e garantia de 90 dias.",
    stack: "JS puro · canvas e SVG · dados no navegador",
    img: "/trabalhos/chave-os/thumb.svg",
    tipo: "sistema",
  },
  {
    slug: "marco-imob",
    nome: "MARCO",
    nicho: "Gestão imobiliária",
    desc: "Espelho de vendas com unidades coloridas por status, reserva que expira em contagem regressiva, proposta e VGV em tempo real.",
    stack: "JS puro · grid e SVG · dados no navegador",
    img: "/trabalhos/marco-imob/thumb.svg",
    tipo: "sistema",
  },
  {
    slug: "vetor-analytics",
    nome: "VETOR",
    nicho: "SaaS e assinaturas",
    desc: "Analytics de receita recorrente: MRR em cascata, cohort de retenção e inadimplência recuperável com régua de cobrança.",
    stack: "JS puro · gráficos SVG · dados no navegador",
    img: "/trabalhos/vetor-analytics/thumb.svg",
    tipo: "sistema",
  },
  {
    slug: "lastro-estoque",
    nome: "LASTRO",
    nicho: "Gestão de estoque",
    desc: "Estoque com curva ABC, ponto de pedido calculado e lista de compra sugerida. Movimentações recalculam o custo médio.",
    stack: "JS puro · gráficos SVG · dados no navegador",
    img: "/trabalhos/lastro-estoque/thumb.svg",
    tipo: "sistema",
  },
  {
    slug: "mare-commerce",
    nome: "MARÉ",
    nicho: "E-commerce",
    desc: "Admin de pedidos com PIX expirando ao vivo, fila de expedição e rastreio dos Correios, em split-pane de operação.",
    stack: "JS puro · gráficos SVG · dados no navegador",
    img: "/trabalhos/mare-commerce/thumb.svg",
    tipo: "sistema",
  },
  {
    slug: "tracao-crm",
    nome: "TRAÇÃO",
    nicho: "Vendas e CRM",
    desc: "Pipeline kanban arrastável com cards esquecidos, motivo de perda obrigatório e funil por etapa. WhatsApp no card.",
    stack: "JS puro · gráficos SVG · dados no navegador",
    img: "/trabalhos/tracao-crm/thumb.svg",
    tipo: "sistema",
  },
  {
    slug: "amparo-clinica",
    nome: "AMPARO",
    nicho: "Saúde",
    desc: "Agenda de clínica colorida por status, régua de confirmação por WhatsApp e retorno em 30 dias. Convênio e particular.",
    stack: "JS puro · gráficos SVG · dados no navegador",
    img: "/trabalhos/amparo-clinica/thumb.svg",
    tipo: "sistema",
  },
  {
    slug: "rivage",
    nome: "Rivage",
    nicho: "Imobiliária de luxo",
    desc: "Coleção privada de residências de luxo. Hero em WebGL, galeria cinematográfica, bilíngue e captura de leads.",
    stack: "React · Vite · WebGL · GSAP",
    img: "/trabalhos/rivage/properties/casa-pelican-1-768.avif",
    tipo: "site",
  },
  {
    slug: "meridiano",
    nome: "Meridiano",
    nicho: "Expedições",
    desc: "Casa de expedições a paisagens extremas. Visual 100% vetorial em CSS e SVG, narrativa guiada por scroll.",
    stack: "HTML · CSS · SVG · GSAP",
    img: "/fotos/coda-horizonte.avif",
    tipo: "site",
  },
  {
    slug: "the-silent-vault",
    nome: "The Silent Vault",
    nicho: "Private banking",
    desc: "Private banking e inteligência de capital. Sobriedade editorial e tipografia de precisão.",
    stack: "HTML · GSAP",
    img: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=70",
    tipo: "site",
  },
  {
    slug: "the-longevity-sanctuary",
    nome: "The Longevity Sanctuary",
    nicho: "Longevidade",
    desc: "Resort de longevidade e biohacking. Jornada longa, imersiva, com chamadas de conversão.",
    stack: "HTML · GSAP",
    img: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=70",
    tipo: "site",
  },
  {
    slug: "the-invisible-engine",
    nome: "The Invisible Engine",
    nicho: "IA e infraestrutura",
    desc: "Infraestrutura de IA e data center. Fundo gerado em tempo real com canvas.",
    stack: "HTML · Canvas · GSAP",
    img: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=70",
    tipo: "site",
  },
  {
    slug: "precision-smile-atelier",
    nome: "Precision Smile Atelier",
    nicho: "Odontologia premium",
    desc: "Odontologia premium e implantes. Comparador antes e depois interativo.",
    stack: "HTML · GSAP",
    img: "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=800&q=70",
    tipo: "site",
  },
];
