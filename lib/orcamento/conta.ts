// Autenticação do profissional no plano completo do Orçamento. O navegador
// manda o access token (link por e-mail do Supabase Auth); o servidor confere,
// exige e-mail confirmado e cria a conta na primeira entrada.

import type { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export type Conta = {
  id: string;
  email: string;
  nome: string | null;
  cidade: string | null;
  chave_pix: string | null;
  whatsapp: string | null;
  status: "teste" | "ativo" | "pausado" | "cancelado";
  assinatura_id: string | null;
};

export type ResultadoConta =
  | { ok: true; conta: Conta }
  | { ok: false; status: number; mensagem: string };

const CAMPOS = "id, email, nome, cidade, chave_pix, whatsapp, status, assinatura_id";

export async function autenticarProfissional(req: NextRequest): Promise<ResultadoConta> {
  const sb = supabaseAdmin();
  if (!sb) return { ok: false, status: 503, mensagem: "Indisponível sem configuração." };
  const cab = req.headers.get("authorization") ?? "";
  const token = cab.startsWith("Bearer ") ? cab.slice(7) : null;
  if (!token) return { ok: false, status: 401, mensagem: "Sessão ausente." };
  const { data, error } = await sb.auth.getUser(token);
  const user = data.user;
  if (error || !user?.email || !user.email_confirmed_at) return { ok: false, status: 401, mensagem: "Sessão inválida." };

  const { data: existente } = await sb.from("orcamento_contas").select(CAMPOS).eq("dono_id", user.id).maybeSingle();
  if (existente) return { ok: true, conta: existente as Conta };
  const { data: nova, error: e2 } = await sb
    .from("orcamento_contas")
    .insert({ dono_id: user.id, email: user.email.toLowerCase() })
    .select(CAMPOS)
    .single();
  if (e2 || !nova) {
    // corrida: duas abas criando ao mesmo tempo
    const { data: outra } = await sb.from("orcamento_contas").select(CAMPOS).eq("dono_id", user.id).maybeSingle();
    if (outra) return { ok: true, conta: outra as Conta };
    return { ok: false, status: 500, mensagem: "Não foi possível criar a conta." };
  }
  return { ok: true, conta: nova as Conta };
}
