// Gera os pacotes dos templates vendidos na Loja.
//   npx tsx scripts/empacotarTemplates.ts
// Saída:
//   pacotes/fonte/<slug>/   cópia aberta (para testar o build do pacote)
//   pacotes/zips/<slug>.zip o arquivo que o cliente baixa
// Templates de sistema: HTML puro de public/trabalhos/<negócio>.
// Templates de apresentação: projeto Next.js próprio, exportado como site
// estático, montado a partir de app/demos/<nome> e components/demos/<nome>.
// Toda menção ao estúdio sai do pacote; o script falha se sobrar alguma.

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { PRODUTOS } from "../lib/loja";
import { criarZip, type ArquivoZip } from "./zip";

const RAIZ = join(__dirname, "..");
const SAIDA_FONTE = join(RAIZ, "pacotes", "fonte");
const SAIDA_ZIPS = join(RAIZ, "pacotes", "zips");
const GUIAS = join(RAIZ, "pacotes", "guias");

type Arquivos = Map<string, Buffer>;

function listarTudo(dir: string, base = ""): string[] {
  const saida: string[] = [];
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    const rel = base ? `${base}/${nome}` : nome;
    if (statSync(caminho).isDirectory()) saida.push(...listarTudo(caminho, rel));
    else saida.push(rel);
  }
  return saida;
}

const texto = (s: string) => Buffer.from(s, "utf8");
const versao = (p: string) => (JSON.parse(readFileSync(join(RAIZ, "node_modules", p, "package.json"), "utf8")) as { version: string }).version;

// ---------- sistema (HTML puro) ----------

function limparHtml(t: string, ehIndex: boolean): string {
  let s = t
    .replace(/<a href="\/"[^>]*>[\s\S]*?<\/a>/g, "")
    .replace(/\s*·?\s*Site criado por\s*/g, "")
    .replace(/<p>\s*<\/p>/g, "")
    .replace(/\s*Projeto demonstrativo de ANDRADE, Estúdio digital\./g, "")
    .replace(/\s*Demonstração de site pela ANDRADE\./g, "");
  if (ehIndex) s = s.replace(/\s*<meta name="robots" content="noindex[^"]*"\s*\/?>/, "");
  return s;
}

function limparJs(t: string): string {
  // o bloco de venda do estúdio no fim do fluxo vira string vazia
  return t.replace(/'<div class="pitch">[\s\S]*?<\/div>'/g, "''");
}

function pacoteSistema(origem: string, nome: string): Arquivos {
  const dir = join(RAIZ, "public", "trabalhos", origem);
  const arquivos: Arquivos = new Map();
  for (const rel of listarTudo(dir)) {
    const bruto = readFileSync(join(dir, rel));
    if (rel.endsWith(".html")) arquivos.set(rel, texto(limparHtml(bruto.toString("utf8"), rel === "index.html")));
    else if (rel.endsWith(".js")) arquivos.set(rel, texto(limparJs(bruto.toString("utf8"))));
    else arquivos.set(rel, bruto);
  }
  const telas = [...arquivos.keys()].filter((f) => f.endsWith(".html") && f !== "index.html");
  const painel = telas.length
    ? `${telas.map((f) => `\`${f}\``).join(", ")}: as telas internas do negócio (painel e acompanhamento).`
    : "Não há telas internas neste modelo.";
  const guia = readFileSync(join(GUIAS, "GUIA-SISTEMA.md"), "utf8").replaceAll("{{NOME}}", nome).replace("{{PAINEL}}", painel);
  arquivos.set("GUIA.md", texto(guia));
  return arquivos;
}

// ---------- premium (sites conceito, HTML puro de página única) ----------

const INGLES = new Set(["the-silent-vault", "the-longevity-sanctuary", "the-invisible-engine", "precision-smile-atelier"]);

function pacotePremium(origem: string, nome: string): Arquivos {
  const dir = join(RAIZ, "public", "trabalhos", origem);
  const arquivos: Arquivos = new Map();
  for (const rel of listarTudo(dir)) {
    if (rel === "thumb.svg") continue;
    const bruto = readFileSync(join(dir, rel));
    if (/\.(html|css|js)$/.test(rel)) {
      // caminhos absolutos do portfólio viram relativos, para abrir em qualquer pasta
      const t = bruto.toString("utf8").replaceAll(`/trabalhos/${origem}/`, "");
      arquivos.set(rel, texto(rel === "index.html" ? limparHtml(t, true) : t));
    } else arquivos.set(rel, bruto);
  }
  const idioma = INGLES.has(origem)
    ? "\n**Idioma:** os textos de exemplo estão em inglês. Troque todos pelos seus,\nem português ou no idioma do seu público, e mude `lang=\"en\"` para\n`lang=\"pt-BR\"` na primeira linha do `index.html` se o site for em português.\n"
    : "";
  const guia = readFileSync(join(GUIAS, "GUIA-PREMIUM.md"), "utf8").replaceAll("{{NOME}}", nome).replace("{{IDIOMA}}", idioma);
  arquivos.set("GUIA.md", texto(guia));
  return arquivos;
}

