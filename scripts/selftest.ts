// Self-test do estúdio. Rodar com: npm run selftest
// Parte 1: motor de avaliação, quatro cenários com resultados travados.
// Parte 2: verificações ESTÁTICAS da casa (doutrina de motion, eases,
// cores OKLCH, travessão, honestidade das specs). Qualquer FAIL bloqueia.

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { avaliar, type Respostas } from "../lib/motor";
import { CONCEITOS } from "../lib/conceitos";
import { analisarHtml, ipBloqueado, normalizarUrl, prioridades } from "../lib/raiox/analisar";
import { ESTUDOS } from "../lib/estudos";
import { PRODUTOS, formatarPreco } from "../lib/loja";
import { PERFIS_DEMO, validarPerfil } from "../lib/atendente/perfis";
import { responderPorRegras } from "../lib/atendente/ia";
import { statusPorAssinatura } from "../lib/atendente/assinatura";
import { crc16, gerarBrCode, normalizarChave } from "../lib/pix/brcode";
import { gerarQr } from "../lib/pix/qr";
import { lerQr } from "./qrVerifica";
import { entrada, numeroOrcamento, reaisParaCentavos, total } from "../lib/orcamento/calculo";
import { diaMais, tokenValido, validarDocumento, validarPerfilConta } from "../lib/orcamento/validar";
import { comemoracoes, pascoa, vagasDoMes } from "../lib/posts/datas";
import { hashtagsBase, validarPerfilPosts } from "../lib/posts/perfil";
import { gerarPorRegras } from "../lib/posts/regras";
import { linkAvaliacao } from "../lib/avalia/link";
import { criarTokenDownload, lerTokenDownload } from "../lib/entregaTemplate";
import { aplicarEdicao, mesPermitido, podeGerar, quantidadePermitida } from "../lib/posts/plano";
import { notaValida, resumir, slugAvaliaValido, sugerirSlug, validarPerfilAvalia, validarRecado } from "../lib/avalia/validar";
import { codigoInstalacao, emailValido, normalizarDominios, slugValido } from "../lib/atendente/validar";
import { NEGOCIOS } from "../lib/negocios";
import { SETORES } from "../lib/setores";

let falhas = 0;

function cenario(
  letra: string,
  descricao: string,
  respostas: Respostas,
  esperado: {
    caminho: string;
    categoria?: string;
    faixaMin: number;
    faixaMax: number;
    prazoEstimado?: string;
  },
) {
  const r = avaliar(respostas);
  const erros: string[] = [];

  if (r.caminho !== esperado.caminho)
    erros.push(`caminho: esperado ${esperado.caminho}, obtido ${r.caminho}`);
  if (esperado.categoria && r.categoria !== esperado.categoria)
    erros.push(
      `categoria: esperado ${esperado.categoria}, obtido ${r.categoria}`,
    );
  if (r.faixaMin !== esperado.faixaMin)
    erros.push(`faixaMin: esperado ${esperado.faixaMin}, obtido ${r.faixaMin}`);
  if (r.faixaMax !== esperado.faixaMax)
    erros.push(`faixaMax: esperado ${esperado.faixaMax}, obtido ${r.faixaMax}`);
  if (esperado.prazoEstimado && r.prazoEstimado !== esperado.prazoEstimado)
    erros.push(
      `prazo: esperado "${esperado.prazoEstimado}", obtido "${r.prazoEstimado}"`,
    );

  if (erros.length === 0) {
    console.log(`[PASS] Cenário ${letra}: ${descricao}`);
  } else {
    falhas += 1;
    console.log(`[FAIL] Cenário ${letra}: ${descricao}`);
    for (const e of erros) console.log(`       ${e}`);
  }
}

const A: Respostas = {
  segmento: "advocacia",
  objetivo: "contatos",
  func: ["blogSeo"],
  prazo: "urgente",
  invest: "ate2500",
};
cenario("A", "advocacia, contatos, [blogSeo], urgente, até 2.500", A, {
  caminho: "pronto",
  // base pronto 990 a 2.400 (preços da Loja, 16/12) + blogSeo 600 a 1.500
  faixaMin: 1600,
  faixaMax: 3900,
  prazoEstimado: "até 1 dia útil",
});

const B: Respostas = {
  segmento: "loja",
  objetivo: "vender",
  func: ["pagamentos", "blogSeo"],
  prazo: "flexivel",
  invest: "verEstimativa",
};
cenario("B", "loja online, vender, [pagamentos, blogSeo], flexível", B, {
  caminho: "sobmedida",
  categoria: "ecommerce",
  faixaMin: 7100,
  faixaMax: 15500,
});

const C: Respostas = {
  segmento: "startup",
  objetivo: "sistema",
  func: ["admin", "integracoes"],
  prazo: "urgente",
  invest: "verEstimativa",
};
cenario("C", "startup, sistema, [admin, integracoes], urgente", C, {
  caminho: "sobmedida",
  categoria: "sistema",
  faixaMin: 12400,
  faixaMax: 40250,
});

// D: serialização e parse do payload do cenário B idênticos, e o motor
// produz o mesmo resultado sobre o payload reidratado.
{
  const serializado = JSON.stringify(B);
  const reidratado = JSON.parse(serializado) as Respostas;
  const identico =
    JSON.stringify(reidratado) === serializado &&
    JSON.stringify(avaliar(reidratado)) === JSON.stringify(avaliar(B));
  if (identico) {
    console.log(
      "[PASS] Cenário D: serialização e parse do payload B idênticos",
    );
  } else {
    falhas += 1;
    console.log(
      "[FAIL] Cenário D: payload B divergiu após serializar e parsear",
    );
  }
}

