// Painel do plano mensal do Estúdio de Posts. Fora do sitemap e sem indexação.

import type { Metadata } from "next";
import PainelPosts from "@/components/posts/PainelPosts";
import g from "../../conceitos/conceitos.module.css";
import VoltarInicio from "@/components/VoltarInicio";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "Painel do Estúdio de Posts",
  robots: { index: false, follow: false },
};

export default function PaginaPainelPosts() {
  return (
    <>
      <Header />
      <main id="conteudo" className={g.pagina}>
        <header className={g.cabeca}>
          <VoltarInicio />
          <span className="label">Estúdio de Posts</span>
          <h1 className={g.titulo}>Seus posts do mês.</h1>
        </header>
        <PainelPosts />
      </main>
    </>
  );
}
