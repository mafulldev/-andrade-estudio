// PATCH /api/painel/contato { id, status } -> o dono marca um contato.

import { NextResponse, type NextRequest } from "next/server";
import { autenticarDono } from "@/lib/atendente/donoAuth";
import { supabaseAdmin } from "@/lib/supabase";
import { STATUS_CONTATO } from "@/lib/atendente/validar";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(req: NextRequest) {
  const dono = await autenticarDono(req);
  if (!dono.ok) return NextResponse.json({ ok: false, erro: dono.mensagem }, { status: dono.status });
  let c: { id?: unknown; status?: unknown };
  try {
    c = await req.json();
  } catch {
    return NextResponse.json({ ok: false, erro: "Pedido inválido." }, { status: 400 });
  }
  if (typeof c.id !== "string" || !UUID.test(c.id) || !(STATUS_CONTATO as readonly unknown[]).includes(c.status)) {
    return NextResponse.json({ ok: false, erro: "Dados inválidos." }, { status: 400 });
  }
  const sb = supabaseAdmin()!;
  const { data, error } = await sb
    .from("atendente_contatos")
    .update({ status: c.status })
    .eq("id", c.id)
    .in("negocio_id", dono.negocioIds)
    .select("id");
  if (error || !data?.length) return NextResponse.json({ ok: false, erro: "Contato não encontrado." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
