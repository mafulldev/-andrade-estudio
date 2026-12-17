// Raio-X de Sites: busca o site do visitante no servidor e mede o que
// importa para um negócio local (Google, celular, velocidade, contato e
// confiança). Tudo aqui é medição de verdade, sem IA: a IA só escreve o
// texto do relatório a partir destes números (lib/raiox/ia.ts).
//
// Segurança: o servidor busca um endereço digitado por um estranho, então
// bloqueia endereços internos (SSRF) em CADA salto de redirecionamento,
// limita tempo e tamanho e nunca executa nada da página.

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export type Categoria = "google" | "celular" | "velocidade" | "contato" | "confianca";

export const ROTULO_CATEGORIA: Record<Categoria, string> = {
  google: "Google",
  celular: "Celular",
  velocidade: "Velocidade",
  contato: "Contato",
  confianca: "Confiança",
};

export type Checagem = {
  id: string;
  categoria: Categoria;
  ok: boolean;
  peso: number; // 1 a 3: quanto pesa para quem quer cliente
  titulo: string; // o que foi checado, em linguagem simples
  detalhe: string; // o que foi encontrado
  correcao: string; // o que fazer se falhou
};

export type Medicao = {
  urlFinal: string;
  host: string;
  status: number;
  tempoMs: number;
  bytes: number;
  titulo: string | null;
  textoVisivel: string; // amostra curta para a IA entender o negócio
};

export type Resultado = {
  medicao: Medicao;
  checagens: Checagem[];
  notas: Record<Categoria, number>;
  notaGeral: number;
};

export class ErroRaioX extends Error {
  constructor(
    public codigo: "url" | "bloqueado" | "rede" | "tempo" | "http" | "tipo",
    mensagem: string,
  ) {
    super(mensagem);
  }
}

const LIMITE_BYTES = 1_500_000;
const TEMPO_MS = 9_000;
const MAX_SALTOS = 4;
const AGENTE =
  "Mozilla/5.0 (compatible; RaioX-ANDRADE/1.0; +https://www.andradestudio.dev.br/raio-x)";

// ---------- 1. Endereço ----------

export function normalizarUrl(entrada: string): URL {
  let t = entrada.trim();
  if (!t || t.length > 300) throw new ErroRaioX("url", "Endereço vazio ou longo demais.");
  if (!/^https?:\/\//i.test(t)) t = `https://${t}`;
  let u: URL;
  try {
    u = new URL(t);
  } catch {
    throw new ErroRaioX("url", "Esse endereço não parece um site.");
  }
  if (u.protocol !== "http:" && u.protocol !== "https:")
    throw new ErroRaioX("url", "Só dá para analisar endereços http ou https.");
  if (u.username || u.password)
    throw new ErroRaioX("url", "Endereço com usuário e senha não é aceito.");
  if (u.port && u.port !== "80" && u.port !== "443")
    throw new ErroRaioX("url", "Use o endereço público do site, sem porta.");
  if (!u.hostname.includes(".") || u.hostname.endsWith(".local") || u.hostname.endsWith(".internal"))
    throw new ErroRaioX("url", "Use o endereço público do site, como seunegocio.com.br.");
  u.hash = "";
  return u;
}

// IPv4 e IPv6 que nunca podem ser buscados: rede interna, loopback,
// link-local (inclui o metadata da nuvem 169.254.169.254), CGNAT etc.
export function ipBloqueado(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  const v = ip.toLowerCase();
  if (v.startsWith("::ffff:")) return ipBloqueado(v.slice(7));
  return (
    v === "::" ||
    v === "::1" ||
    v.startsWith("fc") ||
    v.startsWith("fd") ||
    v.startsWith("fe8") ||
    v.startsWith("fe9") ||
    v.startsWith("fea") ||
    v.startsWith("feb") ||
    v.startsWith("ff")
  );
}

async function conferirHost(host: string) {
  const nome = host.replace(/^\[|\]$/g, "");
  if (isIP(nome)) {
    if (ipBloqueado(nome)) throw new ErroRaioX("bloqueado", "Esse endereço não é público.");
    return;
  }
  let enderecos: { address: string }[];
  try {
    enderecos = await lookup(nome, { all: true });
  } catch {
    throw new ErroRaioX("rede", "Não encontrei esse site. Confira se o endereço está certo.");
  }
  if (enderecos.length === 0 || enderecos.some((e) => ipBloqueado(e.address)))
    throw new ErroRaioX("bloqueado", "Esse endereço não é público.");
}

// ---------- 2. Busca ----------

async function lerCorpo(resp: Response): Promise<string> {
  if (!resp.body) return "";
  const leitor = resp.body.getReader();
  const partes: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done || !value) break;
    partes.push(value);
    total += value.byteLength;
    if (total >= LIMITE_BYTES) {
      await leitor.cancel();
      break;
    }
  }
  const junto = new Uint8Array(total);
  let pos = 0;
  for (const p of partes) {
    junto.set(p.subarray(0, Math.min(p.byteLength, total - pos)), pos);
    pos += p.byteLength;
    if (pos >= total) break;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(junto);
}

