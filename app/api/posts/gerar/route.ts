// POST /api/posts/gerar { perfil, mes: "aaaa-mm", quantidade } -> calendário.
// Versão grátis: 8 posts por pedido; IA no máximo 2 calendários por IP por
// dia e teto diário geral (POSTS_IA_LIMITE_DIA). Fora disso, modelos prontos.
// Nada é gravado: os dados do negócio ficam no aparelho de quem usa.

import { NextResponse, type NextRequest } from "next/server";
import { checarLimite } from "@/lib/ratelimit";
import { validarPerfilPosts } from "@/lib/posts/perfil";
import { vagasDoMes } from "@/lib/posts/datas";
import { gerarPosts } from "@/lib/posts/ia";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export const maxDuration = 60;

const QUANTIDADE_GRATIS = 8;
let iaHoje = { dia: "", n: 0 };

function mesValido(m: unknown): m is string {
  if (typeof m !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(m)) return false;
  const agora = new Date();
  const atual = agora.getFullYear() * 12 + agora.getMonth();
  const [a, mm] = m.split("-").map(Number);
  const pedido = a * 12 + mm - 1;
  return pedido >= atual && pedido <= atual + 2;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!checarLimite(`posts:${ip}`, 6, 3_600_000)) {
    return NextResponse.json({ ok: false, erro: "Muitos pedidos em pouco tempo. Tente de novo mais tarde." }, { status: 429 });
  }
  let corpo: { perfil?: unknown; mes?: unknown };
  try {
    corpo = await req.json();
  } catch {
    return NextResponse.json({ ok: false, erro: "Pedido inválido." }, { status: 400 });
  }
  const perfil = validarPerfilPosts(corpo.perfil);
  if (!perfil) return NextResponse.json({ ok: false, erro: "Preencha o nome e o segmento do negócio." }, { status: 400 });
  if (!mesValido(corpo.mes)) return NextResponse.json({ ok: false, erro: "Escolha este mês ou um dos próximos dois." }, { status: 400 });

  const dia = new Date().toISOString().slice(0, 10);
  if (iaHoje.dia !== dia) iaHoje = { dia, n: 0 };
  const permitirIa =
    iaHoje.n < Number(process.env.POSTS_IA_LIMITE_DIA ?? 100) && checarLimite(`posts-ia:${ip}`, 2, 86_400_000);
  if (permitirIa && process.env.ANTHROPIC_API_KEY) iaHoje.n += 1;

  // No mês corrente, só a partir de amanhã (horário de Brasília).
  const hojeSp = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  const diaMinimo = hojeSp.startsWith(corpo.mes) ? Number(hojeSp.slice(8, 10)) + 1 : 1;
  const vagas = vagasDoMes(corpo.mes, QUANTIDADE_GRATIS, diaMinimo);
  if (!vagas.length) return NextResponse.json({ ok: false, erro: "Este mês já está no fim. Escolha o próximo." }, { status: 400 });
  const r = await gerarPosts(perfil, vagas, permitirIa);

  const sb = supabaseAdmin();
  if (sb) {
    await sb.from("eventos").insert({
      tipo: "posts_gerados",
      pagina: "/api/posts/gerar",
      meta: { fonte: r.fonte, posts: r.posts.length, segmento: perfil.segmento.slice(0, 40), ...(r.uso ? { tokens: r.uso.entrada + r.uso.saida } : {}) },
    });
  }
  return NextResponse.json({ ok: true, fonte: r.fonte, posts: r.posts });
}
