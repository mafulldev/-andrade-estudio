// POST /api/atendente/chat { demo?: slug, perfil?: Perfil, mensagens }
// -> { resposta, contato, fonte }
// Limites para nunca dar prejuízo: 30 mensagens por IP a cada 10 min,
// mensagens de até 500 caracteres, histórico de até 12 mensagens e teto
// diário de chamadas de IA (ATENDENTE_IA_LIMITE_DIA).
// Quatro modos: `site` (o chat da própria ANDRADE, que vira lead no admin com
// origem "chat-site"), `demo` (negócios fictícios) e `perfil` (teste do
// visitante), que não gravam nada; `negocio` (assinante, tabela atendente_negocios) respeita
// o teto mensal de IA do plano, confere o domínio do site e grava o contato.

import { NextResponse, type NextRequest } from "next/server";
import { checarLimite } from "@/lib/ratelimit";
import { supabaseAdmin } from "@/lib/supabase";
import { PERFIS_DEMO, validarPerfil, type Perfil } from "@/lib/atendente/perfis";
import { responder, type Mensagem } from "@/lib/atendente/ia";
import { PERFIL_ANDRADE } from "@/lib/atendente/perfilAndrade";
import { origemVisitaTexto, registrarLeadContato } from "@/lib/leadContato";
import {
  buscarNegocio,
  origemPermitida,
  registrarUso,
  salvarContato,
  usoIaDoMes,
  type NegocioAtivo,
} from "@/lib/atendente/banco";

export const runtime = "nodejs";
export const maxDuration = 30;

let iaHoje = { dia: "", n: 0 };
function iaDisponivel(): boolean {
  const dia = new Date().toISOString().slice(0, 10);
  if (iaHoje.dia !== dia) iaHoje = { dia, n: 0 };
  return iaHoje.n < Number(process.env.ATENDENTE_IA_LIMITE_DIA ?? 300);
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!checarLimite(`atendente:${ip}`, 30, 600_000)) {
    return NextResponse.json(
      { erro: "Muitas mensagens em pouco tempo. Tente de novo em alguns minutos." },
      { status: 429 },
    );
  }

  let corpo: { demo?: unknown; negocio?: unknown; perfil?: unknown; mensagens?: unknown; site?: unknown; pagina?: unknown; visita?: unknown };
  try {
    corpo = await req.json();
  } catch {
    return NextResponse.json({ erro: "Pedido inválido." }, { status: 400 });
  }

  let perfil: Perfil | null = null;
  let origem = "proprio";
  let negocio: NegocioAtivo | null = null;
  const site = corpo.site === true;
  if (site) {
    perfil = PERFIL_ANDRADE;
    origem = "site";
  } else if (typeof corpo.negocio === "string") {
    negocio = await buscarNegocio(corpo.negocio);
    if (!negocio) {
      return NextResponse.json({ erro: "Atendente não encontrado." }, { status: 404 });
    }
    // Pela janela do widget a origem é o próprio site (o iframe já é
    // restrito por frame-ancestors); chamada direta de outro site é conferida.
    const origemReq = req.headers.get("origin");
    const propria = !!origemReq && new URL(origemReq).host === req.headers.get("host");
    if (!propria && !origemPermitida(origemReq, negocio.dominios)) {
      return NextResponse.json({ erro: "Site não autorizado." }, { status: 403 });
    }
    perfil = negocio.perfil;
    origem = `negocio:${negocio.slug}`;
  } else if (typeof corpo.demo === "string") {
    perfil = PERFIS_DEMO.find((p) => p.slug === corpo.demo) ?? null;
    origem = `demo:${corpo.demo}`;
    if (!perfil) {
      return NextResponse.json({ erro: "Negócio de demonstração não encontrado." }, { status: 404 });
    }
  } else {
    perfil = validarPerfil(corpo.perfil);
  }
  if (!perfil) {
    return NextResponse.json(
      { erro: "Preencha pelo menos o nome do negócio e os serviços." },
      { status: 400 },
    );
  }

  const mensagens: Mensagem[] = (Array.isArray(corpo.mensagens) ? corpo.mensagens : [])
    .filter(
      (m): m is Mensagem =>
        !!m &&
        typeof m === "object" &&
        ((m as Mensagem).papel === "cliente" || (m as Mensagem).papel === "atendente") &&
        typeof (m as Mensagem).texto === "string",
    )
    .slice(-12)
    .map((m) => ({ papel: m.papel, texto: m.texto.trim().slice(0, 500) }))
    .filter((m) => m.texto.length > 0);

  if (!mensagens.length || mensagens[mensagens.length - 1].papel !== "cliente") {
    return NextResponse.json({ erro: "Escreva uma mensagem." }, { status: 400 });
  }

  let usarIa = iaDisponivel();
  if (negocio && usarIa) usarIa = (await usoIaDoMes(negocio.id)) < negocio.limiteIaMes;
  const r = await responder(perfil, mensagens, usarIa);
  if (r.fonte === "ia") iaHoje.n++;

  let contatoGravado = false;
  if (negocio) {
    await registrarUso(negocio.id, r.fonte === "ia", r.uso?.entrada ?? 0, r.uso?.saida ?? 0);
    if (r.contato) contatoGravado = await salvarContato(negocio.id, r.contato, mensagens);
  }
  // chat da ANDRADE: contato deixado na conversa vira lead (no máximo 2 por
  // hora por IP, para uma conversa repetida não encher o admin)
  if (site && r.contato && checarLimite(`chatlead:${ip}`, 2, 3_600_000)) {
    const pagina = typeof corpo.pagina === "string" ? corpo.pagina.slice(0, 120) : "";
    const visita = origemVisitaTexto(corpo.visita);
    const conversa = mensagens
      .map((m) => `${m.papel === "cliente" ? "Cliente" : "Atendente"}: ${m.texto}`)
      .join("\n");
    const notas =
      `Interesse: ${r.contato.interesse || "não informado"}\n` +
      (pagina ? `Página: ${pagina}\n` : "") +
      (visita ? `Visita: ${visita}\n` : "") +
      `Conversa:\n${conversa}`;
    const lead = await registrarLeadContato({
      nome: r.contato.nome || null,
      contato: r.contato.contato,
      origem: "chat-site",
      notas,
    });
    contatoGravado = lead.ok;
  }

  const sb = supabaseAdmin();
  if (sb) {
    const { error } = await sb.from("eventos").insert({
      tipo: "atendente_mensagem",
      pagina: site ? "chat-site" : "/atendente",
      meta: { origem, fonte: r.fonte, contato: !!r.contato, contatoGravado, uso: r.uso ?? null },
    });
    if (error) console.log("[atendente] evento não gravado:", error.message);
  }

  return NextResponse.json({ resposta: r.resposta, contato: r.contato, fonte: r.fonte });
}
