// Validação do plano completo do Orçamento (conta e documento).
// Sem imports de alias: roda também no autoteste.

import { normalizarChave } from "../pix/brcode";
import { total, type Item } from "./calculo";

export const LIMITE_TESTE = 5; // orçamentos salvos enquanto a conta está em teste
export const LIMITE_MES_ATIVO = 500; // teto anti-abuso do plano pago

export type PerfilConta = { nome: string; cidade: string; chave_pix: string; whatsapp: string };

export function validarPerfilConta(b: unknown): PerfilConta | { erro: string } {
  const c = (b ?? {}) as Record<string, unknown>;
  const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const nome = txt(c.nome, 60);
  const cidade = txt(c.cidade, 40);
  const chaveBruta = txt(c.chave_pix, 80);
  const whatsapp = txt(c.whatsapp, 20).replace(/[^\d+]/g, "");
  if (nome.length < 2) return { erro: "Coloque seu nome ou o da empresa." };
  let chave_pix = "";
  if (chaveBruta) {
    const k = normalizarChave(chaveBruta);
    if (!k) return { erro: "Chave Pix inválida." };
    chave_pix = k.chave;
  }
  if (whatsapp && !/^\+?\d{10,13}$/.test(whatsapp)) return { erro: "WhatsApp inválido (DDD e número)." };
  return { nome, cidade, chave_pix, whatsapp };
}

export type DocumentoNovo = {
  cliente_nome: string;
  itens: Item[];
  desconto_centavos: number;
  total_centavos: number;
  cobrar_percentual: number;
  condicoes: string;
  validade_dias: number;
};

export function validarDocumento(b: unknown): DocumentoNovo | { erro: string } {
  const c = (b ?? {}) as Record<string, unknown>;
  if (!Array.isArray(c.itens) || c.itens.length < 1 || c.itens.length > 20) return { erro: "De 1 a 20 itens." };
  const itens: Item[] = [];
  for (const bruto of c.itens) {
    const i = (bruto ?? {}) as Record<string, unknown>;
    const descricao = typeof i.descricao === "string" ? i.descricao.trim().slice(0, 80) : "";
    const quantidade = Number(i.quantidade);
    const unitario = Number(i.unitarioCentavos);
    if (!descricao) return { erro: "Item sem descrição." };
    if (!(quantidade > 0 && quantidade <= 9999)) return { erro: `Quantidade inválida em "${descricao}".` };
    if (!Number.isInteger(unitario) || unitario < 0 || unitario > 10_000_000_00) return { erro: `Valor inválido em "${descricao}".` };
    itens.push({ descricao, quantidade: Math.round(quantidade * 100) / 100, unitarioCentavos: unitario });
  }
  const desconto = Number(c.desconto_centavos ?? 0);
  if (!Number.isInteger(desconto) || desconto < 0) return { erro: "Desconto inválido." };
  const percentual = Number(c.cobrar_percentual ?? 100);
  if (![0, 30, 50, 100].includes(percentual)) return { erro: "Cobrança inválida." };
  const dias = Number(c.validade_dias ?? 7);
  if (!Number.isInteger(dias) || dias < 1 || dias > 90) return { erro: "Validade de 1 a 90 dias." };
  const totalC = total(itens, desconto);
  if (totalC <= 0) return { erro: "O total precisa ser maior que zero." };
  return {
    cliente_nome: typeof c.cliente_nome === "string" ? c.cliente_nome.trim().slice(0, 60) : "",
    itens,
    desconto_centavos: desconto,
    total_centavos: totalC,
    cobrar_percentual: percentual,
    condicoes: typeof c.condicoes === "string" ? c.condicoes.trim().slice(0, 400) : "",
    validade_dias: dias,
  };
}

export function tokenValido(t: unknown): t is string {
  return typeof t === "string" && /^[A-Za-z0-9_-]{22,64}$/.test(t);
}

/** Data (AAAA-MM-DD) de hoje mais n dias, no fuso de São Paulo. */
export function diaMais(n: number, agora = new Date()): string {
  const sp = new Date(agora.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
  sp.setDate(sp.getDate() + n);
  return `${sp.getFullYear()}-${String(sp.getMonth() + 1).padStart(2, "0")}-${String(sp.getDate()).padStart(2, "0")}`;
}
