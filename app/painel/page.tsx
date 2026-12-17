// Painel do dono do Atendente com IA. Fora do sitemap e sem indexação.

import type { Metadata } from "next";
import PainelDono from "@/components/painel/PainelDono";
import g from "../conceitos/conceitos.module.css";
import VoltarInicio from "@/components/VoltarInicio";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "Painel do atendente",
  robots: { index: false, follow: false },
};

export default function PaginaPainel() {
  return (
    <>
      <Header />
      <main id="conteudo" className={g.pagina}>
        <header className={g.cabeca}>
          <VoltarInicio />
          <span className="label">Atendente com IA</span>
          <h1 className={g.titulo}>Painel do seu atendente.</h1>
        </header>
        <PainelDono />
      </main>
    </>
  );
}
