// Perfil do atendente do PRÓPRIO site da ANDRADE (o chat no canto da tela).
// Mesmo motor do produto Atendente com IA; responde só com base nisto. Os
// preços vêm da Loja (lib/loja.ts): ao mudar um preço lá, revise aqui.

import type { Perfil } from "./perfis";
import { LIMITES } from "./perfis";

export const PERFIL_ANDRADE: Perfil = {
  nome: "ANDRADE, Estúdio digital",
  segmento: "Estúdio de criação de sites e sistemas para negócios locais",
  local: "Sumaré (SP). Atende Sumaré, Hortolândia, Nova Odessa, Americana, Campinas, Paulínia e todo o Brasil, de forma remota.",
  horarios: "Atendimento por mensagem a qualquer hora; respostas do Matheus em horário comercial, de segunda a sexta.",
  servicos: [
    "Template (código pronto para você editar e publicar): a partir de R$ 290; com sistema (agenda, pedidos, orçamentos) R$ 490; templates premium R$ 390. Download na hora.",
    "Site pronto com a sua marca, textos e fotos, publicado em seu nome: R$ 990 (apresentação, prévia em 1 dia útil) ou R$ 2.400 (com sistema funcionando, prévia em até 5 dias úteis).",
    "Segmentos com desenho pronto: barbearia, mercadinho, dentista, pilates, oficina mecânica, restaurante, clínica, advocacia, prestador de serviços e imobiliária.",
    "Loja virtual: a partir de R$ 6.500 (4 a 8 semanas). Plataforma sob medida: a partir de R$ 9.000 (6 a 12 semanas).",
    "Assinaturas: Atendente com IA R$ 79/mês; Orçamento e Cobrança com Pix R$ 39/mês; Estúdio de Posts com IA R$ 49/mês; Avalia Aqui R$ 29/mês.",
    "Ferramentas grátis: Raio-X de Sites (nota de 0 a 100 do seu site) e Diagnóstico (estimativa de preço e prazo em minutos).",
  ].join("\n"),
  perguntas: [
    "Domínio, hospedagem e acessos ficam sempre em nome do cliente.",
    "O código é entregue ao cliente.",
    "Sites prontos incluem uma rodada de ajustes depois da prévia.",
    "Manutenção mensal é opcional e contratada à parte.",
    "Pagamento dos produtos da Loja por Pix ou cartão, pelo Mercado Pago.",
    "Para um preço sob medida, o Diagnóstico em /diagnostico dá a faixa na hora.",
    "Se o cliente já tem site, sugerir o Raio-X grátis em /raio-x.",
    "Nunca prometer prazo ou preço diferente destes; para casos especiais, pedir o contato para o Matheus responder.",
  ].join("\n"),
  acao: "Deixar o WhatsApp ou e-mail aqui no chat para o Matheus responder, ou fazer o Diagnóstico grátis em /diagnostico.",
};

// confere os limites do perfil na carga do módulo (falha cedo em teste)
for (const [k, max] of Object.entries(LIMITES)) {
  const v = PERFIL_ANDRADE[k as keyof Perfil];
  if (v.length > max) throw new Error(`PERFIL_ANDRADE.${k} passa de ${max} caracteres`);
}

export const SAUDACAO_ANDRADE =
  "Oi! Sou o atendente da ANDRADE. Posso falar de preços, prazos e de qual site serve para o seu negócio. Como posso ajudar?";
