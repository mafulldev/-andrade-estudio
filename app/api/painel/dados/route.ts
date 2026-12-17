// GET /api/painel/dados -> negócio(s) do dono, uso do mês e contatos.

import { NextResponse, type NextRequest } from "next/server";
import { autenticarDono } from "@/lib/atendente/donoAuth";
import { supabaseAdmin } from "@/lib/supabase";
import { pagamentoAtivo } from "@/lib/mercadopago";
import { formatarPreco, produtoPorSlug } from "@/lib/loja";

export async function GET(req: NextRequest) {
  const dono = await autenticarDono(req);
  if (!dono.ok) return NextResponse.json({ ok: false, erro: dono.mensagem }, { status: dono.status });
  const sb = supabaseAdmin()!;
  const mes = new Date().toISOString().slice(0, 7) + "-01";
  const [neg, uso, con] = await Promise.all([
    sb.from("atendente_negocios")
      .select("id, slug, nome, perfil, status, limite_ia_mes, dominios, assinatura_id")
      .in("id", dono.negocioIds),
    sb.from("atendente_uso").select("negocio_id, mensagens, mensagens_ia").in("negocio_id", dono.negocioIds).eq("mes", mes),
    sb.from("atendente_contatos")
      .select("id, negocio_id, nome, contato, contato_tipo, interesse, status, criado_em")
      .in("negocio_id", dono.negocioIds)
      .order("criado_em", { ascending: false })
      .limit(200),
  ]);
  if (neg.error) return NextResponse.json({ ok: false, erro: "Falha ao carregar." }, { status: 500 });
  return NextResponse.json({
    ok: true,
    email: dono.email,
    pagamento: pagamentoAtivo(),
    preco: formatarPreco(produtoPorSlug("atendente-ia")!),
    negocios: (neg.data ?? []).map(({ assinatura_id, ...n }) => ({
      ...n,
      temAssinatura: !!assinatura_id,
      uso: (uso.data ?? []).find((u) => u.negocio_id === n.id) ?? { mensagens: 0, mensagens_ia: 0 },
      contatos: (con.data ?? []).filter((c) => c.negocio_id === n.id),
    })),
  });
}