// ---------- apresentação (Next.js exportado) ----------

const GLOBALS_CSS = `/* Base do site: reset, revelação sem piscar e aviso na tela. */

*,
*::before,
*::after {
  box-sizing: border-box;
}

html {
  -webkit-text-size-adjust: 100%;
}

body {
  margin: 0;
  -webkit-font-smoothing: antialiased;
  overflow-x: clip;
}

img,
svg,
video,
canvas {
  display: block;
  max-width: 100%;
}

a {
  color: inherit;
  text-decoration: none;
}

button {
  font: inherit;
  color: inherit;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
}

p {
  margin: 0;
  max-width: 34rem;
}

ul,
ol,
figure {
  margin: 0;
  padding: 0;
  list-style: none;
}

h1,
h2,
h3,
h4 {
  margin: 0;
  font-weight: 300;
  line-height: 1.08;
  text-wrap: balance;
}

/* Títulos revelados linha a linha: cada linha é um bloco com máscara. */
.linha {
  display: block;
  overflow: hidden;
  padding-top: 0.12em;
  margin-top: -0.12em;
}

[data-linha] {
  display: block;
}

/* O conteúdo animado nasce escondido e aparece quando a animação está pronta. */
[data-reveal] {
  visibility: hidden;
}

html.cena-pronta [data-reveal] {
  visibility: visible;
}

@media (scripting: none) {
  [data-reveal] {
    visibility: visible;
  }
}

.toast-area {
  position: fixed;
  left: 50%;
  bottom: 24px;
  transform: translateX(-50%);
  z-index: 100;
  pointer-events: none;
}

.toast {
  max-width: min(420px, calc(100vw - 32px));
  padding: 12px 18px;
  background: oklch(0.2 0.01 60);
  color: oklch(0.97 0.005 80);
  font-size: 0.92rem;
  line-height: 1.5;
  box-shadow: 0 8px 28px oklch(0 0 0 / 0.25);
}
`;

const ROLAGEM_TSX = `"use client";

// Rolagem suave (Lenis) ligada às animações (GSAP). Com movimento reduzido no
// sistema, a rolagem fica nativa e nada se move.

import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

type Cena = { irPara: (alvo: string | number) => void };

const Contexto = createContext<Cena>({ irPara: () => {} });

export function useLenis() {
  return useContext(Contexto);
}

export default function Rolagem({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let tick: ((tempo: number) => void) | null = null;
    if (!reduzido) {
      const lenis = new Lenis({ lerp: 0.09, smoothWheel: true, autoRaf: false, syncTouch: false, anchors: false });
      lenisRef.current = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      tick = (tempo: number) => lenis.raf(tempo * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }
    document.documentElement.classList.add("cena-pronta");
    return () => {
      if (tick) gsap.ticker.remove(tick);
      lenisRef.current?.destroy();
      lenisRef.current = null;
    };
  }, []);

  const irPara = useCallback((alvo: string | number) => {
    const lenis = lenisRef.current;
    if (lenis) lenis.scrollTo(alvo, { duration: 1.2 });
    else if (typeof alvo === "string") document.querySelector(alvo)?.scrollIntoView();
    else window.scrollTo(0, alvo);
  }, []);

  return <Contexto.Provider value={{ irPara }}>{children}</Contexto.Provider>;
}
`;

