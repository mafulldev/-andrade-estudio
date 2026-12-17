// Avalia Aqui (plano completo): regras de dados. Sem imports de alias:
// roda também no autoteste.

import { linkAvaliacao } from "./link";

export const LIMITE_TESTE = 30; // respostas gravadas no teste grátis
export const JANELA_RESPOSTA_MS = 30 * 60_000; // tempo para completar a resposta

const RESERVADOS = new Set(["admin", "api", "painel", "demo", "teste", "andrade", "avalia", "login", "www"]);

export function slugAvaliaValido(s: unknown): s is string {
  return typeof s === "string" && /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(s) && !s.includes("--") && !RESERVADOS.has(s);
}

/** "Barbearia Risco!" -> "barbearia-risco" */
export function sugerirSlug(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
}

export type PerfilAvalia = { nome: string; slug: string; link_google: string };

export function validarPerfilAvalia(b: unknown): PerfilAvalia | { erro: string } {
  const c = (b ?? {}) as Record<string, unknown>;
  const nome = typeof c.nome === "string" ? c.nome.trim().slice(0, 60) : "";
  const slug = typeof c.slug === "string" ? c.slug.trim().toLowerCase() : "";
  const link = typeof c.link_google === "string" ? linkAvaliacao(c.link_google) : null;
  if (nome.length < 2) return { erro: "Escreva o nome do negócio." };
  if (!slugAvaliaValido(slug)) return { erro: "Endereço da página: de 3 a 40 letras minúsculas, números e hífen." };
  if (!link) return { erro: "Cole o link de avaliação do Google (passo a passo na página)." };
  return { nome, slug, link_google: link };
}

export type Recado = { recado: string; contato: string | null };

export function validarRecado(b: unknown): Recado | { erro: string } {
  const c = (b ?? {}) as Record<string, unknown>;
  const recado = typeof c.recado === "string" ? c.recado.replace(/\s+/g, " ").trim().slice(0, 500) : "";
  const contato = typeof c.contato === "string" ? c.contato.trim().slice(0, 120) : "";
  if (recado.length < 3) return { erro: "Escreva o seu recado." };
  return { recado, contato: contato || null };
}

export function notaValida(n: unknown): n is number {
  return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 5;
}

export type Resumo = { total: number; media: number; google: number; recados: number; porNota: number[] };

export function resumir(respostas: { nota: number; foi_ao_google: boolean; recado: string | null }[]): Resumo {
  const porNota = [0, 0, 0, 0, 0];
  let soma = 0;
  let google = 0;
  let recados = 0;
  for (const r of respostas) {
    porNota[r.nota - 1] += 1;
    soma += r.nota;
    if (r.foi_ao_google) google += 1;
    if (r.recado) recados += 1;
  }
  const total = respostas.length;
  return { total, media: total ? Math.round((soma / total) * 10) / 10 : 0, google, recados, porNota };
}
