// Leitura do orçamento pelo link público (/o/<token>), só no servidor.
// Devolve apenas o que o cliente pode ver: nada de e-mail ou ids do dono.

import { supabaseAdmin } from "@/lib/supabase";
import { tokenValido, diaMais } from "@/lib/orcamento/validar";
import type { Item } from "@/lib/orcamento/calculo";

export type OrcamentoPublico = {
  id: string;
  numero: string;
  cliente_nome: string | null;
  itens: Item[];
  desconto_centavos: number;
  total_centavos: number;
  cobrar_percentual: number;
  condicoes: string | null;
  validade: string;
  status: "enviado" | "aceito" | "recusado" | "pago" | "cancelado";
  aceito_em: string | null;
  criado_em: string;
  vencido: boolean;
  profissional: { nome: string; cidade: string | null; chave_pix: string | null; whatsapp: string | null; email: string; ativo: boolean };
};

export async function buscarOrcamentoPublico(token: string): Promise<OrcamentoPublico | null> {
  if (!tokenValido(token)) return null;
  const sb = supabaseAdmin();
  if (!sb) return null;
  const { data } = await sb
    .from("orcamento_documentos")
    .select(
      "id, numero, cliente_nome, itens, desconto_centavos, total_centavos, cobrar_percentual, condicoes, validade, status, aceito_em, criado_em, orcamento_contas!inner(nome, cidade, chave_pix, whatsapp, email, status)",
    )
    .eq("token", token)
    .maybeSingle();
  if (!data) return null;
  const c = (data as unknown as { orcamento_contas: { nome: string | null; cidade: string | null; chave_pix: string | null; whatsapp: string | null; email: string; status: string } }).orcamento_contas;
  const { orcamento_contas: _ignora, ...doc } = data as Record<string, unknown>;
  void _ignora;
  return {
    ...(doc as Omit<OrcamentoPublico, "vencido" | "profissional">),
    vencido: (doc.status as string) === "enviado" && (doc.validade as string) < diaMais(0),
    profissional: {
      nome: c.nome || "Profissional",
      cidade: c.cidade,
      chave_pix: c.chave_pix,
      whatsapp: c.whatsapp,
      email: c.email,
      ativo: c.status !== "cancelado",
    },
  };
}
