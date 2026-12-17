import type { NextConfig } from "next";

// Headers de seguranca aplicados a todas as rotas.
const SEGURANCA = [
  // HSTS: forca HTTPS por 2 anos, incluindo subdominios. 'preload' fica de
  // fora ate o dominio ficar 2-3 meses estavel (sair da lista e lento).
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

// Content-Security-Policy do app. Nota honesta: 'unsafe-inline' em script e
// style e um trade-off consciente. O site tem o script de tema inline (roda
// antes da 1a pintura) e estilos inline; nao ha UGC nem superficie de XSS nas
// paginas, e a alternativa (nonce + strict-dynamic) exigiria tornar todas as
// rotas dinamicas, matando o cache estatico. frame-ancestors 'self' (nao
// 'none') porque a home embute /demos/* em iframe da MESMA origem. Externos
// reais do app: Turnstile (Cloudflare), Supabase e imagens do Unsplash.
// Em dev o Next usa eval (HMR/Fast Refresh) e um websocket local; libera só aí.
const DEV = process.env.NODE_ENV === "development";
const CSP_APP = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  `script-src 'self' 'unsafe-inline'${DEV ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://images.unsplash.com https://*.supabase.co",
  "font-src 'self' data:",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co https://challenges.cloudflare.com${DEV ? " ws://localhost:* http://localhost:*" : ""}`,
  "frame-src 'self' https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "media-src 'self'",
  "upgrade-insecure-requests",
].join("; ");

// Assets estaveis/versionados servidos de public/ (o /_next ja vem immutable
// do Next). O index.html de cada site fica de fora de proposito, para que
// atualizacoes aparecam sem cache preso.
const IMUTAVEL = [
  { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
];
const PASTAS_ASSET = [
  "/trabalhos/:slug/assets/:path*",
  "/trabalhos/:slug/img/:path*",
  "/trabalhos/:slug/properties/:path*",
  "/trabalhos/:slug/hero/:path*",
  "/trabalhos/:slug/lifestyle/:path*",
  "/trabalhos/:slug/floorplans/:path*",
  "/fotos/:path*",
];

const config: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    // A galeria de conceitos reaproveita imagens reais do Unsplash via link
    // (mesmas fotos já usadas dentro de cada site de demonstração).
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
    // Em dev, o browser busca a imagem direto (máquinas com proxy ou antivírus
    // que interceptam TLS quebram o fetch do otimizador no Node). Em produção,
    // a otimização da Vercel fica ativa normalmente.
    unoptimized: process.env.NODE_ENV === "development",
  },
  // Os pacotes dos templates ficam fora de public/ e só saem pelo link
  // assinado: a rota de download (e o webhook, que confere o pacote) levam a
  // pasta junto no deploy.
  outputFileTracingIncludes: {
    "/api/loja/download": ["./pacotes/zips/**"],
    "/api/loja/webhook": ["./pacotes/zips/**"],
  },
  // Não expõe a versão do Next em header (reduz superfície de fingerprinting).
  poweredByHeader: false,
  // Sites conceito não têm página de estudo: o endereço leva direto à demo.
  async redirects() {
    return ["rivage", "meridiano", "the-silent-vault", "the-longevity-sanctuary", "the-invisible-engine", "precision-smile-atelier"].map((slug) => ({
      source: `/conceitos/${slug}`,
      destination: `/trabalhos/${slug}/index.html`,
      permanent: false,
    }));
  },
  async headers() {
    return [
      // A janela do atendente (/atendente/w/<slug>) é embutida no site do
      // cliente: ela define os próprios headers, com frame-ancestors restrito
      // aos domínios cadastrados do negócio (app/atendente/w/[slug]/route.ts).
      { source: "/((?!atendente/w/).*)", headers: SEGURANCA },
      // CSP só nas rotas do app. As demos estáticas em /trabalhos/* usam Google
      // Fonts via CDN e (ÍRIS) transformers.js do jsDelivr — ficam de fora para
      // não quebrarem; são vitrines de portfólio, sem dados nem formulário real.
      {
        source: "/((?!trabalhos/|atendente/w/).*)",
        headers: [{ key: "Content-Security-Policy", value: CSP_APP }],
      },
      ...PASTAS_ASSET.map((source) => ({ source, headers: IMUTAVEL })),
    ];
  },
};

export default config;
