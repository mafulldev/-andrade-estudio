// POST /api/atendente/webhook: aviso do Mercado Pago sobre uma assinatura
// (tópico subscription_preapproval), para os dois produtos por assinatura:
// Atendente (referência = id do negócio), Orçamento ("orc:<id da conta>")
// e Avalia Aqui ("av:<id da conta>"). O status é sempre relido na API com o nosso token;
// o aviso só diz qual assinatura olhar. Só mexe no registro cuja
// assinatura_id é a mesma do aviso.

import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { notificarTelegram } from "@/lib/telegram";
import { assinaturaValida, buscarAssinatura, pagamentoAtivo } from "@/lib/mercadopago";
import { statusPorAssinatura } from "@/lib/atendente/assinatura";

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

  if (tipo !== "subscription_preapproval" || !id || !/^[a-z0-9]{6,64}$/i.test(id)) {
    return NextResponse.json({ ok: true });
  }
  if (!assinaturaValida(req.headers.get("x-signature"), req.headers.get("x-request-id"), id)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  try {
    const a = await buscarAssinatura(id);
    const novo = statusPorAssinatura(a.status);
    if (!novo || !a.referencia) return NextResponse.json({ ok: true });
    const db = supabaseAdmin();
    if (!db) return NextResponse.json({ ok: true });

    // Produtos por conta: Orçamento ("orc:<id>") e Avalia Aqui ("av:<id>").
    const PREFIXOS: Record<string, { tabela: string; produto: string }> = {
      orc: { tabela: "orcamento_contas", produto: "Orçamento com Pix" },
      av: { tabela: "avalia_contas", produto: "Avalia Aqui" },
  pst: { tabela: "posts_contas", produto: "Estúdio de Posts" },
    };
    const [prefixo, contaId] = a.referencia.split(":");
    if (contaId !== undefined) {
      const alvo = PREFIXOS[prefixo];
      if (!alvo || !UUID.test(contaId)) return NextResponse.json({ ok: true });
      const { data: c } = await db.from(alvo.tabela).select("*").eq("id", contaId).single();
      if (!c || c.assinatura_id !== a.id || c.status === novo) return NextResponse.json({ ok: true });
      await db.from(alvo.tabela).update({ status: novo }).eq("id", c.id);
      await db.from("eventos").insert({
        tipo: "assinatura_status",
        pagina: "/api/atendente/webhook",
        meta: { produto: prefixo, assinatura: a.status, conta: c.id },
      });
      void notificarTelegram(`${alvo.produto}: ${c.nome || c.perfil?.nome || "conta"} agora está "${novo}" (assinatura ${a.status}).`);
      return NextResponse.json({ ok: true });
    }

    if (!UUID.test(a.referencia)) return NextResponse.json({ ok: true });
    const { data: n } = await db
      .from("atendente_negocios")
      .select("id, nome, status, assinatura_id")
      .eq("id", a.referencia)
      .single();
    // assinatura antiga ou de outro negócio: ignora
    if (!n || n.assinatura_id !== a.id || n.status === novo) return NextResponse.json({ ok: true });
    await db.from("atendente_negocios").update({ status: novo }).eq("id", n.id);
    await db.from("eventos").insert({
      tipo: "atendente_mensagem",
      pagina: "/api/atendente/webhook",
      meta: { assinatura: a.status, negocio: n.id },
    });
    void notificarTelegram(`Atendente com IA: ${n.nome} agora está "${novo}" (assinatura ${a.status}).`);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[atendente] webhook falhou:", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