export async function buscarPagina(
  inicial: URL,
): Promise<{ url: URL; status: number; html: string; tempoMs: number; bytes: number }> {
  let url = inicial;
  const inicio = Date.now();
  for (let salto = 0; salto <= MAX_SALTOS; salto++) {
    await conferirHost(url.hostname);
    let resp: Response;
    try {
      resp = await fetch(url, {
        redirect: "manual",
        headers: { "user-agent": AGENTE, accept: "text/html,*/*;q=0.5", "accept-language": "pt-BR,pt;q=0.9" },
        signal: AbortSignal.timeout(TEMPO_MS),
      });
    } catch (e) {
      const nome = (e as Error)?.name;
      if (nome === "TimeoutError" || nome === "AbortError")
        throw new ErroRaioX("tempo", "O site demorou mais de 9 segundos para responder.");
      throw new ErroRaioX("rede", "Não consegui abrir esse site agora.");
    }
    if (resp.status >= 300 && resp.status < 400) {
      const destino = resp.headers.get("location");
      if (!destino) throw new ErroRaioX("http", "O site redireciona para lugar nenhum.");
      url = normalizarUrl(new URL(destino, url).toString());
      continue;
    }
    const tempoMs = Date.now() - inicio;
    if (resp.status >= 400)
      throw new ErroRaioX("http", `O site respondeu com erro ${resp.status}.`);
    const tipo = resp.headers.get("content-type") ?? "";
    if (tipo && !tipo.includes("html"))
      throw new ErroRaioX("tipo", "Esse endereço não abre uma página de site.");
    const html = await lerCorpo(resp);
    return { url, status: resp.status, html, tempoMs, bytes: new TextEncoder().encode(html).byteLength };
  }
  throw new ErroRaioX("http", "O site redireciona vezes demais.");
}

// ---------- 3. Leitura do HTML (sem executar nada) ----------

const tirarTags = (s: string) =>
  s
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

