// POST /api/orcamento/entrar { email } -> envia o link de entrada do painel
// de orçamentos (cria a conta no primeiro acesso). Resposta sempre igual.
// Limites: 3 pedidos por IP a cada 10 min e 3 por e-mail por hora.

import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { checarLimite } from "@/lib/ratelimit";
import { emailValido } from "@/lib/atendente/validar";

const RESPOSTA = { ok: true, mensagem: "Enviamos um link de entrada para o seu e-mail. Ele vale por alguns minutos." };

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!checarLimite(`orc-entrar:${ip}`, 3, 600_000)) {
    return NextResponse.json({ ok: false, erro: "Muitos pedidos. Tente em alguns minutos." }, { status: 429 });
  }
  let email = "";
  try {
    const c = (await req.json()) as { email?: unknown };
    email = typeof c.email === "string" ? c.email.trim().toLowerCase() : "";
  } catch {
    return NextResponse.json({ ok: false, erro: "Pedido inválido." }, { status: 400 });
  }
  if (!emailValido(email)) return NextResponse.json({ ok: false, erro: "E-mail inválido." }, { status: 400 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return NextResponse.json({ ok: false, erro: "Painel indisponível no momento." }, { status: 503 });
  if (!checarLimite(`orc-entrar-email:${email}`, 3, 3_600_000)) return NextResponse.json(RESPOSTA);

  const publico = createClient(url, anon, { auth: { persistSession: false, flowType: "implicit" } });
  const { error } = await publico.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, emailRedirectTo: `${new URL(req.url).origin}/orcamento/painel` },
  });
  if (error) console.log("[orcamento] link não enviado:", error.message);
  return NextResponse.json(RESPOSTA);
}
