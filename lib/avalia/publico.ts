// Leitura da página pública do negócio (/a/<slug>), só no servidor.

import { supabaseAdmin } from "@/lib/supabase";
import { LIMITE_TESTE, slugAvaliaValido } from "./validar";

export type NegocioAvalia = {
  id: string;
  nome: string;
  link_google: string;
  email: string;
  /** grava nota e recado (plano ativo, ou teste dentro do limite) */
  gravaRespostas: boolean;
};

export async function buscarNegocioAvalia(slug: string): Promise<NegocioAvalia | null> {
  if (!slugAvaliaValido(slug)) return null;
  const sb = supabaseAdmin();
  if (!sb) return null;
  const { data } = await sb
    .from("avalia_contas")
    .select("id, nome, link_google, email, status")
    .eq("slug", slug)
    .maybeSingle();
  if (!data?.nome || !data.link_google || data.status === "cancelado") return null;
  let grava = data.status === "ativo";
  if (data.status === "teste") {
    const { count } = await sb.from("avalia_respostas").select("id", { count: "exact", head: true }).eq("conta_id", data.id);
    grava = (count ?? 0) < LIMITE_TESTE;
  }
  // Pausado: a plaquinha continua levando ao Google, só não grava nada.
  return { id: data.id, nome: data.nome, link_google: data.link_google, email: data.email, gravaRespostas: grava };
}
