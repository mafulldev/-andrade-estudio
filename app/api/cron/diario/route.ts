// Cron diário (12h UTC, vercel.json) protegido por CRON_SECRET.
// 1. Keep-alive do Supabase: um select trivial impede a pausa do free tier.
// 2. Follow-up único de 48h: leads com status novo, e-mail presente,
//    consentimento true e followup_enviado_em nulo recebem UMA mensagem.
//    O campo é carimbado ANTES do envio para nunca repetir.
// 3. Orçamento com Pix: orçamento aprovado, com cobrança, sem "pago" e com
//    vencimento passado recebe UM lembrete por e-mail para o PROFISSIONAL
//    (nunca para o cliente dele). lembrete_em é carimbado antes do envio.

import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { enviarAvisoOrcamento, enviarFollowUpLead } from "@/lib/emails";
import { entrada, formatarCentavos } from "@/lib/orcamento/calculo";
import { diaMais } from "@/lib/orcamento/validar";

// margem sob o limite diário de 100 e-mails da Resend
const LOTE_MAXIMO = 80;

function urlEstimativa(id: string): string | null {
  const base = process.env.NEXT_PUBLIC_SITE_URL;
  return base ? `${base.replace(/\/$/, "")}/estimativa/${id}` : null;
}

export async function GET(req: NextRequest) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo) {
    return NextResponse.json(
      { ok: false, erro: "CRON_SECRET não configurado." },
      { status: 503 },
    );
  }
  if (req.headers.get("authorization") !== `Bearer ${segredo}`) {
    return NextResponse.json({ ok: false, erro: "Não autorizado." }, { status: 401 });
  }

  const sb = supabaseAdmin();
  if (!sb) {
    return NextResponse.json({ ok: true, banco: false, followups: 0 });
  }

  // keep-alive: atividade real no banco todos os dias
  const { error: erroKeepAlive } = await sb
    .from("leads")
    .select("id", { count: "exact", head: true });
  if (erroKeepAlive) console.log("[cron diario] keep-alive falhou:", erroKeepAlive.message);

  // follow-up de 48h
  const corte = new Date(Date.now() - 48 * 3600 * 1000).toISOString();
  const { data: pendentes, error } = await sb
    .from("leads")
    .select("id, numero, nome, contato")
    .eq("status", "novo")
    .eq("contato_tipo", "email")
    .eq("consentimento", true)
    .is("followup_enviado_em", null)
    .not("contato", "is", null)
    .lte("created_at", corte)
    .order("created_at", { ascending: true })
    .limit(LOTE_MAXIMO);

  if (error) {
    console.log("[cron diario] consulta falhou:", error.message);
    return NextResponse.json({ ok: false, erro: "Consulta falhou." }, { status: 500 });
  }

  let enviados = 0;
  for (const lead of pendentes ?? []) {
    // carimbo primeiro: o "nunca repetir" vale mais que um envio perdido
    const { data: carimbado } = await sb
      .from("leads")
      .update({ followup_enviado_em: new Date().toISOString() })
      .eq("id", lead.id)
      .is("followup_enviado_em", null)
      .select("id")
      .single();
    if (!carimbado) continue;

    const enviou = await enviarFollowUpLead({
      para: lead.contato as string,
      nome: lead.nome as string | null,
      numero: lead.numero as number | null,
      url: urlEstimativa(lead.id as string),
    });
    if (enviou) enviados += 1;
  }

  const lembretes = await lembretesOrcamento(sb);

  return NextResponse.json({
    ok: true,
    banco: true,
    pendentes: pendentes?.length ?? 0,
    followups: enviados,
    lembretesOrcamento: lembretes,
  });
}


async function lembretesOrcamento(sb: NonNullable<ReturnType<typeof supabaseAdmin>>): Promise<number> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  const { data, error } = await sb
    .from("orcamento_documentos")
    .select("id, numero, token, cliente_nome, aceito_nome, total_centavos, cobrar_percentual, orcamento_contas!inner(email, nome, status)")
    .eq("status", "aceito")
    .gt("cobrar_percentual", 0)
    .is("lembrete_em", null)
    .lt("vencimento", diaMais(0))
    .limit(30);
  if (error) {
    console.log("[cron diario] lembretes de orçamento:", error.message);
    return 0;
  }
  let enviados = 0;
  for (const d of data ?? []) {
    const conta = (d as unknown as { orcamento_contas: { email: string; nome: string | null; status: string } }).orcamento_contas;
    if (conta.status === "cancelado") continue;
    const { data: carimbado } = await sb
      .from("orcamento_documentos")
      .update({ lembrete_em: new Date().toISOString() })
      .eq("id", d.id)
      .is("lembrete_em", null)
      .select("id")
      .single();
    if (!carimbado) continue;
    const cobrar = formatarCentavos(entrada(d.total_centavos as number, d.cobrar_percentual as number));
    const cliente = (d.aceito_nome as string | null) || (d.cliente_nome as string | null);
    const link = base ? `${base}/o/${d.token}` : "";
    const ok = await enviarAvisoOrcamento({
      para: conta.email,
      tipo: "lembrete",
      numero: d.numero as string,
      cliente,
      total: formatarCentavos(d.total_centavos as number),
      cobrar,
      painel: `${base}/orcamento/painel`,
      whatsappTexto: `Olá${cliente ? `, ${cliente.split(" ")[0]}` : ""}! Passando para lembrar do Pix de ${cobrar} do orçamento ${d.numero}.${link ? ` O QR Code está aqui: ${link}` : ""}`,
    });
    if (ok) enviados += 1;
  }
  return enviados;
}
