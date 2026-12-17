// Leitor independente para o autoteste: lê de volta um QR gerado por
// lib/pix/qr.ts (formato, máscara, zigue-zague, Reed-Solomon) e devolve
// o texto. Se a correção de erro não fechar, lança erro.

const ECC_M = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
const BLOCOS_M = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];

// tabelas exp/log do GF(256), polinômio 0x11D
const EXP: number[] = [];
const LOG: number[] = new Array(256).fill(0);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x;
  LOG[x] = i;
  x <<= 1;
  if (x & 0x100) x ^= 0x11d;
}
const mul = (a: number, b: number) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

export function lerQr(m: boolean[][]): string {
  const t = m.length;
  const v = (t - 17) / 4;
  // formato pela segunda cópia (perto dos cantos opostos)
  let f = 0;
  for (let i = 0; i < 8; i++) if (m[8][t - 1 - i]) f |= 1 << i;
  for (let i = 8; i < 15; i++) if (m[t - 15 + i][8]) f |= 1 << i;
  f ^= 0x5412;
  const dados5 = f >>> 10;
  let r = dados5;
  for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
  if (((dados5 << 10) | r) !== f) throw new Error("formato inválido");
  if (dados5 >>> 3 !== 0) throw new Error("nível de correção não é M");
  const mascara = dados5 & 7;

  // áreas reservadas
  const res = Array.from({ length: t }, () => new Array<boolean>(t).fill(false));
  const marca = (x0: number, y0: number, w: number, h: number) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (x >= 0 && y >= 0 && x < t && y < t) res[y][x] = true;
  };
  marca(0, 0, 9, 9);
  marca(t - 8, 0, 8, 9);
  marca(0, t - 8, 9, 8);
  marca(6, 0, 1, t);
  marca(0, 6, t, 1);
  if (v >= 2) {
    const n = Math.floor(v / 7) + 2;
    const passo = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2;
    const pos = [6];
    for (let p = t - 7; pos.length < n; p -= passo) pos.splice(1, 0, p);
    for (const a of pos)
      for (const b of pos) {
        if (res[b][a] && !(a === 6 || b === 6)) continue; // sobre localizador
        if ((a === 6 && b === 6) || (a === 6 && b === t - 7) || (a === t - 7 && b === 6)) continue;
        marca(a - 2, b - 2, 5, 5);
      }
  }
  if (v >= 7) {
    marca(t - 11, 0, 3, 6);
    marca(0, t - 11, 6, 3);
  }

  const cond = (x: number, y: number) =>
    [
      (x + y) % 2 === 0, y % 2 === 0, x % 3 === 0, (x + y) % 3 === 0,
      (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, ((x * y) % 2) + ((x * y) % 3) === 0,
      (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
    ][mascara];

  const bits: number[] = [];
  let subindo = true;
  for (let col = t - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let k = 0; k < t; k++) {
      const y = subindo ? t - 1 - k : k;
      for (const x of [col, col - 1]) if (!res[y][x]) bits.push((m[y][x] !== cond(x, y)) ? 1 : 0);
    }
    subindo = !subindo;
  }
  const cw: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) cw.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));

  // desintercala
  const nb = BLOCOS_M[v];
  const ecc = ECC_M[v];
  const total = cw.length;
  const curtos = nb - (total % nb);
  const lenCurto = Math.floor(total / nb);
  const blocos: number[][] = Array.from({ length: nb }, () => []);
  let k = 0;
  for (let i = 0; i < lenCurto - ecc + 1; i++)
    for (let j = 0; j < nb; j++) {
      if (i === lenCurto - ecc && j < curtos) continue;
      blocos[j].push(cw[k++]);
    }
  for (let i = 0; i < ecc; i++) for (let j = 0; j < nb; j++) blocos[j].push(cw[k++]);

  const dados: number[] = [];
  for (const b of blocos) {
    for (let i = 0; i < ecc; i++) {
      let s = 0;
      for (const c of b) s = mul(s, EXP[i]) ^ c;
      if (s !== 0) throw new Error("Reed-Solomon não fecha");
    }
    dados.push(...b.slice(0, b.length - ecc));
  }

  const db = dados.flatMap((b) => Array.from({ length: 8 }, (_, i) => (b >>> (7 - i)) & 1));
  const le = (p: number, n: number) => db.slice(p, p + n).reduce((a, b) => (a << 1) | b, 0);
  if (le(0, 4) !== 0b0100) throw new Error("modo não é byte");
  const nbits = v <= 9 ? 8 : 16;
  const len = le(4, nbits);
  const bytes = Array.from({ length: len }, (_, i) => le(4 + nbits + i * 8, 8));
  return new TextDecoder().decode(new Uint8Array(bytes));
}
