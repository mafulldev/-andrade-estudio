// GET /api/posts/conta -> conta, calendários salvos (sem os posts) e limites.
// PUT /api/posts/conta { perfil } -> salva o perfil do negócio.

import { NextResponse, type NextRequest } from "next/server";
import { autenticarDonoPosts } from "@/lib/posts/conta";
import { supabaseAdmin } from "@/lib/supabase";
import { validarPerfilPosts } from "@/lib/posts/perfil";
import { LIMITES, POSTS_POR_CALENDARIO } from "@/lib/posts/plano";
import { pagamentoAtivo } from "@/lib/mercadopago";
import { formatarPreco, produtoPorSlug } from "@/lib/loja";

export async function GET(req: NextRequest) {
  const r = await autenticarDonoPosts(req);
  if (!r.ok) return NextResponse.json({ ok: false, erro: r.mensagem }, { status: r.status });
  const sb = supabaseAdmin()!;
  const { data } = await sb
    .from("posts_calendarios")
    .select("id, mes, fonte, posts, criado_em")
    .eq("conta_id", r.conta.id)
    .order("criado_em", { ascending: false })
    .limit(36);
  const { count } = await sb.from("posts_calendarios").select("id", { count: "exact", head: true }).eq("conta_id", r.conta.id);
  const calendarios = (data ?? []).map((c) => {
    const posts = Array.isArray(c.posts) ? (c.posts as { postado?: boolean }[]) : [];
    return { id: c.id, mes: c.mes, fonte: c.fonte, criado_em: c.criado_em, total: posts.length, postados: posts.filter((p) => p.postado).length };
  });
  const { assinatura_id, ...conta } = r.conta;
  return NextResponse.json({
    ok: true,
    conta: { ...conta, temAssinatura: !!assinatura_id },
    calendarios,
    totalGerados: count ?? 0,
    limites: LIMITES,
    quantidades: POSTS_POR_CALENDARIO,
    pagamento: pagamentoAtivo(),
    preco: formatarPreco(produtoPorSlug("estudio-posts")!),
  });
}

export async function PUT(req: NextRequest) {
  const r = await autenticarDonoPosts(req);
  if (!r.ok) return NextResponse.json({ ok: false, erro: r.mensagem }, { status: r.status });
  let corpo: { perfil?: unknown };
  try {
    corpo = await req.json();
  } catch {
    return NextResponse.json({ ok: false, erro: "Pedido inválido." }, { status: 400 });
  }
  const perfil = validarPerfilPosts(corpo.perfil);
  if (!perfil) return NextResponse.json({ ok: false, erro: "Preencha o nome e o segmento do negócio." }, { status: 400 });
  const { error } = await supabaseAdmin()!.from("posts_contas").update({ perfil }).eq("id", r.conta.id);
  if (error) return NextResponse.json({ ok: false, erro: "Falha ao salvar." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
