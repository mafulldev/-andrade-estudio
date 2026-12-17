// Escritor de ZIP mínimo (deflate), sem dependências: zlib do Node.
// Nomes em UTF-8 (bit 11), data fixa para o pacote sair igual a cada geração.

import { crc32, deflateRawSync } from "node:zlib";

export type ArquivoZip = { nome: string; dados: Buffer };

const DATA_DOS = ((2026 - 1980) << 9) | (1 << 5) | 1; // 01/01/2026
const HORA_DOS = 0;

export function criarZip(arquivos: ArquivoZip[]): Buffer {
  const partes: Buffer[] = [];
  const central: Buffer[] = [];
  let posicao = 0;
  for (const a of arquivos) {
    const nome = Buffer.from(a.nome.replace(/\\/g, "/"), "utf8");
    const crc = crc32(a.dados) >>> 0;
    const comprimido = deflateRawSync(a.dados, { level: 9 });
    const usarDeflate = comprimido.length < a.dados.length;
    const corpo = usarDeflate ? comprimido : a.dados;
    const metodo = usarDeflate ? 8 : 0;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(metodo, 8);
    local.writeUInt16LE(HORA_DOS, 10);
    local.writeUInt16LE(DATA_DOS, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(corpo.length, 18);
    local.writeUInt32LE(a.dados.length, 22);
    local.writeUInt16LE(nome.length, 26);
    local.writeUInt16LE(0, 28);
    partes.push(local, nome, corpo);

    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(20, 4);
    c.writeUInt16LE(20, 6);
    c.writeUInt16LE(0x0800, 8);
    c.writeUInt16LE(metodo, 10);
    c.writeUInt16LE(HORA_DOS, 12);
    c.writeUInt16LE(DATA_DOS, 14);
    c.writeUInt32LE(crc, 16);
    c.writeUInt32LE(corpo.length, 20);
    c.writeUInt32LE(a.dados.length, 24);
    c.writeUInt16LE(nome.length, 28);
    c.writeUInt32LE(posicao, 42);
    central.push(c, nome);
    posicao += local.length + nome.length + corpo.length;
  }
  const dir = Buffer.concat(central);
  const fim = Buffer.alloc(22);
  fim.writeUInt32LE(0x06054b50, 0);
  fim.writeUInt16LE(arquivos.length, 8);
  fim.writeUInt16LE(arquivos.length, 10);
  fim.writeUInt32LE(dir.length, 12);
  fim.writeUInt32LE(posicao, 16);
  return Buffer.concat([...partes, dir, fim]);
}