const TOAST_TSX = `"use client";

// Aviso curto na parte de baixo da tela (ex.: "Pedido enviado").

import { useEffect, useState } from "react";

export function mostrarToast(mensagem: string) {
  window.dispatchEvent(new CustomEvent<string>("site:toast", { detail: mensagem }));
}

export default function Toasts() {
  const [aviso, setAviso] = useState<{ id: number; texto: string } | null>(null);

  useEffect(() => {
    let id = 0;
    let timer = 0;
    const aoAvisar = (e: Event) => {
      id += 1;
      setAviso({ id, texto: (e as CustomEvent<string>).detail });
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setAviso(null), 3600);
    };
    window.addEventListener("site:toast", aoAvisar);
    return () => {
      window.removeEventListener("site:toast", aoAvisar);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div className="toast-area" role="status" aria-live="polite">
      {aviso && (
        <p key={aviso.id} className="toast">
          {aviso.texto}
        </p>
      )}
    </div>
  );
}
`;

function pacoteApresentacao(nomeDemo: string, nome: string): Arquivos {
  const arquivos: Arquivos = new Map();
  const ler = (p: string) => readFileSync(join(RAIZ, p), "utf8");
  const componenteNome = `${nomeDemo[0].toUpperCase()}${nomeDemo.slice(1)}Pagina`;

  // layout: as fontes da demo, sem a barra de demonstração do estúdio
  const layoutDemo = ler(`app/demos/${nomeDemo}/layout.tsx`);
  const importFontes = layoutDemo.match(/import \{[^}]+\} from "next\/font\/google";/)?.[0];
  const consts = layoutDemo.match(/const \w+ = \w+\(\{[\s\S]*?\}\);/g) ?? [];
  const classes = layoutDemo.match(/className=\{`([^`]+)`\}/)?.[1];
  if (!importFontes || consts.length === 0 || !classes) throw new Error(`layout de ${nomeDemo} fora do formato esperado`);
  arquivos.set(
    "app/layout.tsx",
    texto(`${importFontes}
import Rolagem from "@/components/Rolagem";
import Toasts from "@/components/Toast";
import "./globals.css";

${consts.join("\n\n")}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={\`${classes}\`}>
        <Rolagem>{children}</Rolagem>
        <Toasts />
      </body>
    </html>
  );
}
`),
  );

  const pagina = ler(`app/demos/${nomeDemo}/page.tsx`)
    .replace(`@/components/demos/${nomeDemo}/${componenteNome}`, `@/components/${componenteNome}`)
    .replace(/^\/\/.*\n/gm, "")
    .replace(/\s*[^."]*ANDRADE[^."]*\./g, "");
  arquivos.set("app/page.tsx", texto(pagina));
  arquivos.set("app/globals.css", texto(GLOBALS_CSS));
  arquivos.set(`app/${nomeDemo}.module.css`, texto(ler(`app/demos/${nomeDemo}/${nomeDemo}.module.css`)));

  const componente = ler(`components/demos/${nomeDemo}/${componenteNome}.tsx`)
    .replace(`@/components/LenisProvider`, `@/components/Rolagem`)
    .replace(`@/components/demos/useCenaDemo`, `@/components/useCenaDemo`)
    .replace(`@/app/demos/${nomeDemo}/${nomeDemo}.module.css`, `@/app/${nomeDemo}.module.css`)
    .replace(/Marca fictícia criada para demonstração pelo ANDRADE, Estúdio digital\./, "Marca fictícia de exemplo: troque pelos dados do seu negócio.");
  arquivos.set(`components/${componenteNome}.tsx`, texto(componente));
  arquivos.set("components/useCenaDemo.ts", texto(ler("components/demos/useCenaDemo.ts").replace(/o mesmo regime de movimento do estúdio,/, "o regime de movimento do site,")));
  arquivos.set("components/Rolagem.tsx", texto(ROLAGEM_TSX));
  arquivos.set("components/Toast.tsx", texto(TOAST_TSX));

  const fotos = join(RAIZ, "public", "demos", nomeDemo);
  for (const rel of listarTudo(fotos)) arquivos.set(`public/demos/${nomeDemo}/${rel}`, readFileSync(join(fotos, rel)));

  const pacote = {
    name: `template-${nomeDemo}`,
    version: "1.0.0",
    private: true,
    scripts: { dev: "next dev", build: "next build" },
    dependencies: Object.fromEntries(["next", "react", "react-dom", "gsap", "@gsap/react", "lenis"].map((p) => [p, versao(p)])),
    devDependencies: Object.fromEntries(["typescript", "@types/node", "@types/react", "@types/react-dom"].map((p) => [p, versao(p)])),
  };
  arquivos.set("package.json", texto(`${JSON.stringify(pacote, null, 2)}\n`));
  arquivos.set(
    "next.config.mjs",
    texto(`// Site estático: "npm run build" gera a pasta out/, pronta para publicar.
const config = {
  output: "export",
  images: { unoptimized: true },
};

export default config;
`),
  );
  const tsconfig = {
    compilerOptions: {
      target: "ES2017",
      lib: ["dom", "dom.iterable", "esnext"],
      allowJs: false,
      skipLibCheck: true,
      strict: true,
      noEmit: true,
      esModuleInterop: true,
      module: "esnext",
      moduleResolution: "bundler",
      resolveJsonModule: true,
      isolatedModules: true,
      jsx: "preserve",
      incremental: true,
      plugins: [{ name: "next" }],
      paths: { "@/*": ["./*"] },
    },
    include: ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
    exclude: ["node_modules"],
  };
  arquivos.set("tsconfig.json", texto(`${JSON.stringify(tsconfig, null, 2)}\n`));
  arquivos.set(".gitignore", texto("node_modules\n.next\nout\nnext-env.d.ts\n*.tsbuildinfo\n"));
  const guia = readFileSync(join(GUIAS, "GUIA-APRESENTACAO.md"), "utf8")
    .replaceAll("{{NOME}}", nome)
    .replaceAll("{{SLUG}}", nomeDemo)
    .replaceAll("{{COMPONENTE}}", `${componenteNome}.tsx`);
  arquivos.set("GUIA.md", texto(guia));
  return arquivos;
}

