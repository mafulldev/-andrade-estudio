// Estúdio de Posts, plano mensal: limites e regras de edição. Sem imports de
// alias: roda também no autoteste.

import type { Formato, Post } from "./regras";

export type StatusPosts = "teste" | "ativo" | "pausado" | "cancelado";

export const POSTS_POR_CALENDARIO = [8, 12, 16, 20] as const;
export const LIMITES = {
  teste: { calendariosTotal: 1, postsMax: 12 }, // um calendário grátis para provar
  ativo: { calendariosMes: 4, postsMax: 20 }, // por mês do calendário
} as const;

const FORMATOS: Formato[] = ["Feed", "Carrossel", "Reels", "Stories"];

/** Quantos posts este status pode pedir; null quando não pode gerar. */
export function quantidadePermitida(status: StatusPosts, pedida: unknown): number | null {
  const n = Number(pedida);
  if (!(POSTS_POR_CALENDARIO as readonly number[]).includes(n)) return null;
  if (status === "ativo") return n <= LIMITES.ativo.postsMax ? n : null;
  if (status === "teste") return n <= LIMITES.teste.postsMax ? n : null;
  return null;
}

/**
 * Pode gerar mais um calendário? `totalGerados`: todos os da conta;
 * `geradosNoMes`: os já gerados para o mesmo mês de calendário.
 */
export function podeGerar(
  status: StatusPosts,
  totalGerados: number,
  geradosNoMes: number,
): { ok: true } | { ok: false; motivo: string } {
  if (status === "ativo") {
    return geradosNoMes < LIMITES.ativo.calendariosMes
      ? { ok: true }
      : { ok: false, motivo: `Você já gerou ${LIMITES.ativo.calendariosMes} calendários para este mês. Edite um dos salvos ou escolha outro mês.` };
  }
  if (status === "teste") {
    return totalGerados < LIMITES.teste.calendariosTotal
      ? { ok: true }
      : { ok: false, motivo: "O teste grátis já foi usado. Assine o plano mensal para gerar novos calendários." };
  }
  return { ok: false, motivo: "Sua assinatura está pausada. Assine de novo para gerar calendários." };
}

/** Mês no formato aaaa-mm entre o mês atual e os próximos dois. */
export function mesPermitido(m: unknown, agora = new Date()): m is string {
  if (typeof m !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(m)) return false;
  const atual = agora.getFullYear() * 12 + agora.getMonth();
  const [a, mm] = m.split("-").map(Number);
  const pedido = a * 12 + mm - 1;
  return pedido >= atual && pedido <= atual + 2;
}

const t = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\r\n/g, "\n").trim().slice(0, max) : "");

/**
 * Edição de um post pelo dono: mantém data e dia da semana do original e
 * limita cada campo (legenda no limite do Instagram, até 30 hashtags).
 */
export function aplicarEdicao(original: Post & { postado?: boolean }, b: unknown): (Post & { postado: boolean }) | { erro: string } {
  const c = (b ?? {}) as Record<string, unknown>;
  const legenda = t(c.legenda, 2200);
  if (legenda.length < 3) return { erro: "A legenda não pode ficar vazia." };
  const tema = t(c.tema, 120) || original.tema;
  const formato = FORMATOS.includes(c.formato as Formato) ? (c.formato as Formato) : original.formato;
  const hashtags = (Array.isArray(c.hashtags) ? c.hashtags : original.hashtags)
    .map((h) => (typeof h === "string" ? h.trim().replace(/^#*/, "").replace(/[^\p{L}\p{N}_]/gu, "") : ""))
    .filter((h) => h.length >= 2 && h.length <= 40)
    .slice(0, 30)
    .map((h) => `#${h}`);
  return {
    ...original,
    tema,
    formato,
    legenda,
    hashtags: [...new Set(hashtags)],
    chamada: t(c.chamada, 160) || original.chamada,
    ideiaImagem: t(c.ideiaImagem, 300) || original.ideiaImagem,
    postado: c.postado === undefined ? Boolean(original.postado) : c.postado === true,
  };
}
