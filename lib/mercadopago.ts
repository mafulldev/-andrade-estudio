// Mercado Pago (Checkout Pro) pela API REST, só no servidor.
// Sem MERCADOPAGO_ACCESS_TOKEN o pagamento online fica desligado e a Loja
// apenas registra o pedido. Use primeiro as credenciais de TESTE da sua
// conta (painel do Mercado Pago > Suas integrações); as de produção só
// depois de testar. A chave nunca vai para o navegador.

import { createHmac, timingSafeEqual } from "node:crypto";

const API = "https://api.mercadopago.com";

export function pagamentoAtivo(): boolean {
  return Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN);
}

function token(): string {
  const t = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!t) throw new Error("MERCADOPAGO_ACCESS_TOKEN ausente");
  return t;
}

export type Preferencia = {
  referencia: string;
  titulo: string;
  precoCentavos: number;
  comprador: { nome: string; email: string };
  siteUrl: string;
  slug: string;
};

export async function criarPreferencia(p: Preferencia): Promise<string> {
  const base = p.siteUrl.replace(/\/$/, "");
  const retorno = `${base}/loja/obrigado?produto=${encodeURIComponent(p.slug)}`;
  const corpo = {
    items: [
      {
        id: p.slug,
        title: p.titulo,
        quantity: 1,
        currency_id: "BRL",
        unit_price: p.precoCentavos / 100,
      },
    ],
    payer: { name: p.comprador.nome, email: p.comprador.email },
    external_reference: p.referencia,
    back_urls: { success: retorno, pending: retorno, failure: retorno },
    // o Mercado Pago exige endereço público (https) para voltar sozinho
    ...(base.startsWith("https://") ? { auto_return: "approved" } : {}),
    ...(base.startsWith("https://")
      ? { notification_url: `${base}/api/loja/webhook` }
      : {}),
    statement_descriptor: "ANDRADE",
  };
  const r = await fetch(`${API}/checkout/preferences`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": p.referencia,
    },
    body: JSON.stringify(corpo),
  });
  if (!r.ok) {
    throw new Error(`preferência recusada: ${r.status} ${await r.text()}`);
  }
  const j = (await r.json()) as { init_point?: string };
  if (!j.init_point) throw new Error("preferência sem init_point");
  return j.init_point;
}

export type Pagamento = {
  id: string;
  status: string;
  referencia: string | null;
  valor: number;
};

export async function buscarPagamento(id: string): Promise<Pagamento> {
  const r = await fetch(`${API}/v1/payments/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token()}` },
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`pagamento ${id}: ${r.status}`);
  const j = (await r.json()) as {
    id: number | string;
    status: string;
    external_reference?: string | null;
    transaction_amount?: number;
  };
  return {
    id: String(j.id),
    status: j.status,
    referencia: j.external_reference ?? null,
    valor: j.transaction_amount ?? 0,
  };
}

// Confere a assinatura x-signature do webhook quando
// MERCADOPAGO_WEBHOOK_SECRET existe. Sem o segredo, aceita, porque o
// status é sempre relido na API com o nosso token (aviso falso não vira
// pagamento aprovado).
export function assinaturaValida(
  assinatura: string | null,
  requestId: string | null,
  dataId: string,
): boolean {
  const segredo = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  if (!segredo) return true;
  if (!assinatura) return false;
  const partes = Object.fromEntries(
    assinatura.split(",").map((p) => {
      const [k, ...v] = p.trim().split("=");
      return [k, v.join("=")];
    }),
  );
  const ts = partes.ts;
  const v1 = partes.v1;
  if (!ts || !v1) return false;
  const id = /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId;
  const manifesto = `id:${id};${requestId ? `request-id:${requestId};` : ""}ts:${ts};`;
  const esperado = createHmac("sha256", segredo).update(manifesto).digest("hex");
  const a = Buffer.from(esperado);
  const b = Buffer.from(v1);
  return a.length === b.length && timingSafeEqual(a, b);
}

// ---------------------------------------------------------------------------
// Assinaturas (preapproval sem plano): cobrança mensal no cartão do cliente.
// Criada como "pending"; o cliente abre o init_point, escolhe o cartão e
// autoriza. Os avisos chegam no tópico subscription_preapproval (ativar no
// painel do Mercado Pago, em Webhooks, apontando para /api/atendente/webhook).

export type NovaAssinatura = {
  referencia: string; // id do negócio (atendente) ou "orc:<id da conta>"
  titulo: string;
  valorCentavos: number;
  email: string;
  siteUrl: string;
  /** caminho de volta depois de autorizar (padrão: /painel) */
  retorno?: string;
};

export async function criarAssinatura(a: NovaAssinatura): Promise<{ id: string; link: string }> {
  const base = a.siteUrl.replace(/\/$/, "");
  const r = await fetch(`${API}/preapproval`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": `${a.referencia.replace(/[^a-z0-9-]/gi, "")}-${new Date().toISOString().slice(0, 13)}`,
    },
    body: JSON.stringify({
      reason: a.titulo,
      external_reference: a.referencia,
      payer_email: a.email,
      back_url: `${base}${a.retorno ?? "/painel"}?assinatura=retorno`,
      status: "pending",
      auto_recurring: {
        frequency: 1,
        frequency_type: "months",
        transaction_amount: a.valorCentavos / 100,
        currency_id: "BRL",
      },
    }),
  });
  if (!r.ok) throw new Error(`assinatura recusada: ${r.status} ${await r.text()}`);
  const j = (await r.json()) as { id?: string; init_point?: string };
  if (!j.id || !j.init_point) throw new Error("assinatura sem id ou init_point");
  return { id: j.id, link: j.init_point };
}

export type Assinatura = {
  id: string;
  /** pending | authorized | paused | cancelled */
  status: string;
  referencia: string | null;
};

export async function buscarAssinatura(id: string): Promise<Assinatura> {
  const r = await fetch(`${API}/preapproval/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token()}` },
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`assinatura ${id}: ${r.status}`);
  const j = (await r.json()) as { id: string; status: string; external_reference?: string | null };
  return { id: String(j.id), status: j.status, referencia: j.external_reference ?? null };
}

export async function cancelarAssinatura(id: string): Promise<void> {
  const r = await fetch(`${API}/preapproval/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ status: "cancelled" }),
  });
  if (!r.ok) throw new Error(`cancelamento recusado: ${r.status} ${await r.text()}`);
}
