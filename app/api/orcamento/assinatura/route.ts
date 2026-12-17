// POST   /api/orcamento/assinatura -> cria a assinatura mensal do plano completo
//        e devolve o link do Mercado Pago para o profissional autorizar.
// DELETE /api/orcamento/assinatura -> cancela; a conta fica pausada na hora.
// A ativação só acontece pelo webhook (status relido na API do Mercado Pago).

import { NextResponse, type NextRequest } from "next/server";
import { autenticarProfissional } from "@/lib/orcamento/conta";
import { supabaseAdmin } from "@/lib/supabase";
import { cancelarAssinatura, criarAssinatura, pagamentoAtivo } from "@/lib/mercadopago";
import { produtoPorSlug } from "@/lib/loja";
import { checarLimite } from "@/lib/ratelimit";

export const runtime = "nodejs";

const erro = (m: string, status = 400) => NextResponse.json({ ok: false, erro: m }, { status });

export async function POST(req: NextRequest) {
  if (!pagamentoAtivo()) return erro("Pagamento online ainda não está ligado. Fale com o estúdio.", 503);
  const r = await autenticarProfissional(req);
  if (!r.ok) return erro(r.mensagem, r.status);
  const { conta } = r;
  if (conta.status === "ativo") return erro("Seu plano completo já está ativo.", 409);
  if (!checarLimite(`orc-assinar:${conta.id}`, 5, 3_600_000)) return erro("Muitas tentativas. Tente mais tarde.", 429);
  try {
    const a = await criarAssinatura({
      referencia: `orc:${conta.id}`,
      titulo: "Orçamento com Pix: plano completo",
      valorCentavos: produtoPorSlug("orcamento-pix")!.precoCentavos,
      email: conta.email,
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin,
      retorno: "/orcamento/painel",
    });
    await supabaseAdmin()!.from("orcamento_contas").update({ assinatura_id: a.id }).eq("id", conta.id);
    return NextResponse.json({ ok: true, link: a.link });
  } catch (e) {
    console.error("[orcamento] assinatura não criada:", e);
    return erro("Não foi possível abrir a assinatura agora.", 502);
  }
}

export async function DELETE(req: NextRequest) {
  if (!pagamentoAtivo()) return erro("Pagamento online ainda não está ligado.", 503);
  const r = await autenticarProfissional(req);
  if (!r.ok) return erro(r.mensagem, r.status);
  const { conta } = r;
  if (!conta.assinatura_id) return erro("Não há assinatura para cancelar.", 404);
  try {
    await cancelarAssinatura(conta.assinatura_id);
    await supabaseAdmin()!.from("orcamento_contas").update({ status: "pausado" }).eq("id", conta.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[orcamento] cancelamento falhou:", e);
    return erro("Não foi possível cancelar agora. Tente de novo.", 502);
  }
}
