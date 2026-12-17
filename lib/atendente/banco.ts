// Atendente: acesso às tabelas (migração 0002_atendente.sql). Só no servidor,
// pela service role. Sem as envs do Supabase, tudo retorna null/false e o
// atendente de um negócio real simplesmente não é encontrado.

import { supabaseAdmin } from "@/lib/supabase";
import { validarPerfil, type Perfil } from "./perfis";
import type { Contato, Mensagem } from "./ia";

export type NegocioAtivo = {
  id: string;
  slug: string;
  nome: string;
  perfil: Perfil;
  limiteIaMes: number;
  dominios: string[];
};

export async function buscarNegocio(slug: string): Promise<NegocioAtivo | null> {
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return null;
  const sb = supabaseAdmin();
  if (!sb) return null;
  const { data, error } = await sb
    .from("atendente_negocios")
    .select("id, slug, nome, perfil, limite_ia_mes, dominios, status")
    .eq("slug", slug)
    .in("status", ["teste", "ativo"])
    .maybeSingle();
  if (error) {
    console.log("[atendente] negócio não lido:", error.message);
    return null;
  }
  if (!data) return null;
  const perfil = validarPerfil({ nome: data.nome, ...(data.perfil as object) });
  if (!perfil) return null;
  return {
    id: data.id,
    slug: data.slug,
    nome: data.nome,
    perfil,
    limiteIaMes: data.limite_ia_mes,
    dominios: data.dominios ?? [],
  };
}

/** Quantas respostas com IA o negócio já usou neste mês. */
export async function usoIaDoMes(negocioId: string): Promise<number> {
  const sb = supabaseAdmin();
  if (!sb) return 0;
  const mes = new Date().toISOString().slice(0, 7) + "-01";
  const { data } = await sb
    .from("atendente_uso")
    .select("mensagens_ia")
    .eq("negocio_id", negocioId)
    .eq("mes", mes)
    .maybeSingle();
  return data?.mensagens_ia ?? 0;
}

export async function registrarUso(
  negocioId: string,
  ia: boolean,
  entrada = 0,
  saida = 0,
): Promise<void> {
  const sb = supabaseAdmin();
  if (!sb) return;
  const { error } = await sb.rpc("atendente_registrar_uso", {
    p_negocio: negocioId,
    p_ia: ia,
    p_entrada: entrada,
    p_saida: saida,
  });
  if (error) console.log("[atendente] uso não gravado:", error.message);
}

export async function salvarContato(
  negocioId: string,
  c: Contato,
  conversa: Mensagem[],
): Promise<boolean> {
  const sb = supabaseAdmin();
  if (!sb) return false;
  const contato = c.contato.trim().slice(0, 120);
  const { error } = await sb.from("atendente_contatos").insert({
    negocio_id: negocioId,
    nome: c.nome.trim().slice(0, 80) || null,
    contato,
    contato_tipo: contato.includes("@") ? "email" : "whatsapp",
    interesse: c.interesse.trim().slice(0, 300) || null,
    conversa: conversa.slice(-12),
  });
  if (error) {
    console.log("[atendente] contato não gravado:", error.message);
    return false;
  }
  return true;
}

/** Origem permitida: sem domínios cadastrados, aceita qualquer uma (fase de teste). */
export function origemPermitida(origem: string | null, dominios: string[]): boolean {
  if (!dominios.length) return true;
  if (!origem) return false;
  try {
    const host = new URL(origem).hostname.replace(/^www\./, "");
    return dominios.some((d) => host === d.replace(/^www\./, "") || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}
