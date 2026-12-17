// POST  /api/orcamento/documentos -> salva um orçamento e devolve o link público.
// PATCH /api/orcamento/documentos { id, status: "pago" | "cancelado" } -> o
//       profissional marca o orçamento (Pix estático não avisa o pagamento).

import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { autenticarProfissional } from "@/lib/orcamento/conta";
import { supabaseAdmin } from "@/lib/supabase";
import { diaMais, LIMITE_MES_ATIVO, LIMITE_TESTE, validarDocumento } from "@/lib/orcamento/validar";
import { numeroOrcamento } from "@/lib/orcamento/calculo";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const erro = (m: string, status = 400) => NextResponse.json({ ok: false, erro: m }, { status });

export async function POST(req: NextRequest) {
  const r = await autenticarProfissional(req);
  if (!r.ok) return erro(r.mensagem, r.status);
  const { conta } = r;
  if (!conta.nome) return erro("Preencha seus dados antes de salvar orçamentos.");
  if (conta.status === "pausado" || conta.status === "cancelado") return erro("Sua assinatura está pausada. Assine de novo para salvar orçamentos.", 402);
  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    return erro("Pedido inválido.");
  }
  const d = validarDocumento(corpo);
  if ("erro" in d) return erro(d.erro);

  const sb = supabaseAdmin()!;
  if (conta.status === "teste") {
    const { count } = await sb.from("orcamento_documentos").select("id", { count: "exact", head: true }).eq("conta_id", conta.id);
    if ((count ?? 0) >= LIMITE_TESTE) return erro(`O teste grátis permite ${LIMITE_TESTE} orçamentos salvos. Assine para continuar.`, 402);
  } else {
    const desde = diaMais(-30);
    const { count } = await sb
      .from("orcamento_documentos")
      .select("id", { count: "exact", head: true })
      .eq("conta_id", conta.id)
      .gte("criado_em", desde);
    if ((count ?? 0) >= LIMITE_MES_ATIVO) return erro("Limite mensal atingido. Fale com o estúdio.", 429);
  }

  const token = randomBytes(24).toString("base64url");
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    const numero = numeroOrcamento();
    const { data, error } = await sb
      .from("orcamento_documentos")
      .insert({
        conta_id: conta.id,
        numero,
        token,
        cliente_nome: d.cliente_nome || null,
        itens: d.itens,
        desconto_centavos: d.desconto_centavos,
        total_centavos: d.total_centavos,
        cobrar_percentual: d.cobrar_percentual,
        condicoes: d.condicoes || null,
        validade: diaMais(d.validade_dias),
      })
      .select("id, numero, token")
      .single();
    if (data) {
      const base = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
      return NextResponse.json({ ok: true, id: data.id, numero: data.numero, link: `${base}/o/${data.token}` });
    }
    if (error?.code !== "23505") break; // só repete se o número colidiu
  }
  return erro("Não foi possível salvar agora.", 500);
}

export async function PATCH(req: NextRequest) {
  const r = await autenticarProfissional(req);
  if (!r.ok) return erro(r.mensagem, r.status);
  let c: { id?: unknown; status?: unknown };
  try {
    c = await req.json();
  } catch {
    return erro("Pedido inválido.");
  }
  if (typeof c.id !== "string" || !UUID.test(c.id) || !["pago", "cancelado"].includes(c.status as string)) return erro("Dados inválidos.");
  const sb = supabaseAdmin()!;
  const { data } = await sb
    .from("orcamento_documentos")
    .update({ status: c.status })
    .eq("id", c.id)
    .eq("conta_id", r.conta.id)
    .select("id");
  if (!data?.length) return erro("Orçamento não encontrado.", 404);
  return NextResponse.json({ ok: true });
}
