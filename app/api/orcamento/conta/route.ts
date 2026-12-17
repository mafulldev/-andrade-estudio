// GET /api/orcamento/conta -> conta, orçamentos e limites do profissional.
// PUT /api/orcamento/conta { nome, cidade, chave_pix, whatsapp } -> salva o perfil.

import { NextResponse, type NextRequest } from "next/server";
import { autenticarProfissional } from "@/lib/orcamento/conta";
import { supabaseAdmin } from "@/lib/supabase";
import { LIMITE_TESTE, validarPerfilConta } from "@/lib/orcamento/validar";
import { pagamentoAtivo } from "@/lib/mercadopago";
import { formatarPreco, produtoPorSlug } from "@/lib/loja";

export async function GET(req: NextRequest) {
  const r = await autenticarProfissional(req);
  if (!r.ok) return NextResponse.json({ ok: false, erro: r.mensagem }, { status: r.status });
  const sb = supabaseAdmin()!;
  const { data: documentos } = await sb
    .from("orcamento_documentos")
    .select("id, numero, token, cliente_nome, total_centavos, cobrar_percentual, status, validade, aceito_em, aceito_nome, criado_em")
    .eq("conta_id", r.conta.id)
    .order("criado_em", { ascending: false })
    .limit(200);
  const { assinatura_id, ...conta } = r.conta;
  return NextResponse.json({
    ok: true,
    conta: { ...conta, temAssinatura: !!assinatura_id },
    documentos: documentos ?? [],
    limiteTeste: LIMITE_TESTE,
    pagamento: pagamentoAtivo(),
    preco: formatarPreco(produtoPorSlug("orcamento-pix")!),
  });
}

export async function PUT(req: NextRequest) {
  const r = await autenticarProfissional(req);
  if (!r.ok) return NextResponse.json({ ok: false, erro: r.mensagem }, { status: r.status });
  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    return NextResponse.json({ ok: false, erro: "Pedido inválido." }, { status: 400 });
  }
  const p = validarPerfilConta(corpo);
  if ("erro" in p) return NextResponse.json({ ok: false, erro: p.erro }, { status: 400 });
  const sb = supabaseAdmin()!;
  const { error } = await sb
    .from("orcamento_contas")
    .update({ nome: p.nome, cidade: p.cidade || null, chave_pix: p.chave_pix || null, whatsapp: p.whatsapp || null })
    .eq("id", r.conta.id);
  if (error) return NextResponse.json({ ok: false, erro: "Falha ao salvar." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
