// PUT /api/painel/perfil { negocio_id, perfil } -> o dono atualiza o que o
// atendente sabe (preços, horários, regras). Vale na próxima mensagem.

import { NextResponse, type NextRequest } from "next/server";
import { autenticarDono } from "@/lib/atendente/donoAuth";
import { supabaseAdmin } from "@/lib/supabase";
import { validarPerfil } from "@/lib/atendente/perfis";

export async function PUT(req: NextRequest) {
  const dono = await autenticarDono(req);
  if (!dono.ok) return NextResponse.json({ ok: false, erro: dono.mensagem }, { status: dono.status });
  let c: { negocio_id?: unknown; perfil?: unknown };
  try {
    c = await req.json();
  } catch {
    return NextResponse.json({ ok: false, erro: "Pedido inválido." }, { status: 400 });
  }
  if (typeof c.negocio_id !== "string" || !dono.negocioIds.includes(c.negocio_id)) {
    return NextResponse.json({ ok: false, erro: "Negócio inválido." }, { status: 403 });
  }
  const perfil = validarPerfil(c.perfil);
  if (!perfil) return NextResponse.json({ ok: false, erro: "Preencha pelo menos nome e serviços." }, { status: 400 });
  const { nome, ...resto } = perfil;
  const sb = supabaseAdmin()!;
  const { error } = await sb.from("atendente_negocios").update({ nome, perfil: resto }).eq("id", c.negocio_id);
  if (error) return NextResponse.json({ ok: false, erro: "Falha ao salvar." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
