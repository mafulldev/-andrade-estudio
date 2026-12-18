// Estúdio de Posts com IA (produto 4 da Fase 2). Nesta etapa a ferramenta é
// grátis: 8 posts do mês com legenda, hashtags e ideia de foto. O plano
// mensal (calendário completo, mais gerações) vai para o diagnóstico.

import type { Metadata } from "next";
import Link from "next/link";
import EstudioPosts from "@/components/posts/EstudioPosts";
import RodapeLegal from "@/components/RodapeLegal";
import { BotaoLinha } from "@/components/Botoes";
import { formatarPreco, produtoPorSlug } from "@/lib/loja";
import g from "../conceitos/conceitos.module.css";
import l from "../loja/loja.module.css";
import VoltarInicio from "@/components/VoltarInicio";
import Header from "@/components/Header";

export const metadata: Metadata = {
  alternates: { canonical: "/posts" },
  title: "Estúdio de Posts com IA grátis",
  description:
    "Calendário de posts do Instagram para o seu negócio: datas comemorativas do mês, legendas no seu tom, hashtags e ideia de foto. Grátis e sem cadastro.",
};

export default function PaginaPosts() {
  const produto = produtoPorSlug("estudio-posts");
  const preco = produto ? formatarPreco(produto) : "";
  return (
    <>
      <Header />
      <main id="conteudo" className={g.pagina}>
        <header className={g.cabeca}>
          <VoltarInicio />
          <span className="label">Estúdio de Posts com IA · grátis</span>
          <h1 className={g.titulo}>Os posts do mês do seu negócio, prontos em um minuto.</h1>
          <p className="mudo">
            Para quem tem loja, salão, consultório ou serviço e nunca sabe o que
            postar. Você conta o que vende, a IA monta 8 posts com data,
            formato, legenda, hashtags e ideia de foto, já com as datas
            comemorativas do mês.
          </p>
        </header>

        <section className={g.secao} aria-labelledby="t-gerar">
          <h2 id="t-gerar" className={g.secaoTitulo}>
            Gere o seu calendário
          </h2>
          <p className={`mudo ${g.secaoDesc}`}>
            Sem cadastro. Quanto mais você contar sobre o negócio, melhores as
            legendas. Nada é inventado: preço e promoção ficam para você completar.
          </p>
          <EstudioPosts />
        </section>

        <section className={g.secao} aria-labelledby="t-como">
          <h2 id="t-como" className={g.secaoTitulo}>
            Como usar no dia a dia
          </h2>
          <ol className={l.passos}>
            <li>Gere o calendário no começo do mês e tire as fotos da semana de uma vez.</li>
            <li>No dia do post, copie a legenda e publique pelo próprio Instagram.</li>
            <li>Complete os trechos entre colchetes, como o preço ou a novidade da semana.</li>
            <li>Responda os comentários no mesmo dia: é isso que faz o post chegar a mais gente.</li>
          </ol>
        </section>

        <section className={g.secao} aria-labelledby="t-plano">
          <span className="label">Plano mensal · {preco}</span>
          <h2 id="t-plano" className={g.secaoTitulo}>
            Calendário completo todo mês, com o seu negócio salvo.
          </h2>
          <p className={`mudo ${g.secaoDesc}`}>
            No plano mensal você gera até 4 calendários por mês, com até 20
            posts cada. Tudo fica salvo: edite qualquer legenda, marque o que
            já postou e o perfil do negócio fica guardado. O primeiro
            calendário é grátis para testar.
          </p>
          <BotaoLinha primario href="/posts/painel" cursor="INICIAR">
            Testar grátis o plano mensal
          </BotaoLinha>
        </section>

        <footer className={g.rodape}>
          <Link href="/loja" className="label">
            Ver a loja
          </Link>
          <Link href="/" className="label">
            Voltar à página inicial
          </Link>
        </footer>
      </main>
      <RodapeLegal />
    </>
  );
}
