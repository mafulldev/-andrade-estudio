// Página pública do negócio, sem login:
// POST  /api/avalia/responder { slug, nota }                -> grava a nota, devolve id
// PATCH /api/avalia/responder { slug, id, google: true }     -> marca que foi ao Google
// PATCH /api/avalia/responder { slug, id, recado, contato? } -> recado privado ao dono
// O convite para o Google é o mesmo para qualquer nota (regra do Google).
// A resposta só pode ser completada até 30 min depois da nota.

import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { checarLimite } from "@/lib/ratelimit";
import { buscarNegocioAvalia } from "@/lib/avalia/publico";
import { JANELA_RESPOSTA_MS, notaValida, validarRecado } from "@/lib/avalia/validar";
import { enviarRecadoAvalia } from "@/lib/emails";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const erro = (m: string, status = 400) => NextResponse.json({ ok: false, erro: m }, { status });
const ipDe = (req: NextRequest) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";

async function ler(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    return (await req.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const ip = ipDe(req);
  if (!checarLimite(`av-nota:${ip}`, 5, 3_600_000)) return erro("Recebemos sua avaliação. Obrigado!", 429);
  const c = await ler(req);
  if (!c || typeof c.slug !== "string" || !notaValida(c.nota)) return erro("Pedido inválido.");
  const n = await buscarNegocioAvalia(c.slug);
  if (!n) return erro("Negócio não encontrado.", 404);
  if (!n.gravaRespostas) return NextResponse.json({ ok: true, id: null });
  const { data } = await supabaseAdmin()!.from("avalia_respostas").insert({ conta_id: n.id, nota: c.nota }).select("id").single();
  return NextResponse.json({ ok: true, id: data?.id ?? null });
}

export async function PATCH(req: NextRequest) {
  const ip = ipDe(req);
  if (!checarLimite(`av-acao:${ip}`, 10, 3_600_000)) return erro("Muitas tentativas. Tente mais tarde.", 429);
  const c = await ler(req);
  if (!c || typeof c.slug !== "string" || typeof c.id !== "string" || !UUID.test(c.id)) return erro("Pedido inválido.");
  const n = await buscarNegocioAvalia(c.slug);
  if (!n) return erro("Negócio não encontrado.", 404);
  const sb = supabaseAdmin()!;
  const limite = new Date(Date.now() - JANELA_RESPOSTA_MS).toISOString();

  if (c.google === true) {
    await sb.from("avalia_respostas").update({ foi_ao_google: true }).eq("id", c.id).eq("conta_id", n.id).gte("criado_em", limite);
    return NextResponse.json({ ok: true });
  }

  const r = validarRecado(c);
  if ("erro" in r) return erro(r.erro);
  const { data } = await sb
    .from("avalia_respostas")
    .update({ recado: r.recado, contato: r.contato, avisado_em: new Date().toISOString() })
    .eq("id", c.id)
    .eq("conta_id", n.id)
    .is("recado", null)
    .gte("criado_em", limite)
    .select("nota")
    .single();
  if (!data) return erro("Não foi possível enviar o recado. Recarregue a página e tente de novo.", 409);
  const base = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
  void enviarRecadoAvalia({ para: n.email, negocio: n.nome, nota: data.nota, recado: r.recado, contato: r.contato, painel: `${base}/avalia/painel` });
  return NextResponse.json({ ok: true });
}
