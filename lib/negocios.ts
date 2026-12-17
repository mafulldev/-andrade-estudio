// Fonte única da área "Negócios locais" (/negocios-locais): sites completos
// para pequenos negócios, cada um com o lado do cliente e o lado do dono.
// Cada demo vive em /trabalhos/<slug>/ (HTML estático, fora do CSP do app).
// Honestidade: negócios fictícios, dados fictícios, rotulados como demo.
// O selftest (E9b) confere que todo slug, página extra e imagem existe.

export type PaginaExtra = { arquivo: string; rotulo: string };

export type Negocio = {
  slug: string;
  nome: string;
  nicho: string;
  desc: string;
  funciona: string;
  img: string;
  extras: PaginaExtra[];
};

export const NEGOCIOS: Negocio[] = [
  {
    slug: "risco-barbearia",
    nome: "RISCO",
    nicho: "Barbearia",
    desc: "Agendamento em cinco passos: serviço, barbeiro, horário, dados e confirmação. O barbeiro vê a agenda do dia no painel.",
    funciona: "Agendamento · painel do barbeiro",
    img: "/trabalhos/risco-barbearia/img/hero-sm.webp",
    extras: [{ arquivo: "painel.html", rotulo: "Painel do barbeiro" }],
  },
  {
    slug: "esquina-mercadinho",
    nome: "ESQUINA",
    nicho: "Mercadinho de bairro",
    desc: "Catálogo com sacola e pedido que sai pronto para o WhatsApp da loja. Cada pedido cai no painel com status de separação.",
    funciona: "Catálogo e sacola · painel de pedidos",
    img: "/trabalhos/esquina-mercadinho/img/hortifruti-sm.webp",
    extras: [{ arquivo: "pedidos.html", rotulo: "Painel de pedidos" }],
  },
  {
    slug: "alva-odontologia",
    nome: "ALVA",
    nicho: "Odontologia",
    desc: "Agendamento de consulta com ficha pré-consulta. A recepção recebe a ficha preenchida antes de o paciente chegar.",
    funciona: "Agendamento com ficha · painel da recepção",
    img: "/trabalhos/alva-odontologia/img/cadeira-sm.webp",
    extras: [{ arquivo: "recepcao.html", rotulo: "Painel da recepção" }],
  },
  {
    slug: "nucleo-pilates",
    nome: "NÚCLEO",
    nicho: "Pilates",
    desc: "Calculadora de planos, aula experimental e grade de horários ao vivo. O aluno acompanha as aulas na própria área.",
    funciona: "Planos e aula experimental · área do aluno",
    img: "/trabalhos/nucleo-pilates/img/hero-sm.webp",
    extras: [{ arquivo: "aluno.html", rotulo: "Área do aluno" }],
  },
  {
    slug: "biela-oficina",
    nome: "BIELA",
    nicho: "Oficina mecânica",
    desc: "Orçamento guiado com foto do problema e acompanhamento do serviço etapa por etapa, como um rastreio de entrega.",
    funciona: "Orçamento com foto · acompanhamento · painel",
    img: "/trabalhos/biela-oficina/img/hero-sm.webp",
    extras: [
      { arquivo: "acompanhar.html", rotulo: "Acompanhar serviço" },
      { arquivo: "painel.html", rotulo: "Painel da oficina" },
    ],
  },
];
