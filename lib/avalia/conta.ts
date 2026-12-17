// Autenticação do dono no Avalia Aqui (mesmo padrão do Orçamento): token do
// link por e-mail, e-mail confirmado e conta criada na primeira entrada.

import type { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export type ContaAvalia = {
  id: string;
  email: string;
  nome: string | null;
  slug: string | null;
  link_google: string | null;
  status: "teste" | "ativo" | "pausado" | "cancelado";
  assinatura_id: string | null;
};

export type ResultadoContaAvalia = { ok: true; conta: ContaAvalia } | { ok: false; status: number; mensagem: string };

const CAMPOS = "id, email, nome, slug, link_google, status, assinatura_id";

export async function autenticarDonoAvalia(req: NextRequest): Promise<ResultadoContaAvalia> {
  const sb = supabaseAdmin();
  if (!sb) return { ok: false, status: 503, mensagem: "Indisponível sem configuração." };
  const cab = req.headers.get("authorization") ?? "";
  const token = cab.startsWith("Bearer ") ? cab.slice(7) : null;
  if (!token) return { ok: false, status: 401, mensagem: "Sessão ausente." };
  const { data, error } = await sb.auth.getUser(token);
  const user = data.user;
  if (error || !user?.email || !user.email_confirmed_at) return { ok: false, status: 401, mensagem: "Sessão inválida." };

  const { data: existente } = await sb.from("avalia_contas").select(CAMPOS).eq("dono_id", user.id).maybeSingle();
  if (existente) return { ok: true, conta: existente as ContaAvalia };
  const { data: nova, error: e2 } = await sb
    .from("avalia_contas")
    .insert({ dono_id: user.id, email: user.email.toLowerCase() })
    .select(CAMPOS)
    .single();
  if (e2 || !nova) {
    const { data: outra } = await sb.from("avalia_contas").select(CAMPOS).eq("dono_id", user.id).maybeSingle();
    if (outra) return { ok: true, conta: outra as ContaAvalia };
    return { ok: false, status: 500, mensagem: "Não foi possível criar a conta." };
  }
  return { ok: true, conta: nova as ContaAvalia };
}
