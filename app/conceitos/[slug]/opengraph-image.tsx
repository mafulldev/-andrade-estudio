// OG por estudo: nome do sistema e nicho sobre o preto-ouro da casa.
// EXCEÇÃO À REGRA OKLCH: o Satori (next/og) não suporta oklch(); os valores
// são as mesmas conversões fixas documentadas em app/opengraph-image.tsx.

import { ImageResponse } from "next/og";
import { CONCEITOS } from "@/lib/conceitos";
import { ESTUDOS } from "@/lib/estudos";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return Object.keys(ESTUDOS).map((slug) => ({ slug }));
}

export default async function ImagemOgEstudo({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const conceito = CONCEITOS.find((c) => c.slug === slug);
  const nome = conceito?.nome ?? "ANDRADE";
  const nicho = conceito?.nicho ?? "Sistema demonstrativo";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 96px",
          backgroundColor: "#0b0a08",
          backgroundImage:
            "radial-gradient(at 78% 12%, rgba(201, 163, 94, 0.16), transparent 60%)",
          color: "#f2efe8",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 20,
            letterSpacing: 7,
            color: "#9b937f",
            textTransform: "uppercase",
            marginBottom: 26,
          }}
        >
          {nicho}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 108,
            letterSpacing: 14,
            fontWeight: 600,
            marginBottom: 30,
          }}
        >
          {nome}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 24,
            color: "#9b937f",
            marginBottom: 60,
          }}
        >
          Demonstração funcional: entre e use, direto no navegador.
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            fontSize: 20,
            letterSpacing: 6,
            textTransform: "uppercase",
          }}
        >
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: 9999,
              border: "2px solid #c9a35e",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
            }}
          >
            A
          </div>
          <div style={{ display: "flex" }}>ANDRADE · Estúdio digital</div>
        </div>
      </div>
    ),
    size,
  );
}
