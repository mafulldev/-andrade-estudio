// Atendente com IA: o "perfil" é tudo o que o atendente sabe de um negócio.
// O dono preenche; o atendente responde SÓ com base nele. Os 5 perfis de
// demonstração usam os negócios fictícios do portfólio (dados fictícios).

export type Perfil = {
  nome: string;
  segmento: string;
  local: string;
  horarios: string;
  servicos: string;
  perguntas: string;
  acao: string;
};

export type PerfilDemo = Perfil & { slug: string; saudacao: string };

export const LIMITES = {
  nome: 60,
  segmento: 60,
  local: 120,
  horarios: 300,
  servicos: 1500,
  perguntas: 1500,
  acao: 200,
} as const;

export const PERFIS_DEMO: PerfilDemo[] = [
  {
    slug: "risco-barbearia",
    nome: "RISCO Barbearia",
    segmento: "Barbearia",
    local: "Rua das Palmeiras, Centro, Sumaré (SP)",
    horarios: "Terça a sexta, 9h às 20h. Sábado, 8h às 18h. Fechado domingo e segunda.",
    servicos:
      "Corte masculino: R$ 45 (40 min)\nBarba com toalha quente: R$ 35 (30 min)\nCorte e barba: R$ 70 (1 h)\nPezinho: R$ 15\nSobrancelha na navalha: R$ 15",
    perguntas:
      "Aceita Pix, débito e crédito.\nAtendimento com hora marcada; encaixe só se houver horário livre.\nTrês barbeiros: Davi, Léo e Rafa.\nAtrasos acima de 15 minutos perdem o horário.",
    acao: "Agendar pelo site, na página de agendamento, em menos de um minuto.",
    saudacao: "Oi! Sou o atendente da RISCO. Quer saber preços, horários ou marcar um corte?",
  },
  {
    slug: "esquina-mercadinho",
    nome: "Mercadinho Esquina",
    segmento: "Mercadinho de bairro",
    local: "Rua das Mangueiras, Jardim Nova Veneza, Sumaré (SP)",
    horarios: "Segunda a sábado, 7h às 21h. Domingo, 7h às 13h.",
    servicos:
      "Hortifrúti, padaria, frios, bebidas e mercearia.\nEntrega no bairro para pedidos acima de R$ 120: grátis. Abaixo disso, taxa de R$ 8.\nEntrega em até 1 hora no horário de funcionamento.",
    perguntas:
      "Pedido pelo catálogo do site, que envia a lista pronta para o WhatsApp da loja.\nAceita Pix, cartão e dinheiro na entrega.\nPão francês sai quentinho às 7h e às 17h.",
    acao: "Montar a sacola no catálogo do site e enviar o pedido.",
    saudacao: "Olá! Aqui é o atendente do Mercadinho Esquina. Posso ajudar com entrega, horários ou produtos?",
  },
  {
    slug: "alva-odontologia",
    nome: "ALVA Odontologia",
    segmento: "Clínica odontológica",
    local: "Rua dos Ipês Brancos, Centro, Sumaré (SP)",
    horarios: "Segunda a sexta, 8h às 19h. Sábado, 8h às 12h.",
    servicos:
      "Avaliação: R$ 180, abatida do tratamento se fechar no mesmo mês.\nLimpeza, clareamento, restaurações, implantes e alinhadores.\nValores de tratamento só após a avaliação.",
    perguntas:
      "Atende particular; emite recibo para reembolso do convênio.\nA ficha pré-consulta é preenchida pelo site antes da consulta.\nUrgência com dor: encaixe no mesmo dia, se houver horário.",
    acao: "Agendar a avaliação pelo site e preencher a ficha pré-consulta.",
    saudacao: "Olá! Sou o atendente da ALVA. Posso explicar a avaliação, os tratamentos ou os horários.",
  },
  {
    slug: "nucleo-pilates",
    nome: "NÚCLEO Pilates",
    segmento: "Estúdio de pilates",
    local: "Rua das Paineiras, Jardim Bela Vista, Sumaré (SP)",
    horarios: "Segunda a sexta, 6h às 21h. Sábado, 8h às 12h.",
    servicos:
      "Aula experimental: R$ 50.\nPlano 2x por semana: R$ 405 por mês.\nPlano 3x por semana: R$ 540 por mês.\nPlano trimestral 2x por semana: R$ 1.215 (3 meses).\nTurmas de no máximo 3 alunos.",
    perguntas:
      "Não precisa ter experiência.\nReposição de aula com aviso de 12 horas.\nTem aparelhos: reformer, cadillac e chair.",
    acao: "Marcar a aula experimental pelo site.",
    saudacao: "Oi! Sou o atendente do NÚCLEO. Quer conhecer os planos ou marcar uma aula experimental?",
  },
  {
    slug: "biela-oficina",
    nome: "BIELA Oficina",
    segmento: "Oficina mecânica",
    local: "Rua dos Torneiros, Distrito Industrial, Sumaré (SP)",
    horarios: "Segunda a sexta, 8h às 18h. Sábado, 8h às 12h.",
    servicos:
      "Diagnóstico eletrônico: R$ 120, abatido se fizer o serviço.\nTroca de óleo com filtro: a partir de R$ 270, conforme o carro.\nFreios, suspensão, embreagem, injeção e ar-condicionado.",
    perguntas:
      "Orçamento pelo site, com foto do problema.\nO cliente acompanha o serviço etapa por etapa pelo site.\nGarantia de 90 dias nas peças e no serviço.",
    acao: "Pedir o orçamento pelo site, enviando uma foto do problema.",
    saudacao: "Olá! Aqui é o atendente da BIELA. Me conte o que o carro está fazendo, ou pergunte sobre preços e horários.",
  },
];

/** Limpa e corta um perfil vindo do navegador. Retorna null se faltar o essencial. */
export function validarPerfil(bruto: unknown): Perfil | null {
  if (!bruto || typeof bruto !== "object") return null;
  const o = bruto as Record<string, unknown>;
  const p = {} as Perfil;
  for (const k of Object.keys(LIMITES) as (keyof Perfil)[]) {
    const v = typeof o[k] === "string" ? (o[k] as string) : "";
    p[k] = v.replace(/\r/g, "").trim().slice(0, LIMITES[k]);
  }
  if (p.nome.length < 2 || p.servicos.length < 5) return null;
  return p;
}

export function perfilParaTexto(p: Perfil): string {
  const linha = (rotulo: string, v: string) => (v ? `${rotulo}:\n${v}\n` : "");
  return [
    linha("Nome do negócio", p.nome),
    linha("Segmento", p.segmento),
    linha("Endereço", p.local),
    linha("Horários", p.horarios),
    linha("Serviços, produtos e preços", p.servicos),
    linha("Perguntas frequentes e regras", p.perguntas),
    linha("Próximo passo que o cliente deve dar", p.acao),
  ].join("\n");
}
