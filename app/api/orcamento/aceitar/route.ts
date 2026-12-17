// POST /api/orcamento/aceitar { token, acao: "aceitar" | "recusar", nome }
// O cliente aprova ou recusa pelo link público. Só vale para orçamento
// "enviado" e dentro da validade. O profissional recebe um e-mail.

import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { checarLimite } from "@/lib/ratelimit";
import { buscarOrcamentoPublico } from "@/lib/orcamento/publico";
import { diaMais } from "@/lib/orcamento/validar";
import { entrada, formatarCentavos } from "@/lib/orcamento/calculo";
import { enviarAvisoOrcamento } from "@/lib/emails";

const erro = (m: string, status = 400) => NextResponse.json({ ok: false, erro: m }, { status });

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!checarLimite(`orc-aceitar:${ip}`, 10, 600_000)) return erro("Muitas tentativas. Tente em alguns minutos.", 429);
  let c: { token?: unknown; acao?: unknown; nome?: unknown };
  try {
    c = await req.json();
  } catch {
    return erro("Pedido inválido.");
  }
  if (c.acao !== "aceitar" && c.acao !== "recusar") return erro("Ação inválida.");
  const nome = typeof c.nome === "string" ? c.nome.trim().slice(0, 60) : "";
  if (c.acao === "aceitar" && nome.length < 2) return erro("Escreva seu nome para aprovar.");
  const o = await buscarOrcamentoPublico(typeof c.token === "string" ? c.token : "");
  if (!o) return erro("Orçamento não encontrado.", 404);
  if (o.status !== "enviado") return erro("Este orçamento já foi respondido.", 409);
  if (o.vencido) return erro("Este orçamento passou da validade. Fale com o profissional.", 410);

  const sb = supabaseAdmin()!;
  const aceitar = c.acao === "aceitar";
  const { data } = await sb
    .from("orcamento_documentos")
    .update(
      aceitar
        ? { status: "aceito", aceito_em: new Date().toISOString(), aceito_nome: nome, vencimento: diaMais(2) }
        : { status: "recusado", aceito_nome: nome || null },
    )
    .eq("id", o.id)
    .eq("status", "enviado")
    .select("id");
  if (!data?.length) return erro("Este orçamento já foi respondido.", 409);

  await sb.from("eventos").insert({
    tipo: "orcamento_gerado",
    pagina: "/api/orcamento/aceitar",
    meta: { acao: aceitar ? "aceito" : "recusado" },
  });
  const base = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
  const cobrar = o.cobrar_percentual ? entrada(o.total_centavos, o.cobrar_percentual) : 0;
  void enviarAvisoOrcamento({
    para: o.profissional.email,
    tipo: aceitar ? "aceito" : "recusado",
    numero: o.numero,
    cliente: nome || o.cliente_nome,
    total: formatarCentavos(o.total_centavos),
    cobrar: cobrar ? formatarCentavos(cobrar) : null,
    painel: `${base}/orcamento/painel`,
  });
  return NextResponse.json({ ok: true });
}
