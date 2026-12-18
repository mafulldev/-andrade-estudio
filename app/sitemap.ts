// Sitemap nativo: home, diagnóstico, negócios locais, conceitos (galeria e estudos por
// sistema), privacidade e as 5 demos. Estimativas e admin ficam fora do
// índice de propósito; as demos HTML de /trabalhos são noindex.

import type { MetadataRoute } from "next";
import { ESTUDOS } from "@/lib/estudos";
import { PRODUTOS } from "@/lib/loja";
import { SEGMENTOS_PAGINA } from "@/lib/segmentos";

const ATUALIZADO_EM = "2026-12-18";

const SITE = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
).replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  // data da última mudança de conteúdo (fixa: "agora" a cada pedido faz o
  // Google desconfiar do campo). Atualize ao publicar conteúdo novo.
  const agora = new Date(ATUALIZADO_EM);
  const rota = (
    caminho: string,
    prioridade: number,
  ): MetadataRoute.Sitemap[number] => ({
    url: `${SITE}${caminho}`,
    lastModified: agora,
    changeFrequency: "monthly",
    priority: prioridade,
  });

  return [
    rota("/", 1),
    rota("/loja", 0.9),
    ...PRODUTOS.filter((p) => p.disponivel && p.acao === "comprar").map((p) => rota(`/loja/${p.slug}`, 0.7)),
    rota("/diagnostico", 0.9),
    rota("/sites", 0.8),
    ...SEGMENTOS_PAGINA.map((p) => rota(`/sites/${p.slug}`, 0.8)),
    rota("/portfolio", 0.8),
    rota("/raio-x", 0.8),
    rota("/atendente", 0.8),
    rota("/orcamento", 0.8),
    rota("/posts", 0.8),
    rota("/avalia", 0.8),
    ...Object.keys(ESTUDOS).map((slug) => rota(`/conceitos/${slug}`, 0.6)),
    rota("/demos/brasa", 0.6),
    rota("/demos/vitta", 0.6),
    rota("/demos/foro", 0.6),
    rota("/demos/prumo", 0.6),
    rota("/demos/solar", 0.6),
    rota("/privacidade", 0.3),
  ];
}
