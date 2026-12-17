// POST /api/painel/entrar { email } -> envia o link de entrada do painel,
// SÓ se houver um atendente cadastrado nesse e-mail. A resposta é sempre a
// mesma (não revela quem é assinante). Limite: 3 pedidos por IP a cada 10 min.

import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { checarLimite } from "@/lib/ratelimit";
import { supabaseAdmin } from "@/lib/supabase";
import { emailValido } from "@/lib/atendente/validar";

const RESPOSTA = {
  ok: true,
  mensagem: "Se este e-mail tiver um atendente, o link de entrada chega em instantes.",
};

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!checarLimite(`painel-entrar:${ip}`, 3, 600_000)) {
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

  const sb = supabaseAdmin();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!sb || !url || !anon) {
    return NextResponse.json({ ok: false, erro: "Painel indisponível no momento." }, { status: 503 });
  }
  if (!checarLimite(`painel-entrar-email:${email}`, 3, 3_600_000)) return NextResponse.json(RESPOSTA);

  const { data } = await sb
    .from("atendente_negocios")
    .select("id")
    .eq("dono_email", email)
    .neq("status", "cancelado")
    .limit(1);
  if (data?.length) {
    // Cliente público (anon), igual ao do navegador: o link volta com a
    // sessão no endereço (fluxo implícito) e o /painel a lê.
    const publico = createClient(url, anon, { auth: { persistSession: false, flowType: "implicit" } });
    const { error } = await publico.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true, emailRedirectTo: `${new URL(req.url).origin}/painel` },
    });
    if (error) console.log("[painel] link não enviado:", error.message);
  }
  return NextResponse.json(RESPOSTA);
}
