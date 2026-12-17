// Pix "copia e cola" (BR Code estático, padrão EMV do Banco Central).
// Gera o texto a partir da chave Pix do profissional: não passa por
// nenhum banco nem intermediário e não tem custo. O pagamento cai direto
// na conta da chave. Confirmação de recebimento é manual (Pix estático).
// Sem imports de alias: roda também no autoteste.

export type TipoChave = "cpf" | "cnpj" | "telefone" | "email" | "aleatoria";

export type DadosPix = {
  chave: string;
  nome: string; // recebedor
  cidade: string;
  valorCentavos?: number; // vazio = quem paga digita o valor
  txid?: string; // identificador do orçamento (até 25, letras e números)
  descricao?: string;
};

/** CRC16-CCITT (polinômio 0x1021, início 0xFFFF), exigido pelo BR Code. */
export function crc16(texto: string): string {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(texto)) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** Remove acentos e símbolos: muitos apps de banco recusam fora do ASCII. */
export function limparTexto(s: string, max: number): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9 .,\-/]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max)
    .trim();
}

function cpfValido(d: string): boolean {
  if (!/^\d{11}$/.test(d) || /^(\d)\1{10}$/.test(d)) return false;
  for (const n of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    if (((soma * 10) % 11) % 10 !== Number(d[n])) return false;
  }
  return true;
}

function cnpjValido(d: string): boolean {
  if (!/^\d{14}$/.test(d) || /^(\d)\1{13}$/.test(d)) return false;
  const pesos = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  for (const n of [12, 13]) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * pesos[i + 13 - n];
    const dv = soma % 11 < 2 ? 0 : 11 - (soma % 11);
    if (dv !== Number(d[n])) return false;
  }
  return true;
}

/** Reconhece e normaliza a chave. null = chave inválida. */
export function normalizarChave(bruta: string): { tipo: TipoChave; chave: string } | null {
  const s = bruta.trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s))
    return { tipo: "aleatoria", chave: s.toLowerCase() };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 77) return { tipo: "email", chave: s.toLowerCase() };
  const d = s.replace(/\D/g, "");
  if (/^[\d.\-\s]+$/.test(s) && cpfValido(d)) return { tipo: "cpf", chave: d };
  if (/^[\d.\-/\s]+$/.test(s) && cnpjValido(d)) return { tipo: "cnpj", chave: d };
  if (/^\+?[\d\s()\-]+$/.test(s)) {
    const t = d.startsWith("55") && d.length >= 12 ? d : `55${d}`;
    if (/^55\d{10,11}$/.test(t)) return { tipo: "telefone", chave: `+${t}` };
  }
  return null;
}

const campo = (id: string, valor: string) => `${id}${String(valor.length).padStart(2, "0")}${valor}`;

/** Monta o texto do Pix copia e cola. Lança erro se a chave for inválida. */
export function gerarBrCode(p: DadosPix): string {
  const c = normalizarChave(p.chave);
  if (!c) throw new Error("Chave Pix inválida.");
  const nome = limparTexto(p.nome, 25) || "RECEBEDOR";
  const cidade = limparTexto(p.cidade, 15) || "BRASIL";
  const txid = (p.txid ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***";
  const descricao = p.descricao ? limparTexto(p.descricao, 40) : "";

  let conta = campo("00", "br.gov.bcb.pix") + campo("01", c.chave);
  if (descricao && conta.length + descricao.length + 4 <= 99) conta += campo("02", descricao);

  let corpo =
    campo("00", "01") +
    campo("26", conta) +
    campo("52", "0000") +
    campo("53", "986");
  if (p.valorCentavos && p.valorCentavos > 0) corpo += campo("54", (p.valorCentavos / 100).toFixed(2));
  corpo += campo("58", "BR") + campo("59", nome) + campo("60", cidade) + campo("62", campo("05", txid)) + "6304";
  return corpo + crc16(corpo);
}