// ---------- geração ----------

const templates = PRODUTOS.filter((p) => p.categoria === "template");
rmSync(SAIDA_FONTE, { recursive: true, force: true });
mkdirSync(SAIDA_ZIPS, { recursive: true });
let falhas = 0;

for (const p of templates) {
  const origem = p.slug.replace(/^template-/, "");
  const arquivos =
    p.tipo === "template-sistema"
      ? pacoteSistema(origem, p.nome)
      : p.tipo === "template-premium"
        ? pacotePremium(origem, p.nome)
        : pacoteApresentacao(origem, p.nome);
  if ([...arquivos.keys()].some((rel) => /\.(html|css|js)$/.test(rel) && arquivos.get(rel)!.toString("utf8").includes("/trabalhos/")))
    console.log(`${p.slug}: ainda há caminho /trabalhos/ no pacote`);
  arquivos.set("LICENCA.txt", readFileSync(join(GUIAS, "LICENCA.txt")));

  const sobras: string[] = [];
  for (const [rel, dados] of arquivos) {
    if (/\.(html|js|ts|tsx|css|json|md|mjs)$/.test(rel) && /andrade/i.test(dados.toString("utf8"))) sobras.push(rel);
    const destino = join(SAIDA_FONTE, p.slug, rel);
    mkdirSync(dirname(destino), { recursive: true });
    writeFileSync(destino, dados);
    if (rel.endsWith(".js") && !rel.endsWith(".min.js")) {
      try {
        execFileSync(process.execPath, ["--check", destino], { stdio: "pipe" });
      } catch {
        sobras.push(`${rel} (JavaScript inválido)`);
      }
    }
  }
  const zip = criarZip([...arquivos].sort(([a], [b]) => a.localeCompare(b)).map(([rel, dados]): ArquivoZip => ({ nome: `${p.slug}/${rel}`, dados })));
  writeFileSync(join(SAIDA_ZIPS, `${p.slug}.zip`), zip);
  const status = sobras.length ? `FALHA: ${sobras.join(", ")}` : "ok";
  if (sobras.length) falhas += 1;
  console.log(`${p.slug.padEnd(28)} ${String(arquivos.size).padStart(3)} arquivos  ${(zip.length / 1024).toFixed(0).padStart(6)} KB  ${status}`);
}

if (falhas) {
  console.log(`\n${falhas} pacote(s) com problema.`);
  process.exit(1);
}
console.log(`\n${templates.length} pacotes gerados em pacotes/zips.`);
