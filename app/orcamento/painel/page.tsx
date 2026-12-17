// Painel do plano completo do Orçamento com Pix. Fora do sitemap e sem indexação.

import type { Metadata } from "next";
import PainelOrcamento from "@/components/orcamento/PainelOrcamento";
import g from "../../conceitos/conceitos.module.css";
import VoltarInicio from "@/components/VoltarInicio";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "Painel de orçamentos",
  robots: { index: false, follow: false },
};

export default function PaginaPainelOrcamento() {
  return (
    <>
      <Header />
      <main id="conteudo" className={g.pagina}>
        <header className={g.cabeca}>
          <VoltarInicio />
          <span className="label">Orçamento com Pix</span>
          <h1 className={g.titulo}>Seus orçamentos.</h1>
        </header>
        <PainelOrcamento />
      </main>
    </>
  );
}
