// Calendários do plano mensal (dono logado):
// POST  { mes, quantidade }            -> gera com IA e salva (limites do plano)
// GET   ?id=<uuid>                      -> um calendário completo
// PATCH { id, indice, edicao }          -> edita um post (ou marca postado)
// Não há exclusão: o limite do mês conta os calendários gerados.

import { NextResponse, type NextRequest } from "next/server";
import { autenticarDonoPosts } from "@/lib/posts/conta";
import { supabaseAdmin } from "@/lib/supabase";
import { validarPerfilPosts } from "@/lib/posts/perfil";
import { aplicarEdicao, mesPermitido, podeGerar, quantidadePermitida } from "@/lib/posts/plano";
import { vagasDoMes } from "@/lib/posts/datas";
import { gerarPosts } from "@/lib/posts/ia";
import type { Post } from "@/lib/posts/regras";
import { checarLimite } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const erro = (m: string, status = 400) => NextResponse.json({ ok: false, erro: m }, { status });

async function lerCorpo(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    return (await req.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const r = await autenticarDonoPosts(req);
  if (!r.ok) return erro(r.mensagem, r.status);
  const { conta } = r;
  const c = await lerCorpo(req);
  if (!c) return erro("Pedido inválido.");
  const perfil = validarPerfilPosts(conta.perfil);
  if (!perfil) return erro("Salve os dados do seu negócio antes de gerar.");
  if (!mesPermitido(c.mes)) return erro("Escolha este mês ou um dos próximos dois.");
  const quantidade = quantidadePermitida(conta.status, c.quantidade);
  if (!quantidade) return erro(conta.status === "teste" ? "No teste grátis, o calendário tem até 12 posts." : "Quantidade de posts inválida.");
  if (!checarLimite(`pst-gerar:${conta.id}`, 6, 3_600_000)) return erro("Muitos pedidos em pouco tempo. Tente mais tarde.", 429);

  const sb = supabaseAdmin()!;
  const [{ count: total }, { count: noMes }] = await Promise.all([
    sb.from("posts_calendarios").select("id", { count: "exact", head: true }).eq("conta_id", conta.id),
    sb.from("posts_calendarios").select("id", { count: "exact", head: true }).eq("conta_id", conta.id).eq("mes", c.mes),
  ]);
  const pode = podeGerar(conta.status, total ?? 0, noMes ?? 0);
  if (!pode.ok) return erro(pode.motivo, 403);

  const hojeSp = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  const diaMinimo = hojeSp.startsWith(c.mes) ? Number(hojeSp.slice(8, 10)) + 1 : 1;
  const vagas = vagasDoMes(c.mes, quantidade, diaMinimo);
  if (!vagas.length) return erro("Este mês já está no fim. Escolha o próximo.");

  const g = await gerarPosts(perfil, vagas, true);
  const { data, error } = await sb
    .from("posts_calendarios")
    .insert({ conta_id: conta.id, mes: c.mes, fonte: g.fonte, posts: g.posts })
    .select("id, mes, fonte, posts, criado_em")
    .single();
  if (error || !data) return erro("Não foi possível salvar o calendário.", 500);
  await sb.from("eventos").insert({
    tipo: "posts_gerados",
    pagina: "/api/posts/calendarios",
    meta: { plano: conta.status, fonte: g.fonte, posts: g.posts.length, ...(g.uso ? { tokens: g.uso.entrada + g.uso.saida } : {}) },
  });
  return NextResponse.json({ ok: true, calendario: data });
}

export async function GET(req: NextRequest) {
  const r = await autenticarDonoPosts(req);
  if (!r.ok) return erro(r.mensagem, r.status);
  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!UUID.test(id)) return erro("Pedido inválido.");
  const { data } = await supabaseAdmin()!
    .from("posts_calendarios")
    .select("id, mes, fonte, posts, criado_em")
    .eq("id", id)
    .eq("conta_id", r.conta.id)
    .maybeSingle();
  if (!data) return erro("Calendário não encontrado.", 404);
  return NextResponse.json({ ok: true, calendario: data });
}

export async function PATCH(req: NextRequest) {
  const r = await autenticarDonoPosts(req);
  if (!r.ok) return erro(r.mensagem, r.status);
  if (!checarLimite(`pst-editar:${r.conta.id}`, 120, 3_600_000)) return erro("Muitas edições em pouco tempo. Tente mais tarde.", 429);
  const c = await lerCorpo(req);
  if (!c || typeof c.id !== "string" || !UUID.test(c.id) || !Number.isInteger(c.indice)) return erro("Pedido inválido.");
  const sb = supabaseAdmin()!;
  const { data } = await sb.from("posts_calendarios").select("posts").eq("id", c.id).eq("conta_id", r.conta.id).maybeSingle();
  if (!data || !Array.isArray(data.posts)) return erro("Calendário não encontrado.", 404);
  const posts = data.posts as (Post & { postado?: boolean })[];
  const i = c.indice as number;
  if (i < 0 || i >= posts.length) return erro("Post não encontrado.", 404);
  const editado = aplicarEdicao(posts[i], c.edicao);
  if ("erro" in editado) return erro(editado.erro);
  posts[i] = editado;
  const { error } = await sb.from("posts_calendarios").update({ posts }).eq("id", c.id).eq("conta_id", r.conta.id);
  if (error) return erro("Falha ao salvar.", 500);
  return NextResponse.json({ ok: true, post: editado });
}
