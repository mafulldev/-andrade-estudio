// Entrega automática dos templates da Loja: link de download assinado
// (HMAC) que expira. O link carrega o produto, o pedido e a validade; sem a
// chave do servidor ninguém consegue forjar um link nem trocar o produto.
// Os pacotes ficam em pacotes/zips (fora de public/): só saem por este link.

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { produtoPorSlug } from "@/lib/loja";

export const VALIDADE_DIAS = 7;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// DOWNLOAD_SECRET próprio, ou derivado da chave de serviço do Supabase
// (que nunca sai do servidor). Sem nenhuma das duas, não há entrega automática.
function segredo(): Buffer | null {
  const proprio = process.env.DOWNLOAD_SECRET;
  if (proprio && proprio.length >= 32) return Buffer.from(proprio, "utf8");
  const servico = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (servico) return createHash("sha256").update(`download-template:${servico}`).digest();
  return null;
}

export function entregaAtiva(): boolean {
  return segredo() !== null;
}

export function ehTemplate(slug: string): boolean {
  return produtoPorSlug(slug)?.categoria === "template";
}

const b64 = (b: Buffer) => b.toString("base64url");

function assinar(conteudo: string, chave: Buffer): string {
  return b64(createHmac("sha256", chave).update(conteudo).digest());
}

export function criarTokenDownload(slug: string, pedido: string, agora = Date.now()): string | null {
  const chave = segredo();
  if (!chave || !ehTemplate(slug) || !UUID.test(pedido)) return null;
  const expira = Math.floor(agora / 1000) + VALIDADE_DIAS * 86_400;
  const conteudo = `${slug}|${pedido}|${expira}`;
  return `${b64(Buffer.from(conteudo, "utf8"))}.${assinar(conteudo, chave)}`;
}

export type TokenLido = { slug: string; pedido: string; expira: number };

export function lerTokenDownload(
  token: string,
  agora = Date.now(),
): { ok: true; dados: TokenLido } | { ok: false; motivo: "invalido" | "expirado" } {
  const chave = segredo();
  if (!chave || typeof token !== "string" || token.length > 400) return { ok: false, motivo: "invalido" };
  const [parte, assinatura] = token.split(".");
  if (!parte || !assinatura) return { ok: false, motivo: "invalido" };
  const conteudo = Buffer.from(parte, "base64url").toString("utf8");
  const esperado = Buffer.from(assinar(conteudo, chave));
  const recebido = Buffer.from(assinatura);
  if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido)) return { ok: false, motivo: "invalido" };
  const [slug, pedido, exp] = conteudo.split("|");
  const expira = Number(exp);
  if (!slug || !pedido || !Number.isInteger(expira) || !ehTemplate(slug) || !UUID.test(pedido)) return { ok: false, motivo: "invalido" };
  if (expira * 1000 < agora) return { ok: false, motivo: "expirado" };
  return { ok: true, dados: { slug, pedido, expira } };
}

export function linkDownload(base: string, token: string): string {
  return `${base.replace(/\/$/, "")}/api/loja/download?t=${encodeURIComponent(token)}`;
}

export async function lerPacote(slug: string): Promise<Buffer | null> {
  if (!ehTemplate(slug) || !/^[a-z0-9-]+$/.test(slug)) return null;
  try {
    return await readFile(join(process.cwd(), "pacotes", "zips", `${slug}.zip`));
  } catch {
    return null;
  }
}
