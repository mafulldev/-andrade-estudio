// Autenticação do painel do dono (/painel): o navegador manda o access token
// da sessão (link por e-mail do Supabase Auth); o servidor confere o token,
// exige e-mail confirmado e só libera os negócios cadastrados com esse e-mail.
// Na primeira entrada, grava dono_id (as políticas RLS do dono usam ele).

import type { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export type Dono =
  | { ok: true; userId: string; email: string; negocioIds: string[] }
  | { ok: false; status: number; mensagem: string };

export async function autenticarDono(req: NextRequest): Promise<Dono> {
  const sb = supabaseAdmin();
  if (!sb) return { ok: false, status: 503, mensagem: "Painel indisponível sem configuração." };
  const cab = req.headers.get("authorization") ?? "";
  const token = cab.startsWith("Bearer ") ? cab.slice(7) : null;
  if (!token) return { ok: false, status: 401, mensagem: "Sessão ausente." };
  const { data, error } = await sb.auth.getUser(token);
  const user = data.user;
  if (error || !user?.email || !user.email_confirmed_at) {
    return { ok: false, status: 401, mensagem: "Sessão inválida." };
  }
  const email = user.email.toLowerCase();
  const { data: negocios } = await sb
    .from("atendente_negocios")
    .select("id, dono_id")
    .eq("dono_email", email)
    .neq("status", "cancelado");
  if (!negocios?.length) return { ok: false, status: 403, mensagem: "Nenhum atendente neste e-mail." };
  const semDono = negocios.filter((n) => !n.dono_id).map((n) => n.id);
  if (semDono.length) {
    await sb.from("atendente_negocios").update({ dono_id: user.id }).in("id", semDono).is("dono_id", null);
  }
  const meus = negocios.filter((n) => !n.dono_id || n.dono_id === user.id).map((n) => n.id);
  if (!meus.length) return { ok: false, status: 403, mensagem: "Acesso negado." };
  return { ok: true, userId: user.id, email, negocioIds: meus };
}
