// Gerador de QR Code sem dependências (modo byte, correção de erro M),
// seguindo a norma ISO/IEC 18004. Usado para o Pix copia e cola.
// Saída: matriz de módulos e um caminho SVG pronto para desenhar.

const ECC_POR_BLOCO_M = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
const BLOCOS_M = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];

function modulosBrutos(v: number): number {
  let r = (16 * v + 128) * v + 64;
  if (v >= 2) {
    const n = Math.floor(v / 7) + 2;
    r -= (25 * n - 10) * n - 55;
    if (v >= 7) r -= 36;
  }
  return r;
}

const codewordsDados = (v: number) => Math.floor(modulosBrutos(v) / 8) - ECC_POR_BLOCO_M[v] * BLOCOS_M[v];

function mulGF(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z & 0xff;
}

function divisorRS(grau: number): number[] {
  const r = new Array<number>(grau).fill(0);
  r[grau - 1] = 1;
  let raiz = 1;
  for (let i = 0; i < grau; i++) {
    for (let j = 0; j < r.length; j++) {
      r[j] = mulGF(r[j], raiz);
      if (j + 1 < r.length) r[j] ^= r[j + 1];
    }
    raiz = mulGF(raiz, 0x02);
  }
  return r;
}

function restoRS(dados: number[], divisor: number[]): number[] {
  const r = new Array<number>(divisor.length).fill(0);
  for (const b of dados) {
    const fator = b ^ (r.shift() as number);
    r.push(0);
    divisor.forEach((c, i) => (r[i] ^= mulGF(c, fator)));
  }
  return r;
}

function posicoesAlinhamento(v: number): number[] {
  if (v === 1) return [];
  const n = Math.floor(v / 7) + 2;
  const passo = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2;
  const r = [6];
  for (let p = v * 4 + 10; r.length < n; p -= passo) r.splice(1, 0, p);
  return r;
}

const bit = (x: number, i: number) => ((x >>> i) & 1) !== 0;

export type Qr = { tamanho: number; modulos: boolean[][] };