if (falhas > 0) {
  console.log(`\n${falhas} cenário(s) em FAIL. Nada é entregue com FAIL.`);
  process.exit(1);
}
console.log("\nSelf-test completo: 4 de 4 em PASS.");

// ---------------------------------------------------------------------------
// Parte 2 · Verificações estáticas da casa. Cada uma protege uma regra que
// já foi quebrada (ou quase) em alguma missão; a evidência é o próprio fonte.

const RAIZ = join(__dirname, "..");
const IGNORAR = new Set(["node_modules", ".next", "public", ".git", "pacotes"]);

function listar(dir: string, exts: string[]): string[] {
  const saida: string[] = [];
  for (const nome of readdirSync(dir)) {
    if (IGNORAR.has(nome)) continue;
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) {
      saida.push(...listar(caminho, exts));
    } else if (exts.some((e) => nome.endsWith(e))) {
      saida.push(caminho);
    }
  }
  return saida;
}

const fontes = listar(RAIZ, [".ts", ".tsx"]).filter(
  (f) => !f.includes("selftest"),
);
const estilos = listar(RAIZ, [".css"]);
const ler = (f: string) => readFileSync(f, "utf8");
const rel = (f: string) => f.slice(RAIZ.length + 1).replace(/\\/g, "/");

let falhasEstaticas = 0;
function checa(nome: string, problemas: string[]) {
  if (problemas.length === 0) {
    console.log(`[PASS] ${nome}`);
  } else {
    falhasEstaticas += 1;
    console.log(`[FAIL] ${nome}`);
    for (const p of problemas.slice(0, 6)) console.log(`       ${p}`);
  }
}

console.log("\nVerificações estáticas da casa:");

// E1 · Lenis: o provider é o único dono do loop (autoRaf desligado)
{
  const provider = ler(join(RAIZ, "components", "ScrollSceneProvider.tsx"));
  const problemas: string[] = [];
  if (!provider.includes("autoRaf: false"))
    problemas.push("autoRaf: false ausente");
  if (!provider.includes("syncTouch: false"))
    problemas.push("syncTouch: false ausente");
  checa("Lenis com autoRaf e syncTouch desligados no provider", problemas);
}

