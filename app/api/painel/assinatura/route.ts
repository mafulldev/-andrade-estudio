// POST   /api/painel/assinatura { negocio_id } -> cria a assinatura mensal e
//        devolve o link do Mercado Pago para o dono autorizar o cartão.
// DELETE /api/painel/assinatura { negocio_id } -> cancela a assinatura.
// O status do negócio só muda pelo webhook (relido na API do Mercado Pago),
// exceto no cancelamento pedido pelo próprio dono, que pausa o atendente na hora.

import { NextResponse, type NextRequest } from "next/server";
import { autenticarDono } from "@/lib/atendente/donoAuth";
import { supabaseAdmin } from "@/lib/supabase";
import { cancelarAssinatura, criarAssinatura, pagamentoAtivo } from "@/lib/mercadopago";
import { produtoPorSlug } from "@/lib/loja";
import { checarLimite } from "@/lib/ratelimit";

export const runtime = "nodejs";

const erro = (m: string, status = 400) => NextResponse.json({ ok: false, erro: m }, { status });

async function lerNegocio(req: NextRequest) {
  const dono = await autenticarDono(req);
  if (!dono.ok) return { falha: erro(dono.mensagem, dono.status) } as const;
  let c: { negocio_id?: unknown };
  try {
    c = await req.json();
  } catch {
    return { falha: erro("Pedido inválido.") } as const;
  }
  if (typeof c.negocio_id !== "string" || !dono.negocioIds.includes(c.negocio_id)) {
    return { falha: erro("Negócio inválido.", 403) } as const;
  }
  const sb = supabaseAdmin()!;
  const { data } = await sb
    .from("atendente_negocios")
    .select("id, nome, status, assinatura_id")
    .eq("id", c.negocio_id)
    .single();
  if (!data) return { falha: erro("Negócio não encontrado.", 404) } as const;
  return { dono, sb, negocio: data } as const;
}

export async function POST(req: NextRequest) {
  if (!pagamentoAtivo()) return erro("Pagamento online ainda não está ligado. Fale com o estúdio.", 503);
  const r = await lerNegocio(req);
  if ("falha" in r) return r.falha;
  const { dono, sb, negocio } = r;
  if (negocio.status === "ativo") return erro("Este atendente já tem assinatura ativa.", 409);
  if (!checarLimite(`assinar:${negocio.id}`, 5, 3_600_000)) return erro("Muitas tentativas. Tente mais tarde.", 429);

  const produto = produtoPorSlug("atendente-ia")!;
  try {
    const a = await criarAssinatura({
      referencia: negocio.id,
      titulo: `Atendente com IA: ${negocio.nome}`,
      valorCentavos: produto.precoCentavos,
      email: dono.email,
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin,
    });
    await sb.from("atendente_negocios").update({ assinatura_id: a.id }).eq("id", negocio.id);
    return NextResponse.json({ ok: true, link: a.link });
  } catch (e) {
    console.error("[atendente] assinatura não criada:", e);
    return erro("Não foi possível abrir a assinatura agora.", 502);
  }
}

export async function DELETE(req: NextRequest) {
  if (!pagamentoAtivo()) return erro("Pagamento online ainda não está ligado.", 503);
  const r = await lerNegocio(req);
  if ("falha" in r) return r.falha;
  const { sb, negocio } = r;
  if (!negocio.assinatura_id) return erro("Não há assinatura para cancelar.", 404);
  try {
    await cancelarAssinatura(negocio.assinatura_id);
    await sb.from("atendente_negocios").update({ status: "pausado" }).eq("id", negocio.id);
    await sb.from("eventos").insert({
      tipo: "atendente_mensagem",
      pagina: "/api/painel/assinatura",
      meta: { assinatura: "cancelada_pelo_dono", negocio: negocio.id },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[atendente] cancelamento falhou:", e);
    return erro("Não foi possível cancelar agora. Tente de novo.", 502);
  }
}
