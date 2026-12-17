// POST /api/loja/webhook: aviso do Mercado Pago sobre um pagamento.
// O status é SEMPRE relido na API com o nosso token; o corpo do aviso só
// diz qual pagamento olhar. Aprovado: o lead vira "fechado", o evento
// loja_pago é gravado e o estúdio recebe o aviso no Telegram. Template:
// o comprador recebe na hora, por e-mail, o link de download (expira).

import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { notificarTelegram } from "@/lib/telegram";
import { produtoPorSlug } from "@/lib/loja";
import { enviarEntregaTemplate } from "@/lib/emails";
import { criarTokenDownload, ehTemplate, lerPacote, linkDownload, VALIDADE_DIAS } from "@/lib/entregaTemplate";
import {
  assinaturaValida,
  buscarPagamento,
  pagamentoAtivo,
} from "@/lib/mercadopago";

export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  if (!pagamentoAtivo()) return NextResponse.json({ ok: true });

  let corpo: Record<string, unknown> = {};
  try {
    corpo = (await req.json()) as Record<string, unknown>;
  } catch {
    // alguns avisos vêm só pela query
  }
  const q = req.nextUrl.searchParams;
  const tipo = q.get("type") ?? q.get("topic") ?? (corpo.type as string | undefined);
  const dados = corpo.data as { id?: string | number } | undefined;
  const id = q.get("data.id") ?? q.get("id") ?? (dados?.id != null ? String(dados.id) : null);

  if (tipo !== "payment" || !id || !/^\d+$/.test(id)) {
    return NextResponse.json({ ok: true });
  }
  if (
    !assinaturaValida(
      req.headers.get("x-signature"),
      req.headers.get("x-request-id"),
      id,
    )
  ) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  try {
    const pg = await buscarPagamento(id);
    if (pg.status !== "approved" || !pg.referencia || !UUID.test(pg.referencia)) {
      return NextResponse.json({ ok: true });
    }
    const db = supabaseAdmin();
    if (db) {
      const { data: lead } = await db
        .from("leads")
        .select("nome, notas, status, origem")
        .eq("id", pg.referencia)
        .single();
      // aviso repetido: o pagamento já foi registrado
      if (lead && lead.status !== "fechado") {
        const notas = String(lead.notas ?? "").replace(
          "Pagamento: aguardando",
          `Pagamento: aprovado (Mercado Pago ${pg.id}, R$ ${pg.valor})`,
        );
        await db
          .from("leads")
          .update({ status: "fechado", notas })
          .eq("id", pg.referencia);
        await db.from("eventos").insert({
          tipo: "loja_pago",
          pagina: "/api/loja/webhook",
          meta: { pagamento: pg.id, valor: pg.valor },
          lead_id: pg.referencia,
        });
        const slug = String(lead.origem ?? "").replace(/^loja:/, "");
        let aviso = "Peça o material do cliente.";
        if (ehTemplate(slug)) {
          const entregue = await entregarTemplate(slug, pg.referencia, lead.nome, String(lead.notas ?? ""), req.nextUrl.origin);
          aviso = entregue
            ? "Template entregue por e-mail automaticamente."
            : "Template NÃO entregue automaticamente: gere o link com scripts/linkDownload.ts e envie ao cliente.";
        }
        void notificarTelegram(
          `Pagamento aprovado na Loja: R$ ${pg.valor} (Mercado Pago ${pg.id}). ${aviso}`,
        );
      }
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[loja] webhook falhou:", e);
    // 500 faz o Mercado Pago tentar de novo mais tarde
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

async function entregarTemplate(
  slug: string,
  pedido: string,
  nome: string | null,
  notas: string,
  origem: string,
): Promise<boolean> {
  const email = notas.match(/^E-mail: (.+)$/m)?.[1]?.trim();
  const token = criarTokenDownload(slug, pedido);
  if (!email || !token || !(await lerPacote(slug))) return false;
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? origem;
  const produto = produtoPorSlug(slug)?.nome ?? slug;
  return enviarEntregaTemplate({
    para: email,
    nome,
    produto,
    link: linkDownload(base, token),
    validadeDias: VALIDADE_DIAS,
  });
}
