// PATCH /api/avalia/respostas { id, lido } -> o dono marca um recado como lido.

import { NextResponse, type NextRequest } from "next/server";
import { autenticarDonoAvalia } from "@/lib/avalia/conta";
import { supabaseAdmin } from "@/lib/supabase";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(req: NextRequest) {
  const r = await autenticarDonoAvalia(req);
  if (!r.ok) return NextResponse.json({ ok: false, erro: r.mensagem }, { status: r.status });
  let c: { id?: unknown; lido?: unknown };
  try {
    c = await req.json();
  } catch {
    return NextResponse.json({ ok: false, erro: "Pedido inválido." }, { status: 400 });
  }
  if (typeof c.id !== "string" || !UUID.test(c.id) || typeof c.lido !== "boolean") {
    return NextResponse.json({ ok: false, erro: "Dados inválidos." }, { status: 400 });
  }
  const { data } = await supabaseAdmin()!
    .from("avalia_respostas")
    .update({ lido: c.lido })
    .eq("id", c.id)
    .eq("conta_id", r.conta.id)
    .select("id");
  if (!data?.length) return NextResponse.json({ ok: false, erro: "Recado não encontrado." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