export function gerarQr(texto: string): Qr {
  const bytes = Array.from(new TextEncoder().encode(texto));
  let v = 1;
  for (; v <= 40; v++) {
    const bits = 4 + (v <= 9 ? 8 : 16) + bytes.length * 8;
    if (bits <= codewordsDados(v) * 8) break;
  }
  if (v > 40) throw new Error("Texto grande demais para um QR Code.");

  // bits de dados
  const bb: number[] = [];
  const poe = (valor: number, n: number) => {
    for (let i = n - 1; i >= 0; i--) bb.push((valor >>> i) & 1);
  };
  poe(0b0100, 4);
  poe(bytes.length, v <= 9 ? 8 : 16);
  bytes.forEach((b) => poe(b, 8));
  const capacidade = codewordsDados(v) * 8;
  poe(0, Math.min(4, capacidade - bb.length));
  poe(0, (8 - (bb.length % 8)) % 8);
  for (let pad = 0xec; bb.length < capacidade; pad ^= 0xec ^ 0x11) poe(pad, 8);
  const dados: number[] = [];
  for (let i = 0; i < bb.length; i += 8) dados.push(bb.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));

  // correção de erro e intercalação
  const nBlocos = BLOCOS_M[v];
  const eccLen = ECC_POR_BLOCO_M[v];
  const brutos = Math.floor(modulosBrutos(v) / 8);
  const curtos = nBlocos - (brutos % nBlocos);
  const lenCurto = Math.floor(brutos / nBlocos);
  const div = divisorRS(eccLen);
  const blocos: number[][] = [];
  for (let i = 0, k = 0; i < nBlocos; i++) {
    const d = dados.slice(k, k + lenCurto - eccLen + (i < curtos ? 0 : 1));
    k += d.length;
    const ecc = restoRS(d, div);
    if (i < curtos) d.push(0);
    blocos.push(d.concat(ecc));
  }
  const final: number[] = [];
  for (let i = 0; i < blocos[0].length; i++)
    blocos.forEach((b, j) => {
      if (i !== lenCurto - eccLen || j >= curtos) final.push(b[i]);
    });

  // padrões fixos
  const tam = v * 4 + 17;
  const mod = Array.from({ length: tam }, () => new Array<boolean>(tam).fill(false));
  const fixo = Array.from({ length: tam }, () => new Array<boolean>(tam).fill(false));
  const fx = (x: number, y: number, escuro: boolean) => {
    mod[y][x] = escuro;
    fixo[y][x] = true;
  };
  for (let i = 0; i < tam; i++) {
    fx(6, i, i % 2 === 0);
    fx(i, 6, i % 2 === 0);
  }
  const localizador = (x: number, y: number) => {
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        const xx = x + dx;
        const yy = y + dy;
        if (xx >= 0 && xx < tam && yy >= 0 && yy < tam) fx(xx, yy, d !== 2 && d !== 4);
      }
  };
  localizador(3, 3);
  localizador(tam - 4, 3);
  localizador(3, tam - 4);
  const al = posicoesAlinhamento(v);
  al.forEach((ax, i) =>
    al.forEach((ay, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) fx(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }),
  );
  const formato = (mascara: number) => {
    const d = (0 << 3) | mascara; // nível M = 00
    let r = d;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412;
    for (let i = 0; i <= 5; i++) fx(8, i, bit(b, i));
    fx(8, 7, bit(b, 6));
    fx(8, 8, bit(b, 7));
    fx(7, 8, bit(b, 8));
    for (let i = 9; i < 15; i++) fx(14 - i, 8, bit(b, i));
    for (let i = 0; i < 8; i++) fx(tam - 1 - i, 8, bit(b, i));
    for (let i = 8; i < 15; i++) fx(8, tam - 15 + i, bit(b, i));
    fx(8, tam - 8, true);
  };
  formato(0);
  if (v >= 7) {
    let r = v;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const b = (v << 12) | r;
    for (let i = 0; i < 18; i++) {
      const a = tam - 11 + (i % 3);
      const c = Math.floor(i / 3);
      fx(a, c, bit(b, i));
      fx(c, a, bit(b, i));
    }
  }

  // dados em zigue-zague
  let i = 0;
  for (let dir = tam - 1; dir >= 1; dir -= 2) {
    if (dir === 6) dir = 5;
    for (let vert = 0; vert < tam; vert++)
      for (let j = 0; j < 2; j++) {
        const x = dir - j;
        const sobe = ((dir + 1) & 2) === 0;
        const y = sobe ? tam - 1 - vert : vert;
        if (!fixo[y][x] && i < final.length * 8) {
          mod[y][x] = bit(final[i >>> 3], 7 - (i & 7));
          i++;
        }
      }
  }

  // escolhe a máscara de menor penalidade
  const inverte = (m: number, x: number, y: number) =>
    [
      (x + y) % 2 === 0,
      y % 2 === 0,
      x % 3 === 0,
      (x + y) % 3 === 0,
      (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
      ((x * y) % 2) + ((x * y) % 3) === 0,
      (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
      (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
    ][m];
  const aplica = (m: number) => {
    for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) if (!fixo[y][x] && inverte(m, x, y)) mod[y][x] = !mod[y][x];
  };
  let melhor = 0;
  let menor = Infinity;
  for (let m = 0; m < 8; m++) {
    aplica(m);
    formato(m);
    const p = penalidade(mod, tam);
    if (p < menor) {
      menor = p;
      melhor = m;
    }
    aplica(m); // desfaz (XOR)
  }
  aplica(melhor);
  formato(melhor);
  return { tamanho: tam, modulos: mod };
}

function penalidade(m: boolean[][], t: number): number {
  let p = 0;
  const linha = (get: (a: number, b: number) => boolean) => {
    for (let a = 0; a < t; a++) {
      let corrida = 1;
      for (let b = 1; b <= t; b++) {
        if (b < t && get(a, b) === get(a, b - 1)) corrida++;
        else {
          if (corrida >= 5) p += corrida - 2;
          corrida = 1;
        }
      }
      // padrão parecido com o localizador: 1011101 com 4 claros de um lado
      for (let b = 0; b + 10 < t; b++) {
        const s = Array.from({ length: 11 }, (_, k) => (get(a, b + k) ? 1 : 0)).join("");
        if (s === "10111010000" || s === "00001011101") p += 40;
      }
    }
  };
  linha((a, b) => m[a][b]);
  linha((a, b) => m[b][a]);
  let escuros = 0;
  for (let y = 0; y < t; y++)
    for (let x = 0; x < t; x++) {
      if (m[y][x]) escuros++;
      if (x + 1 < t && y + 1 < t && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
    }
  const total = t * t;
  p += Math.floor(Math.abs(escuros * 20 - total * 10) / total) * 10;
  return p;
}

/** Caminho SVG (um quadrado por módulo escuro), com margem de 4 módulos. */
export function qrParaSvgPath(qr: Qr): { caminho: string; lado: number } {
  const partes: string[] = [];
  qr.modulos.forEach((linha, y) =>
    linha.forEach((escuro, x) => {
      if (escuro) partes.push(`M${x + 4} ${y + 4}h1v1h-1z`);
    }),
  );
  return { caminho: partes.join(""), lado: qr.tamanho + 8 };
}
