// GET /api/avalia/conta -> conta, resumo das notas e recados do dono.
// PUT /api/avalia/conta { nome, slug, link_google } -> salva o perfil.

import { NextResponse, type NextRequest } from "next/server";
import { autenticarDonoAvalia } from "@/lib/avalia/conta";
import { supabaseAdmin } from "@/lib/supabase";
import { LIMITE_TESTE, resumir, validarPerfilAvalia } from "@/lib/avalia/validar";
import { pagamentoAtivo } from "@/lib/mercadopago";
import { formatarPreco, produtoPorSlug } from "@/lib/loja";

export async function GET(req: NextRequest) {
  const r = await autenticarDonoAvalia(req);
  if (!r.ok) return NextResponse.json({ ok: false, erro: r.mensagem }, { status: r.status });
  const sb = supabaseAdmin()!;
  const desde = new Date(Date.now() - 90 * 86_400_000).toISOString();
  const { data: respostas } = await sb
    .from("avalia_respostas")
    .select("id, nota, foi_ao_google, recado, contato, lido, criado_em")
    .eq("conta_id", r.conta.id)
    .gte("criado_em", desde)
    .order("criado_em", { ascending: false })
    .limit(1000);
  const { count: total } = await sb.from("avalia_respostas").select("id", { count: "exact", head: true }).eq("conta_id", r.conta.id);
  const lista = respostas ?? [];
  const { assinatura_id, ...conta } = r.conta;
  return NextResponse.json({
    ok: true,
    conta: { ...conta, temAssinatura: !!assinatura_id },
    resumo90: resumir(lista),
    totalGeral: total ?? 0,
    recados: lista.filter((x) => x.recado).slice(0, 100),
    limiteTeste: LIMITE_TESTE,
    pagamento: pagamentoAtivo(),
    preco: formatarPreco(produtoPorSlug("avalia-aqui")!),
  });
}

export async function PUT(req: NextRequest) {
  const r = await autenticarDonoAvalia(req);
  if (!r.ok) return NextResponse.json({ ok: false, erro: r.mensagem }, { status: r.status });
  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    return NextResponse.json({ ok: false, erro: "Pedido inválido." }, { status: 400 });
  }
  const p = validarPerfilAvalia(corpo);
  if ("erro" in p) return NextResponse.json({ ok: false, erro: p.erro }, { status: 400 });
  const { error } = await supabaseAdmin()!.from("avalia_contas").update(p).eq("id", r.conta.id);
  if (error?.code === "23505") return NextResponse.json({ ok: false, erro: "Esse endereço já está em uso. Escolha outro." }, { status: 409 });
  if (error) return NextResponse.json({ ok: false, erro: "Falha ao salvar." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
