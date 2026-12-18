// Ficha da empresa para o Google (schema.org), emitida pelo layout em todas
// as páginas. Antes só a home tinha; agora qualquer página de entrada (uma
// página por segmento, a Loja, o Raio-X) identifica o estúdio.

import { CIDADES } from "./segmentos";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.andradestudio.dev.br").replace(/\/$/, "");

export const JSON_LD_EMPRESA = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": `${SITE}/#empresa`,
  name: "ANDRADE, Estúdio digital",
  description:
    "Estúdio digital de Matheus de Andrade: sites prontos em 1 dia útil e projetos sob medida com design e código autorais.",
  founder: { "@type": "Person", name: "Matheus de Andrade" },
  foundingDate: "2024",
  email: "ma.fulldev@gmail.com",
  url: SITE,
  priceRange: "R$ 290 a R$ 9.000+",
  areaServed: [
    ...CIDADES.map((c) => ({ "@type": "City", name: c })),
    { "@type": "Country", name: "Brasil" },
  ],
  address: {
    "@type": "PostalAddress",
    addressLocality: "Sumaré",
    addressRegion: "SP",
    addressCountry: "BR",
  },
  sameAs: ["https://github.com/mafulldev"],
};
