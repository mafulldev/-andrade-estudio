// Painel do Avalia Aqui. Fora do sitemap e sem indexação.

import type { Metadata } from "next";
import PainelAvalia from "@/components/avalia/PainelAvalia";
import g from "../../conceitos/conceitos.module.css";
import VoltarInicio from "@/components/VoltarInicio";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "Painel do Avalia Aqui",
  robots: { index: false, follow: false },
};

export default function PaginaPainelAvalia() {
  return (
    <>
      <Header />
      <main id="conteudo" className={g.pagina}>
        <header className={g.cabeca}>
          <VoltarInicio />
          <span className="label">Avalia Aqui</span>
          <h1 className={g.titulo}>Suas avaliações.</h1>
        </header>
        <PainelAvalia />
      </main>
    </>
  );
}
