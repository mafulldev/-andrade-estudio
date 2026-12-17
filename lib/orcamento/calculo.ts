// Regras do orçamento (valores sempre em centavos, sem ponto flutuante).
// Sem imports de alias: roda também no autoteste.

export type Item = { descricao: string; quantidade: number; unitarioCentavos: number };

/** "1.250,50" | "1250.5" | "R$ 80" -> centavos. null se inválido. */
export function reaisParaCentavos(texto: string): number | null {
  let s = texto.replace(/[R$\s]/g, "");
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [inteiro, frac = ""] = s.split(".");
  const c = Number(inteiro) * 100 + Number(frac.padEnd(2, "0"));
  return c <= 100_000_000_00 ? c : null;
}

export function formatarCentavos(c: number): string {
  return (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function subtotal(i: Item): number {
  return Math.round(i.quantidade * i.unitarioCentavos);
}

export function total(itens: Item[], descontoCentavos = 0): number {
  const soma = itens.reduce((a, i) => a + subtotal(i), 0);
  return Math.max(0, soma - Math.max(0, descontoCentavos));
}

/** Valor da entrada pelo percentual (0 a 100), arredondado ao centavo. */
export function entrada(totalCentavos: number, percentual: number): number {
  const p = Math.min(100, Math.max(0, percentual));
  return Math.round((totalCentavos * p) / 100);
}

/** Número curto do orçamento, ex.: ORC-2612-4F7A (ano, mês e 4 aleatórios). */
export function numeroOrcamento(data = new Date(), aleatorio = Math.random()): string {
  const aamm = `${String(data.getFullYear()).slice(2)}${String(data.getMonth() + 1).padStart(2, "0")}`;
  const sufixo = Math.floor(aleatorio * 0xffff).toString(16).toUpperCase().padStart(4, "0");
  return `ORC-${aamm}-${sufixo}`;
}

export function validadeAte(inicio: Date, dias: number): string {
  const d = new Date(inicio);
  d.setDate(d.getDate() + dias);
  return d.toLocaleDateString("pt-BR");
}