// E2 · Registro GSAP: Morph e MotionPath dentro, Wiggle e Bounce banidos
// (a doutrina em comentário CITA os banidos; o que conta é import real)
{
  const problemas: string[] = [];
  for (const f of fontes) {
    if (/from\s+["']gsap\/Custom(Wiggle|Bounce)["']/.test(ler(f)))
      problemas.push(`${rel(f)}: importa CustomWiggle/CustomBounce`);
  }
  const registro = ler(join(RAIZ, "lib", "motion", "registro.ts"));
  if (!registro.includes("MorphSVGPlugin"))
    problemas.push("MorphSVGPlugin ausente");
  if (!registro.includes("MotionPathPlugin"))
    problemas.push("MotionPathPlugin ausente");
  checa("Registro GSAP sem Wiggle/Bounce e com Morph/MotionPath", problemas);
}

// E3 · Motion só via m.* de "motion/react"; framer-motion banido
{
  const problemas: string[] = [];
  for (const f of fontes) {
    const t = ler(f);
    if (/from\s+["']framer-motion["']/.test(t))
      problemas.push(`${rel(f)}: import de framer-motion`);
    const importMotion = t.match(
      /import\s*{([^}]*)}\s*from\s*["']motion\/react["']/,
    );
    if (importMotion) {
      const nomes = importMotion[1]
        .split(",")
        .map((n) => n.trim().split(/\s+as\s+/)[0]);
      const proibidos = nomes.filter((n) =>
        ["motion", "useScroll", "useAnimationFrame", "useSpring"].includes(n),
      );
      if (proibidos.length)
        problemas.push(
          `${rel(f)}: importa ${proibidos.join(", ")} de motion/react`,
        );
    }
  }
  checa("Motion apenas via m.*, sem framer-motion nem useScroll", problemas);
}

// E4 · Eases GSAP: só "andrade", "cortina" ou "none" no estúdio
// (as demos têm identidades próprias por contrato e ficam de fora)
{
  const problemas: string[] = [];
  for (const f of fontes) {
    if (rel(f).includes("demos/")) continue;
    const t = ler(f);
    for (const m of t.matchAll(/ease:\s*"([^"]+)"/g)) {
      if (!["andrade", "cortina", "none"].includes(m[1]))
        problemas.push(`${rel(f)}: ease "${m[1]}"`);
    }
  }
  checa(
    'Eases GSAP do estúdio restritas a "andrade", "cortina" e "none"',
    problemas,
  );
}

// E5 · Travessão: proibido fora de comentário de código
{
  const problemas: string[] = [];
  for (const f of fontes) {
    const linhas = ler(f).split("\n");
    linhas.forEach((linha, i) => {
      if (!linha.includes("—")) return;
      const semComentario = linha.split("//")[0];
      if (
        semComentario.includes("—") &&
        !/\/\*|\*\/|^\s*\*/.test(semComentario)
      )
        problemas.push(`${rel(f)}:${i + 1}`);
    });
  }
  checa("Travessão ausente de texto visível", problemas);
}

// E6 · Cores: hex/rgb/hsl banidos de todo CSS (OKLCH only)
{
  const problemas: string[] = [];
  for (const f of estilos) {
    const linhas = ler(f).split("\n");
    linhas.forEach((linha, i) => {
      if (/#[0-9a-fA-F]{3,8}\b/.test(linha) || /\b(rgba?|hsla?)\(/.test(linha))
        problemas.push(`${rel(f)}:${i + 1}: ${linha.trim().slice(0, 60)}`);
    });
  }
  checa("CSS sem hex, rgb ou hsl (OKLCH only)", problemas);
}

// E7 · Ficha técnica: toda spec publicável carrega a data da medição
{
  const specs = ler(join(RAIZ, "lib", "specs.ts"));
  // só entradas reais (string literal), não a definição do tipo
  const rotulos = (specs.match(/rotulo:\s*"/g) || []).length;
  const medidas = (specs.match(/medidoEm:\s*"/g) || []).length;
  checa(
    "Specs da ficha técnica todas com medidoEm",
    rotulos === medidas && rotulos > 0
      ? []
      : [`${rotulos} rótulos vs ${medidas} medições datadas`],
  );
}

// E8 · Springs do Motion: sempre sem bounce
{
  const problemas: string[] = [];
  for (const f of fontes) {
    const t = ler(f);
    for (const m of t.matchAll(/type:\s*"spring"[^}]*/g)) {
      if (!m[0].includes("bounce: 0"))
        problemas.push(`${rel(f)}: spring sem bounce: 0`);
    }
  }
  checa("Springs do Motion sempre com bounce zero", problemas);
}

// E9 · Galeria de conceitos: todo card aponta para arquivo que existe
// (protege contra slug sem site publicado e thumbnail local quebrada;
// a fonte do array é lib/conceitos.ts, compartilhada com /conceitos/[slug])
{
  const problemas: string[] = [];
  const galeria = ler(join(RAIZ, "lib", "conceitos.ts"));
  const slugs = [...galeria.matchAll(/slug:\s*"([^"]+)"/g)].map((m) => m[1]);
  if (slugs.length === 0) problemas.push("nenhum slug encontrado na galeria");
  for (const s of slugs) {
    if (!existsSync(join(RAIZ, "public", "trabalhos", s, "index.html")))
      problemas.push(`slug "${s}" sem public/trabalhos/${s}/index.html`);
  }
  for (const m of galeria.matchAll(/img:\s*"(\/[^"]+)"/g)) {
    if (!existsSync(join(RAIZ, "public", m[1])))
      problemas.push(`img local ausente: ${m[1]}`);
  }
  checa("Galeria de conceitos aponta para arquivos existentes", problemas);
}

// E9b · Negócios locais: todo site, página extra e foto do card existe
// (a fonte é lib/negocios.ts, a mesma da página /negocios-locais)
{
  const problemas: string[] = [];
  const fonte = ler(join(RAIZ, "lib", "negocios.ts"));
  const slugs = [...fonte.matchAll(/slug:\s*"([^"]+)"/g)].map((m) => m[1]);
  if (slugs.length !== 5) problemas.push(`esperados 5 negócios, achei ${slugs.length}`);
  for (const s of slugs) {
    if (!existsSync(join(RAIZ, "public", "trabalhos", s, "index.html")))
      problemas.push(`negócio "${s}" sem public/trabalhos/${s}/index.html`);
  }
  for (const m of fonte.matchAll(/img:\s*"(\/[^"]+)"/g)) {
    if (!existsSync(join(RAIZ, "public", m[1])))
      problemas.push(`foto ausente: ${m[1]}`);
  }
  const blocos = fonte.split(/slug:\s*"/).slice(1);
  for (const b of blocos) {
    const slug = b.slice(0, b.indexOf('"'));
    for (const m of b.matchAll(/arquivo:\s*"([^"]+)"/g)) {
      if (!existsSync(join(RAIZ, "public", "trabalhos", slug, m[1])))
        problemas.push(`página extra ausente: ${slug}/${m[1]}`);
    }
  }
  checa("Negócios locais apontam para arquivos existentes", problemas);
}

// E9b2 · Sistemas por setor: todo site, página extra e imagem do card existe
// (a fonte é lib/setores.ts, a mesma da seção #sistemas-setor do portfólio)
{
  const problemas: string[] = [];
  if (SETORES.length < 1) problemas.push("nenhum sistema por setor");
  const vistos = new Set<string>(NEGOCIOS.map((n) => n.slug));
  for (const n of SETORES) {
    if (vistos.has(n.slug)) problemas.push(`slug repetido: ${n.slug}`);
    vistos.add(n.slug);
    const base = join(RAIZ, "public", "trabalhos", n.slug);
    if (!existsSync(join(base, "index.html")))
      problemas.push(`setor "${n.slug}" sem public/trabalhos/${n.slug}/index.html`);
    if (!existsSync(join(RAIZ, "public", n.img))) problemas.push(`imagem ausente: ${n.img}`);
    // um extra pode abrir já num estado da demo (portal.html#CODIGO, ficha.html?l=en): confere o arquivo sem "#" ou "?"
    const arquivoDe = (a: string) => a.split(/[#?]/)[0];
    for (const e of n.extras)
      if (!existsSync(join(base, arquivoDe(e.arquivo))))
        problemas.push(`página extra ausente: ${n.slug}/${e.arquivo}`);
    for (const arq of ["index.html", ...n.extras.map((e) => arquivoDe(e.arquivo))]) {
      const p = join(base, arq);
      if (existsSync(p) && !/<meta name="robots" content="noindex/.test(ler(p)))
        problemas.push(`demo sem noindex: ${n.slug}/${arq}`);
    }
  }
  checa("Sistemas por setor apontam para arquivos existentes", problemas);
}

// E9d · Loja: slugs únicos, preços positivos, demos e fotos existentes, e
// formatação de preço em reais
{
  const problemas: string[] = [];
  const vistos = new Set<string>();
  for (const p of PRODUTOS) {
    if (vistos.has(p.slug)) problemas.push(`slug repetido: ${p.slug}`);
    vistos.add(p.slug);
    if (!Number.isInteger(p.precoCentavos) || p.precoCentavos <= 0)
      problemas.push(`preço inválido: ${p.slug}`);
    if (p.img && !existsSync(join(RAIZ, "public", p.img)))
      problemas.push(`foto ausente: ${p.img}`);
    // assinaturas: a página do produto é a demonstração ao vivo
    if (p.disponivel && !p.demo && !(p.acao === "assinar" && p.pagina)) problemas.push(`produto à venda sem demo: ${p.slug}`);
    if (p.demo?.startsWith("/trabalhos/") && !existsSync(join(RAIZ, "public", p.demo)))
      problemas.push(`demo ausente: ${p.demo}`);
    if (p.demo?.startsWith("/demos/") && !existsSync(join(RAIZ, "app", p.demo, "page.tsx")))
      problemas.push(`demo ausente: ${p.demo}`);
  }
  if (PRODUTOS.filter((p) => p.disponivel).length < 10)
    problemas.push("menos de 10 produtos à venda");
  const brasa = PRODUTOS.find((p) => p.slug === "brasa");
  if (!brasa || formatarPreco(brasa).replace(/\s/g, " ") !== "R$ 990")
    problemas.push(`preço formatado errado: ${brasa ? formatarPreco(brasa) : "sem brasa"}`);
  checa("Loja: catálogo coerente e arquivos existentes", problemas);
}

// E9e · Atendente: perfis de demo batem com os negócios do portfólio, o modo
// de regras responde preço e horário com dados do perfil, captura contato só
// quando o cliente escreve um, e perfil sem o essencial é recusado.
{
  const problemas: string[] = [];
  for (const d of PERFIS_DEMO) {
    if (!NEGOCIOS.some((n) => n.slug === d.slug)) problemas.push(`perfil sem negócio: ${d.slug}`);
    const preco = responderPorRegras(d, [{ papel: "cliente", texto: "Quanto custa?" }]);
    if (!preco.resposta.includes("R$")) problemas.push(`${d.slug}: preço sem R$`);
    const hora = responderPorRegras(d, [{ papel: "cliente", texto: "Qual o horário?" }]);
    if (!hora.resposta.includes(d.horarios.slice(0, 10))) problemas.push(`${d.slug}: horário errado`);
    if (preco.contato) problemas.push(`${d.slug}: contato inventado`);
  }
  const lead = responderPorRegras(PERFIS_DEMO[0], [
    { papel: "cliente", texto: "Quero marcar corte" },
    { papel: "atendente", texto: "Claro" },
    { papel: "cliente", texto: "Me chamo Ana, (19) 99999-0000" },
  ]);
  if (lead.contato?.contato !== "(19) 99999-0000" || lead.contato.nome !== "Ana")
    problemas.push("contato não capturado");
  if (validarPerfil({ nome: "X" }) !== null) problemas.push("perfil incompleto aceito");
  if (validarPerfil({ nome: "Salão", servicos: "Escova R$ 60" }) === null) problemas.push("perfil mínimo recusado");
  const doms = normalizarDominios("https://www.Salao.com.br/contato, outro.com");
  if (JSON.stringify(doms) !== JSON.stringify(["salao.com.br", "outro.com"])) problemas.push(`domínios: ${JSON.stringify(doms)}`);
  if (normalizarDominios("javascript:alert(1)") !== null) problemas.push("domínio perigoso aceito");
  if (normalizarDominios("a.com b.com c.com d.com e.com f.com") !== null) problemas.push("mais de 5 domínios aceitos");
  if (!slugValido("salao-lirio") || slugValido("Salão!") || slugValido("ab")) problemas.push("slug mal validado");
  if (!emailValido("dono@salao.com.br") || emailValido("sem-arroba")) problemas.push("e-mail mal validado");
  if (codigoInstalacao("salao-lirio", "https://x.dev") !== '<script src="https://x.dev/atendente.js" data-negocio="salao-lirio" async></script>')
    problemas.push("código de instalação errado");
  const mapa = { authorized: "ativo", paused: "pausado", cancelled: "cancelado", pending: null } as const;
  for (const [mp, esperado] of Object.entries(mapa))
    if (statusPorAssinatura(mp) !== esperado) problemas.push(`assinatura ${mp} -> ${statusPorAssinatura(mp)}`);
  checa("Atendente: perfis, respostas por regras e captura de contato", problemas);
}

// E9f · Pix: BR Code (EMV + CRC16) e QR Code lido de volta por leitor independente
{
  const problemas: string[] = [];
  if (crc16("123456789") !== "29B1") problemas.push(`crc16 = ${crc16("123456789")}`);
  const chaves: [string, string | null][] = [
    ["(19) 99999-0000", "+5519999990000"],
    ["111.444.777-35", "11144477735"],
    ["111.444.777-36", null],
    ["11.222.333/0001-81", "11222333000181"],
    ["Dono@Salao.com.br", "dono@salao.com.br"],
    ["123", null],
  ];
  for (const [bruta, esperada] of chaves)
    if ((normalizarChave(bruta)?.chave ?? null) !== esperada) problemas.push(`chave ${bruta}`);
  const pix = gerarBrCode({ chave: "x@y.com", nome: "João Elétrica", cidade: "Sumaré", valorCentavos: 15000, txid: "ORC-0001" });
  if (pix !== "00020126290014br.gov.bcb.pix0107x@y.com5204000053039865406150.005802BR5913Joao Eletrica6006Sumare62110507ORC000163040AA8")
    problemas.push(`brcode: ${pix}`);
  if (crc16(pix.slice(0, -4)) !== pix.slice(-4)) problemas.push("crc do brcode");
  for (const t of ["Oi", pix, "Ç".repeat(150), "x".repeat(600)]) {
    try {
      if (lerQr(gerarQr(t).modulos) !== t) problemas.push(`qr ${t.slice(0, 10)} lido diferente`);
    } catch (e) {
      problemas.push(`qr ${t.slice(0, 10)}: ${(e as Error).message}`);
    }
  }
  const reais: [string, number | null][] = [["1.250,50", 125050], ["1250.5", 125050], ["R$ 80", 8000], ["1.000", 100000], ["0,1", 10], ["abc", null], ["1,234", null]];
  for (const [t, c] of reais) if (reaisParaCentavos(t) !== c) problemas.push(`reais ${t} -> ${reaisParaCentavos(t)}`);
  const itens = [{ descricao: "a", quantidade: 3, unitarioCentavos: 3333 }, { descricao: "b", quantidade: 1.5, unitarioCentavos: 1001 }];
  if (total(itens) !== 9999 + 1502) problemas.push(`total ${total(itens)}`);
  if (total(itens, 99999999) !== 0) problemas.push("desconto maior que o total");
  if (entrada(10001, 50) !== 5001 || entrada(10000, 150) !== 10000) problemas.push("entrada");
  if (!/^ORC-2612-[0-9A-F]{4}$/.test(numeroOrcamento(new Date(2026, 11, 16), 0.5))) problemas.push("número do orçamento");
  const docOk = validarDocumento({ itens: [{ descricao: "Visita", quantidade: 2, unitarioCentavos: 9000 }], desconto_centavos: 1000, cobrar_percentual: 50, validade_dias: 7 });
  if ("erro" in docOk || docOk.total_centavos !== 17000) problemas.push(`documento válido: ${JSON.stringify(docOk)}`);
  const ruins: unknown[] = [
    { itens: [] },
    { itens: [{ descricao: "", quantidade: 1, unitarioCentavos: 1 }] },
    { itens: [{ descricao: "a", quantidade: 0, unitarioCentavos: 1 }] },
    { itens: [{ descricao: "a", quantidade: 1, unitarioCentavos: 1.5 }] },
    { itens: [{ descricao: "a", quantidade: 1, unitarioCentavos: 100 }], cobrar_percentual: 70 },
    { itens: [{ descricao: "a", quantidade: 1, unitarioCentavos: 100 }], desconto_centavos: 100 },
    { itens: [{ descricao: "a", quantidade: 1, unitarioCentavos: 100 }], validade_dias: 400 },
  ];
  ruins.forEach((r, i) => { if (!("erro" in validarDocumento(r))) problemas.push(`documento ruim ${i} aceito`); });
  const perfil = validarPerfilConta({ nome: "João Elétrica", chave_pix: "111.444.777-35", whatsapp: "(19) 99999-0000" });
  if ("erro" in perfil || perfil.chave_pix !== "11144477735" || perfil.whatsapp !== "19999990000") problemas.push(`perfil: ${JSON.stringify(perfil)}`);
  if (!("erro" in validarPerfilConta({ nome: "Jo", chave_pix: "123" }))) problemas.push("chave ruim aceita no perfil");
  if (!tokenValido("a".repeat(32)) || tokenValido("curto") || tokenValido("../../etc/passwd/xxxxxxxxxxxxxx")) problemas.push("token mal validado");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(diaMais(2))) problemas.push("diaMais");
  checa("Pix e orçamento: código, QR legível e cálculos", problemas);

  // Estúdio de Posts: datas comemorativas, vagas do mês e modelos sem IA.
  const pp: string[] = [];
  if (pascoa(2026).toDateString() !== new Date(2026, 3, 5).toDateString()) pp.push("Páscoa 2026");
  if (pascoa(2027).toDateString() !== new Date(2027, 2, 28).toDateString()) pp.push("Páscoa 2027");
  if (!comemoracoes(2026, 5).some((c) => c.nome === "Dia das Mães" && c.dia === 10)) pp.push("Dia das Mães 2026");
  if (!comemoracoes(2026, 8).some((c) => c.nome === "Dia dos Pais" && c.dia === 9)) pp.push("Dia dos Pais 2026");
  if (!comemoracoes(2026, 11).some((c) => c.nome === "Black Friday" && c.dia === 27)) pp.push("Black Friday 2026");
  if (!comemoracoes(2027, 2).some((c) => c.nome === "Carnaval" && c.dia === 9)) pp.push("Carnaval 2027");
  const v12 = vagasDoMes("2026-05", 12);
  if (v12.length !== 12 || new Set(v12.map((v) => v.data)).size !== 12) pp.push(`vagas maio: ${v12.length}`);
  if (!v12.some((v) => v.comemoracao === "Dia das Mães" && v.data === "2026-05-09")) pp.push("véspera do Dia das Mães");
  const vFim = vagasDoMes("2026-12", 8, 17);
  if (vFim.some((v) => v.data < "2026-12-17") || !vFim.length) pp.push("dia mínimo ignorado");
  const perfilP = validarPerfilPosts({ nome: "Doceria Alva", segmento: "Doceria", cidade: "Sumaré, SP", produtos: "Bolo\nTorta", tom: "x", objetivo: "agendar" });
  if (!perfilP || perfilP.tom !== "descontraido" || perfilP.objetivo !== "agendar") pp.push("perfil de posts");
  if (validarPerfilPosts({ nome: "A", segmento: "Doceria" })) pp.push("perfil curto aceito");
  if (perfilP) {
    const tags = hashtagsBase(perfilP);
    if (!tags.includes("#doceriasumare") || tags.some((t) => /[^#a-z0-9]/.test(t))) pp.push(`hashtags: ${tags.join(" ")}`);
    const gerados = gerarPorRegras(perfilP, vagasDoMes("2026-05", 8));
    if (gerados.length !== 8 || gerados.some((g) => !g.legenda || /\u2014/.test(g.legenda + g.tema + g.chamada))) pp.push("modelos sem IA");
    if (gerados.some((g) => /R\$|%|desconto|promo/i.test(g.legenda))) pp.push("modelo inventou preço ou promoção");
  }
  checa("Estúdio de Posts: datas, vagas e modelos sem IA", pp);

  // Avalia Aqui: só links de avaliação do Google viram QR.
  const av: string[] = [];
  const bons = [
    "https://g.page/r/CabcDEF123/review",
    "g.page/r/CabcDEF123/review",
    "https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4",
    "ChIJN1t_tDeuEmsRUsoyG83frY4",
    "https://maps.app.goo.gl/AbC123xyz",
    "https://www.google.com/maps/place/Barbearia/@-22.8,-47.2,17z",
  ];
  bons.forEach((b) => { const r = linkAvaliacao(b); if (!r || !r.startsWith("https://")) av.push(`recusou bom: ${b}`); });
  const linksRuins = ["", "https://evil.com/g.page", "javascript:alert(1)", "https://google.com.evil.com/maps", "https://www.google.com/", "https://search.google.com/search?q=x", "http://exemplo.com", "https://goo.gl/xyz"];
  linksRuins.forEach((r) => { if (linkAvaliacao(r)) av.push(`aceitou ruim: ${r}`); });
  if (linkAvaliacao("ChIJN1t_tDeuEmsRUsoyG83frY4") !== "https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4") av.push("place id");
  if (sugerirSlug("Barbearia Risco!") !== "barbearia-risco" || sugerirSlug("Ção  Pão") !== "cao-pao") av.push("sugerirSlug");
  if (!slugAvaliaValido("barbearia-risco") || slugAvaliaValido("-x") || slugAvaliaValido("ab") || slugAvaliaValido("a--b") || slugAvaliaValido("admin") || slugAvaliaValido("Maiuscula")) av.push("slugAvaliaValido");
  const pfOk = validarPerfilAvalia({ nome: "Barbearia Risco", slug: "barbearia-risco", link_google: "g.page/r/abc123/review" });
  if ("erro" in pfOk || pfOk.link_google !== "https://g.page/r/abc123/review") av.push(`perfil: ${JSON.stringify(pfOk)}`);
  if (!("erro" in validarPerfilAvalia({ nome: "Barbearia", slug: "barbearia", link_google: "https://evil.com" }))) av.push("perfil com link ruim aceito");
  if (!("erro" in validarRecado({ recado: "  " })) || "erro" in validarRecado({ recado: "Demorou", contato: "" })) av.push("validarRecado");
  if (notaValida(0) || notaValida(6) || notaValida(2.5) || notaValida("5") || !notaValida(5)) av.push("notaValida");
  const rs = resumir([{ nota: 5, foi_ao_google: true, recado: null }, { nota: 2, foi_ao_google: false, recado: "x" }, { nota: 4, foi_ao_google: true, recado: null }]);
  if (rs.total !== 3 || rs.media !== 3.7 || rs.google !== 2 || rs.recados !== 1 || rs.porNota.join() !== "0,1,0,1,1") av.push(`resumir: ${JSON.stringify(rs)}`);
  checa("Avalia Aqui: link de avaliação do Google", av);

  // Entrega de templates: link assinado que expira e não aceita adulteração.
  const dl: string[] = [];
  const segredoAntes = process.env.DOWNLOAD_SECRET;
  process.env.DOWNLOAD_SECRET = "teste-".padEnd(40, "x");
  const pedido = "0f8fad5b-d9cb-469f-a165-70867728950e";
  const tk = criarTokenDownload("template-brasa", pedido, 0);
  const tkAgora = criarTokenDownload("template-brasa", pedido);
  if (!tk || !tkAgora) dl.push("token não gerado");
  else {
    const ok = lerTokenDownload(tkAgora);
    if (!ok.ok || ok.dados.slug !== "template-brasa" || ok.dados.pedido !== pedido) dl.push("token válido recusado");
    if (lerTokenDownload(tk).ok || (lerTokenDownload(tk) as { motivo?: string }).motivo !== "expirado") dl.push("token vencido aceito");
    const [parte, assinatura] = tkAgora.split(".");
    const trocado = Buffer.from(Buffer.from(parte, "base64url").toString("utf8").replace("template-brasa", "template-solar")).toString("base64url");
    if (lerTokenDownload(`${trocado}.${assinatura}`).ok) dl.push("produto trocado aceito");
    if (lerTokenDownload(`${parte}.${assinatura.slice(0, -2)}xx`).ok) dl.push("assinatura falsa aceita");
    process.env.DOWNLOAD_SECRET = "outra-".padEnd(40, "y");
    if (lerTokenDownload(tkAgora).ok) dl.push("token de outra chave aceito");
  }
  if (criarTokenDownload("brasa", pedido) || criarTokenDownload("template-brasa", "nao-uuid") || criarTokenDownload("atendente-ia", pedido)) dl.push("token para produto ou pedido inválido");
  if (segredoAntes === undefined) delete process.env.DOWNLOAD_SECRET;
  else process.env.DOWNLOAD_SECRET = segredoAntes;
  checa("Loja: link de download dos templates", dl);

  // Estúdio de Posts, plano mensal: limites e edição.
  const plano: string[] = [];
  if (quantidadePermitida("teste", 12) !== 12 || quantidadePermitida("teste", 16) !== null || quantidadePermitida("ativo", 20) !== 20 || quantidadePermitida("ativo", 7) !== null || quantidadePermitida("pausado", 8) !== null) plano.push("quantidadePermitida");
  if (!podeGerar("teste", 0, 0).ok || podeGerar("teste", 1, 0).ok || !podeGerar("ativo", 50, 3).ok || podeGerar("ativo", 4, 4).ok || podeGerar("pausado", 0, 0).ok || podeGerar("cancelado", 0, 0).ok) plano.push("podeGerar");
  const ref = new Date(2026, 11, 17);
  if (!mesPermitido("2026-12", ref) || !mesPermitido("2027-02", ref) || mesPermitido("2027-03", ref) || mesPermitido("2026-11", ref) || mesPermitido("2026-13", ref)) plano.push("mesPermitido");
  const base = { data: "2026-12-24", diaSemana: "quinta", comemoracao: "Natal", formato: "Feed" as const, tema: "Véspera", legenda: "Feliz Natal!", hashtags: ["#natal"], chamada: "Peça já.", ideiaImagem: "Mesa posta" };
  const ed = aplicarEdicao(base, { legenda: "  Nova legenda  ", hashtags: ["natal", "#Natal", "##ceia!!", "x", "ok"], formato: "Reels", postado: true, data: "2030-01-01" });
  if ("erro" in ed || ed.legenda !== "Nova legenda" || ed.data !== "2026-12-24" || ed.formato !== "Reels" || !ed.postado || ed.hashtags.join(" ") !== "#natal #Natal #ceia #ok") plano.push(`aplicarEdicao: ${JSON.stringify(ed)}`);
  if (!("erro" in aplicarEdicao(base, { legenda: " " }))) plano.push("legenda vazia aceita");
  const fmt = aplicarEdicao(base, { legenda: "ok ok", formato: "TikTok" });
  if ("erro" in fmt || fmt.formato !== "Feed" || fmt.postado) plano.push("formato inválido aceito");
  checa("Estúdio de Posts: limites e edição do plano mensal", plano);
}

// E9c · Raio-X: bloqueio de endereços internos (SSRF), validação de
// endereço e notas coerentes para um site bom e um site ruim
{
  const problemas: string[] = [];
  const bloqueados = ["127.0.0.1", "10.0.0.5", "192.168.1.1", "172.20.0.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"];
  const publicos = ["8.8.8.8", "200.147.67.142", "2606:4700::6810:84e5"];
  for (const ip of bloqueados) if (!ipBloqueado(ip)) problemas.push(`IP interno liberado: ${ip}`);
  for (const ip of publicos) if (ipBloqueado(ip)) problemas.push(`IP público bloqueado: ${ip}`);
  for (const ruim of ["", "javascript:alert(1)", "ftp://x.com", "http://localhost", "http://user:senha@site.com", "http://site.com:8080", "intranet"]) {
    try { normalizarUrl(ruim); problemas.push(`endereço aceito indevidamente: "${ruim}"`); } catch { /* esperado */ }
  }
  if (normalizarUrl("padaria.com.br").toString() !== "https://padaria.com.br/")
    problemas.push("endereço sem https não ganhou https://");

  const bom = `<html lang="pt-BR"><head><title>Padaria Trigo em Sumaré | Pães de fermentação natural</title>
<meta name="description" content="Pães de fermentação natural assados todo dia em Sumaré. Encomende pelo WhatsApp e retire no balcão.">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta property="og:title" content="Padaria Trigo"><meta property="og:image" content="https://x.com/a.jpg">
<link rel="canonical" href="https://trigo.com.br/"><link rel="icon" href="/favicon.ico">
<script type="application/ld+json">{"@type":"Bakery","name":"Trigo"}</script><script src="https://www.googletagmanager.com/gtag/js"></script></head>
<body><h1>Padaria Trigo</h1><img src="a.webp" alt="pão"><a href="https://wa.me/5519">WhatsApp</a><a href="tel:+5519">Ligar</a>
<form></form><a href="https://maps.app.goo.gl/x">Mapa</a><footer>© ${new Date().getFullYear()} Trigo</footer></body></html>`;
  const base = (u: string) => ({ url: new URL(u), tempoMs: 400, bytes: 20_000, status: 200 });
  const rBom = analisarHtml(bom, base("https://trigo.com.br/"));
  if (rBom.notaGeral < 95) problemas.push(`site bom tirou só ${rBom.notaGeral}`);
  const rRuim = analisarHtml("<html><body><p>oi</p><footer>© 2015</footer></body></html>", { ...base("http://velho.com.br/"), tempoMs: 4000 });
  if (rRuim.notaGeral > 35) problemas.push(`site ruim tirou ${rRuim.notaGeral}`);
  if (prioridades(rRuim).length !== 3 || prioridades(rRuim)[0].peso !== 3)
    problemas.push("prioridades não começam pelas falhas de peso 3");
  const noindex = analisarHtml(bom.replace("<head>", '<head><meta name="robots" content="noindex">'), base("https://trigo.com.br/"));
  if (noindex.checagens.find((c) => c.id === "indexavel")?.ok !== false) problemas.push("noindex não detectado");
  // HTML minificado sem aspas (válido): precisa ser lido igual
  const minificado = analisarHtml('<html lang=pt-BR><meta name=viewport content="width=device-width,initial-scale=1"><title>Oficina Biela em Sumaré</title><h1>x</h1><a href=tel:+5519>ligar</a><img src=a.webp alt=motor>', base("https://biela.com.br/"));
  for (const id of ["viewport", "lang", "telefone", "alt"])
    if (!minificado.checagens.find((c) => c.id === id)?.ok) problemas.push(`HTML sem aspas: "${id}" não reconhecido`);
  checa("Raio-X: segurança de endereço e notas coerentes", problemas);
}

// E10 · Estudos de caso: bijeção sistemas↔estudos, prefill com literais
// válidos do motor e todo número datado (import real, não regex; o tsx
// transpila sem type-check, então a validação de runtime é a garantia)
{
  const problemas: string[] = [];
  const sistemas = CONCEITOS.filter((c) => c.tipo === "sistema").map(
    (c) => c.slug,
  );
  const estudos = Object.keys(ESTUDOS);
  for (const s of sistemas) {
    if (!estudos.includes(s)) problemas.push(`sistema "${s}" sem estudo`);
  }
  for (const e of estudos) {
    if (!sistemas.includes(e)) problemas.push(`estudo "${e}" sem sistema`);
    if (ESTUDOS[e].slug !== e)
      problemas.push(`estudo "${e}" com slug divergente`);
  }
  const SEGMENTOS = [
    "restaurante",
    "saude",
    "advocacia",
    "servicos",
    "imobiliario",
    "loja",
    "startup",
    "outro",
  ];
  const OBJETIVOS = [
    "vender",
    "contatos",
    "presenca",
    "agendamentos",
    "sistema",
  ];
  const FUNCS = [
    "pagamentos",
    "agendamento",
    "membros",
    "blogSeo",
    "multiIdioma",
    "integracoes",
    "admin",
  ];
  for (const e of Object.values(ESTUDOS)) {
    if (!SEGMENTOS.includes(e.prefill.segmento))
      problemas.push(`${e.slug}: segmento "${e.prefill.segmento}" inválido`);
    if (!OBJETIVOS.includes(e.prefill.objetivo))
      problemas.push(`${e.slug}: objetivo "${e.prefill.objetivo}" inválido`);
    for (const f of e.prefill.func)
      if (!FUNCS.includes(f)) problemas.push(`${e.slug}: func "${f}" inválida`);
    for (const n of e.numeros)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(n.medidoEm))
        problemas.push(`${e.slug}: número "${n.rotulo}" sem medidoEm datado`);
  }
  checa("Estudos de caso coerentes com galeria e motor", problemas);
}

// E11 · Tour guiado nas demos-sistema: bloco entre marcadores, guarda e2e
// (sob ?e2e=1 o tour nem existe, preservando o smoke) e todo seletor dos
// passos existe no próprio arquivo (pega typo antes do deploy)
{
  const problemas: string[] = [];
  const sistemas = CONCEITOS.filter((c) => c.tipo === "sistema").map(
    (c) => c.slug,
  );
  for (const slug of sistemas) {
    const arq = join(RAIZ, "public", "trabalhos", slug, "index.html");
    if (!existsSync(arq)) continue; // ausência de arquivo é assunto do E9
    const html = readFileSync(arq, "utf8");
    if (!html.includes("<!-- tour:inicio -->")) {
      problemas.push(`${slug}: sem bloco do tour`);
      continue;
    }
    if (!html.includes("TOUR_PASSOS"))
      problemas.push(`${slug}: sem TOUR_PASSOS`);
    if (!html.includes('q.has("e2e")'))
      problemas.push(`${slug}: tour sem guarda e2e`);
    const bloco = html.slice(
      html.indexOf("<!-- tour:inicio -->"),
      html.indexOf("<!-- tour:fim -->"),
    );
    for (const m of bloco.matchAll(/"sel":"((?:[^"\\]|\\.)*)"/g)) {
      const sel = m[1].replace(/\\"/g, '"');
      const ok = sel.startsWith("#")
        ? html.includes(`id="${sel.slice(1)}"`)
        : /^\[data-testid="([^"]+)"\]$/.test(sel)
          ? html.includes(`data-testid="${sel.slice(14, -2)}"`)
          : true;
      if (!ok) problemas.push(`${slug}: passo aponta pra "${sel}" inexistente`);
    }
  }
  checa("Tour das demos com guarda e2e e seletores válidos", problemas);
}

if (falhasEstaticas > 0) {
  console.log(
    `\n${falhasEstaticas} verificação(ões) estática(s) em FAIL. Nada é entregue com FAIL.`,
  );
  process.exit(1);
}
console.log("Estático: 11 de 11 em PASS.");