// Valor de um atributo com aspas duplas, simples ou sem aspas (HTML válido
// nos três casos; sites minificados costumam tirar as aspas).
export function attr(tag: string, nome: string): string | null {
  const m = tag.match(new RegExp(`\\s${nome}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i"));
  return m ? (m[1] ?? m[2] ?? m[3] ?? "").trim() : null;
}

const tags = (html: string, nome: string) =>
  html.match(new RegExp(`<${nome}\\b[^>]*>`, "gi")) ?? [];

function meta(html: string, chave: string): string | null {
  for (const t of tags(html, "meta")) {
    const n = (attr(t, "name") ?? attr(t, "property") ?? "").toLowerCase();
    if (n === chave.toLowerCase()) return attr(t, "content") ?? "";
  }
  return null;
}

const temLink = (html: string, rel: RegExp) =>
  tags(html, "link").some((t) => rel.test(attr(t, "rel") ?? ""));

export function analisarHtml(
  html: string,
  base: { url: URL; tempoMs: number; bytes: number; status: number },
  anoAtual = new Date().getFullYear(),
): Resultado {
  const h = html;
  const titulo = h.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s+/g, " ").trim() || null;
  const descricao = meta(h, "description");
  const viewport = meta(h, "viewport");
  const lang = attr(tags(h, "html")[0] ?? "", "lang");
  const h1s = (h.match(/<h1[\s>]/gi) ?? []).length;
  const imgs = tags(h, "img");
  const semAlt = imgs.filter((t) => !attr(t, "alt")).length;
  const ogTitulo = meta(h, "og:title");
  const ogImagem = meta(h, "og:image");
  const canonico = temLink(h, /^canonical$/i);
  const icone = temLink(h, /icon/i);
  const jsonLd = tags(h, "script").some((t) => /ld\+json/i.test(attr(t, "type") ?? ""));
  const negocioLocal =
    /"@type"\s*:\s*\[?\s*"[A-Za-z]*(Business|Service|Store|Restaurant|Organization|Shop|Clinic|Dentist|Salon|Club|Bakery|Physician|Hotel|Establishment|Repair|Agency|Office|Practice|Center)"/i.test(h);
  const whatsapp = /(wa\.me\/|api\.whatsapp\.com|web\.whatsapp\.com|whatsapp:\/\/)/i.test(h);
  const hrefs = tags(h, "a").map((t) => attr(t, "href") ?? "");
  const telefone = hrefs.some((u) => /^tel:/i.test(u));
  const email = hrefs.some((u) => /^mailto:/i.test(u));
  const formulario = /<form[\s>]/i.test(h);
  const scripts = tags(h, "script").filter((t) => attr(t, "src")).length;
  const noindex = /noindex/i.test(meta(h, "robots") ?? "");
  const https = base.url.protocol === "https:";
  const misto = https && /(src|href)=["']http:\/\/(?!localhost)[^"']+\.(js|css|png|jpe?g|webp|gif|svg)/i.test(h);
  const analytics = /(googletagmanager\.com|google-analytics\.com|gtag\(|fbq\(|clarity\.ms)/i.test(h);
  const mapa = /(google\.com\/maps|maps\.google|goo\.gl\/maps|maps\.app\.goo\.gl)/i.test(h);
  const texto = tirarTags(h);
  const anos = [...texto.matchAll(/(?:©|copyright|&copy;)\s*(?:\d{4}\s*[-–]\s*)?((?:19|20)\d{2})/gi)].map((m) => Number(m[1]));
  const anoRodape = anos.length ? Math.max(...anos) : null;
  const kb = Math.round(base.bytes / 1024);

  const c: Checagem[] = [];
  const add = (x: Checagem) => c.push(x);

  // Google
  add({
    id: "titulo", categoria: "google", peso: 3,
    ok: !!titulo && titulo.length >= 10 && titulo.length <= 70,
    titulo: "Título da página para o Google",
    detalhe: titulo ? `"${titulo.slice(0, 90)}" (${titulo.length} caracteres)` : "A página não tem título.",
    correcao: "Escreva um título de 30 a 60 caracteres com o que você faz e a cidade, como \"Barbearia em Sumaré | Nome\".",
  });
  add({
    id: "descricao", categoria: "google", peso: 2,
    ok: !!descricao && descricao.length >= 50 && descricao.length <= 170,
    titulo: "Descrição que aparece no Google",
    detalhe: descricao ? `${descricao.length} caracteres` : "Não existe. O Google inventa um trecho qualquer.",
    correcao: "Escreva 1 ou 2 frases (até 160 caracteres) dizendo o que você oferece e por que escolher você.",
  });
  add({
    id: "h1", categoria: "google", peso: 2, ok: h1s === 1,
    titulo: "Um título principal na página",
    detalhe: h1s === 0 ? "Nenhum título principal (h1)." : h1s === 1 ? "Um título principal, como deve ser." : `${h1s} títulos principais competindo entre si.`,
    correcao: "Deixe um único título principal dizendo o que o negócio faz.",
  });
  add({
    id: "negocio-local", categoria: "google", peso: 2, ok: jsonLd && negocioLocal,
    titulo: "Ficha do negócio para o Google (dados estruturados)",
    detalhe: jsonLd ? (negocioLocal ? "Encontrada." : "Existe, mas não descreve um negócio.") : "Não encontrada.",
    correcao: "Adicione a ficha LocalBusiness com nome, endereço, horário e telefone; ajuda a aparecer nas buscas da região.",
  });
  add({
    id: "indexavel", categoria: "google", peso: 3, ok: !noindex,
    titulo: "Página liberada para o Google",
    detalhe: noindex ? "A página pede ao Google para NÃO aparecer nas buscas (noindex)." : "Liberada.",
    correcao: "Remova o noindex: hoje o Google está sendo proibido de mostrar seu site.",
  });
  add({
    id: "compartilhar", categoria: "google", peso: 1, ok: !!ogTitulo && !!ogImagem,
    titulo: "Prévia bonita no WhatsApp e redes",
    detalhe: ogTitulo && ogImagem ? "Título e imagem de compartilhamento definidos." : "Sem imagem ou título de compartilhamento.",
    correcao: "Defina título e imagem de compartilhamento para o link aparecer com foto no WhatsApp.",
  });
  add({
    id: "alt", categoria: "google", peso: 1, ok: imgs.length === 0 || semAlt / imgs.length <= 0.2,
    titulo: "Fotos descritas para o Google e leitores de tela",
    detalhe: imgs.length ? `${semAlt} de ${imgs.length} imagens sem descrição.` : "Nenhuma imagem no HTML inicial.",
    correcao: "Descreva cada foto em poucas palavras (texto alternativo).",
  });
  add({
    id: "canonico", categoria: "google", peso: 1, ok: canonico,
    titulo: "Endereço oficial da página",
    detalhe: canonico ? "Definido." : "Não definido.",
    correcao: "Indique o endereço oficial da página (canonical) para o Google não dividir sua relevância.",
  });

  // Celular
  add({
    id: "viewport", categoria: "celular", peso: 3, ok: !!viewport && /width=device-width/i.test(viewport),
    titulo: "Página feita para celular",
    detalhe: viewport ? "Ajusta à tela do celular." : "Não ajusta: no celular aparece a versão de computador, miúda.",
    correcao: "O site precisa se ajustar à tela do celular, onde está a maior parte dos clientes.",
  });
  add({
    id: "lang", categoria: "celular", peso: 1, ok: !!lang && /^pt/i.test(lang),
    titulo: "Idioma declarado como português",
    detalhe: lang ? `Declarado como "${lang}".` : "Não declarado.",
    correcao: "Declare o idioma como pt-BR; evita tradução automática indevida no celular.",
  });
  add({
    id: "peso-html", categoria: "celular", peso: 2, ok: kb <= 400,
    titulo: "Página leve para o 4G",
    detalhe: `${kb} KB só de HTML.`,
    correcao: "Enxugue a página: código pesado gasta o plano de dados e demora no 4G.",
  });

  // Velocidade
  add({
    id: "resposta", categoria: "velocidade", peso: 2, ok: base.tempoMs <= 2500,
    titulo: "O site abre sem fazer o cliente esperar",
    detalhe: `${(base.tempoMs / 1000).toFixed(1).replace(".", ",")} s para entregar a página.`,
    correcao: "Troque a hospedagem ou use cache: acima de 2,5 s muita gente desiste antes de ver o site.",
  });
  add({
    id: "resposta-rapida", categoria: "velocidade", peso: 1, ok: base.tempoMs <= 1200,
    titulo: "Resposta rápida (até 1,2 s)",
    detalhe: base.tempoMs <= 1200 ? "Dentro do ideal." : "Acima do ideal de 1,2 s.",
    correcao: "Ative cache e compressão na hospedagem para responder em até 1,2 s.",
  });
  add({
    id: "scripts", categoria: "velocidade", peso: 2, ok: scripts <= 30,
    titulo: "Poucos scripts carregando",
    detalhe: `${scripts} scripts externos.`,
    correcao: "Remova plugins e scripts que não são usados; passar de 30 atrasa o carregamento no celular.",
  });

  // Contato
  add({
    id: "whatsapp", categoria: "contato", peso: 3, ok: whatsapp,
    titulo: "Botão de WhatsApp",
    detalhe: whatsapp ? "Encontrado." : "Não encontrado.",
    correcao: "Coloque um botão de WhatsApp com mensagem pronta; é o caminho mais curto até o pedido.",
  });
  add({
    id: "telefone", categoria: "contato", peso: 2, ok: telefone,
    titulo: "Telefone que liga com um toque",
    detalhe: telefone ? "Encontrado." : "Não encontrado.",
    correcao: "Transforme o telefone em link: no celular, um toque já liga.",
  });
  add({
    id: "formulario", categoria: "contato", peso: 2, ok: formulario || email,
    titulo: "Formulário ou e-mail de contato",
    detalhe: formulario ? "Formulário encontrado." : email ? "E-mail encontrado." : "Nenhum dos dois.",
    correcao: "Ofereça um formulário curto (nome e WhatsApp) para quem não quer ligar.",
  });
  add({
    id: "mapa", categoria: "contato", peso: 1, ok: mapa,
    titulo: "Como chegar (mapa)",
    detalhe: mapa ? "Link de mapa encontrado." : "Sem link de mapa.",
    correcao: "Coloque o link do Google Maps para o cliente chegar sem perguntar.",
  });

  // Confiança
  add({
    id: "https", categoria: "confianca", peso: 3, ok: https,
    titulo: "Cadeado de site seguro (HTTPS)",
    detalhe: https ? "Seguro." : "Sem cadeado: o navegador mostra \"Não seguro\".",
    correcao: "Ative o HTTPS (é grátis na maioria das hospedagens); sem ele o navegador assusta o cliente.",
  });
  add({
    id: "misto", categoria: "confianca", peso: 1, ok: !misto,
    titulo: "Tudo carregando de forma segura",
    detalhe: misto ? "Há arquivos carregados sem segurança (http)." : "Sem conteúdo inseguro.",
    correcao: "Carregue todas as imagens e scripts por https.",
  });
  add({
    id: "icone", categoria: "confianca", peso: 1, ok: icone,
    titulo: "Ícone na aba do navegador",
    detalhe: icone ? "Definido." : "Não definido.",
    correcao: "Use o logo como ícone da aba; passa cuidado e profissionalismo.",
  });
  add({
    id: "atualizado", categoria: "confianca", peso: 1, ok: anoRodape === null || anoRodape >= anoAtual - 1,
    titulo: "Site com cara de atualizado",
    detalhe: anoRodape ? `O rodapé mostra ${anoRodape}.` : "Sem ano no rodapé.",
    correcao: "Atualize o ano do rodapé e as informações; site parado parece negócio fechado.",
  });
  add({
    id: "medicao", categoria: "confianca", peso: 1, ok: analytics,
    titulo: "Medição de visitas",
    detalhe: analytics ? "Ferramenta de medição encontrada." : "Nenhuma medição encontrada.",
    correcao: "Instale uma medição de visitas para saber de onde vêm os clientes.",
  });

  const notas = {} as Record<Categoria, number>;
  for (const cat of Object.keys(ROTULO_CATEGORIA) as Categoria[]) {
    const da = c.filter((x) => x.categoria === cat);
    const total = da.reduce((s, x) => s + x.peso, 0);
    const feito = da.filter((x) => x.ok).reduce((s, x) => s + x.peso, 0);
    notas[cat] = total ? Math.round((feito / total) * 100) : 100;
  }
  const valores = Object.values(notas);
  const notaGeral = Math.round(valores.reduce((s, n) => s + n, 0) / valores.length);

  return {
    medicao: {
      urlFinal: base.url.toString(),
      host: base.url.hostname.replace(/^www\./, ""),
      status: base.status,
      tempoMs: base.tempoMs,
      bytes: base.bytes,
      titulo,
      textoVisivel: texto.slice(0, 1200),
    },
    checagens: c,
    notas,
    notaGeral,
  };
}

// Problemas que mais custam clientes primeiro: peso maior, depois categoria.
export function prioridades(r: Resultado, n = 3): Checagem[] {
  return r.checagens
    .filter((x) => !x.ok)
    .sort((a, b) => b.peso - a.peso)
    .slice(0, n);
}
