// POST /api/loja/checkout: registra a compra de um produto da Loja e, com
// o Mercado Pago configurado, devolve o link de pagamento.
// O preço vem de lib/loja.ts, nunca do navegador. O pedido entra no
// mini-CRM como lead (origem "loja:<slug>"), sem tabela nova no banco.

import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { formatarPreco, produtoPorSlug } from "@/lib/loja";
import { supabaseAdmin } from "@/lib/supabase";
import { checarLimite } from "@/lib/ratelimit";
import { notificarTelegram } from "@/lib/telegram";
import { criarPreferencia, pagamentoAtivo } from "@/lib/mercadopago";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TEMPO_MINIMO_MS = 3000;

function texto(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const limpo = v.trim().slice(0, max);
  return limpo.length > 0 ? limpo : null;
}

function erro(status: number, mensagem: string) {
  return NextResponse.json({ ok: false, erro: mensagem }, { status });
}

export async function POST(req: NextRequest) {
  let c: Record<string, unknown>;
  try {
    const bruto = await req.json();
    if (typeof bruto !== "object" || bruto === null) throw new Error();
    c = bruto as Record<string, unknown>;
  } catch {
    return erro(400, "Pedido inválido.");
  }

  // honeypot: robô recebe 200 e nada acontece
  if (typeof c.website === "string" && c.website.length > 0) {
    return NextResponse.json({ ok: true, numero: null });
  }
  const duracao = typeof c.duracaoMs === "number" ? c.duracaoMs : 0;
  if (!Number.isFinite(duracao) || duracao < TEMPO_MINIMO_MS) {
    return erro(429, "Envio rápido demais. Tente novamente.");
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!checarLimite(`loja:${ip}`, 5, 600_000)) {
    return erro(429, "Muitas tentativas. Aguarde alguns minutos.");
  }

  const produto = typeof c.slug === "string" ? produtoPorSlug(c.slug) : undefined;
  if (!produto || produto.acao !== "comprar") {
    return erro(400, "Produto indisponível.");
  }
  const nome = texto(c.nome, 120);
  const email = texto(c.email, 200);
  const whatsapp = texto(c.whatsapp, 20);
  const negocio = texto(c.negocio, 120);
  if (!nome || !email || !whatsapp || !negocio) {
    return erro(400, "Preencha nome, e-mail, WhatsApp e o nome do negócio.");
  }
  if (!EMAIL_RE.test(email)) return erro(400, "E-mail inválido.");
  if (whatsapp.replace(/\D/g, "").length < 10) {
    return erro(400, "WhatsApp com DDD, por favor.");
  }
  if (c.consentimento !== true) {
    return erro(400, "O consentimento é necessário para registrar o pedido.");
  }

  const preco = formatarPreco(produto);
  const notas = [
    `COMPRA NA LOJA: ${produto.nome} (${produto.slug})`,
    `Valor: ${preco}`,
    `Negócio: ${negocio}`,
    `E-mail: ${email}`,
    `Pagamento: aguardando`,
  ].join("\n");

  // 1) registra o pedido como lead
  let referencia: string = randomUUID();
  let numero: number | null = null;
  const db = supabaseAdmin();
  if (db) {
    const { data, error } = await db
      .from("leads")
      .insert({
        nome,
        contato_tipo: "whatsapp",
        contato: whatsapp,
        consentimento: true,
        origem: `loja:${produto.slug}`,
        notas,
      })
      .select("id, numero")
      .single();
    if (error) {
      console.error("[loja] pedido não gravado:", error.message);
    } else if (data) {
      referencia = data.id as string;
      numero = (data.numero as number | null) ?? null;
      await db.from("eventos").insert({
        tipo: "loja_checkout",
        pagina: `/loja/${produto.slug}`,
        meta: { slug: produto.slug, valor: produto.precoCentavos },
        lead_id: referencia,
      });
    }
  } else {
    console.log("[loja] banco desligado: pedido não gravado", produto.slug);
  }

  void notificarTelegram(
    `Nova compra iniciada na Loja: ${produto.nome} (${preco}) para "${negocio}". Contato: ${nome}, ${whatsapp}.${pagamentoAtivo() ? " Aguardando pagamento no Mercado Pago." : " Pagamento online desligado: envie o link."}`,
  );

  // 2) sem Mercado Pago: pedido registrado, link enviado pelo estúdio
  if (!pagamentoAtivo()) {
    return NextResponse.json({ ok: true, numero });
  }

  // 3) com Mercado Pago: cria a preferência e devolve o link
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? req.nextUrl.origin;
  try {
    const url = await criarPreferencia({
      referencia,
      titulo: `Site ${produto.nome} para ${negocio}`.slice(0, 250),
      precoCentavos: produto.precoCentavos,
      comprador: { nome, email },
      siteUrl,
      slug: produto.slug,
    });
    return NextResponse.json({ ok: true, url, numero });
  } catch (e) {
    console.error("[loja] Mercado Pago falhou:", e);
    // o pedido já foi registrado: o estúdio envia o link manualmente
    return NextResponse.json({ ok: true, numero });
  }
}
