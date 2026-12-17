// PORTFÓLIO: tudo o que o estúdio já construiu, num lugar só. Junta as
// antigas páginas /negocios-locais e /conceitos (que redirecionam para cá)
// e os 5 modelos de apresentação. Cada peça leva à demonstração ao vivo e
// à compra na Loja. Honestidade: negócios e dados fictícios.

import Link from "next/link";
import type { Metadata } from "next";
import { CONCEITOS } from "@/lib/conceitos";
import { NEGOCIOS } from "@/lib/negocios";
import { SETORES } from "@/lib/setores";
import { PRODUTOS } from "@/lib/loja";
import {
  CartaoConceito,
  CartaoModelo,
  CartaoNegocio,
  type Modelo,
} from "@/components/portfolio/Cartoes";
import s from "../conceitos/conceitos.module.css";
import l from "../loja/loja.module.css";
import VoltarInicio from "@/components/VoltarInicio";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "Portfólio",
  description:
    "Sites e sistemas do ANDRADE, Estúdio digital: sites completos para negócios locais, modelos de apresentação por segmento, sistemas funcionais e estudos de interface. Tudo navegável ao vivo.",
};

const MODELOS: Modelo[] = PRODUTOS.filter(
  (p) => p.tipo === "site-apresentacao",
).map((p) => ({
  slug: p.slug,
  nome: p.nome,
  nicho: p.nicho,
  desc: p.resumo,
  img: p.img ?? "",
}));

const SECOES = [
  { id: "negocios-locais", titulo: "Sites de negócios locais" },
  { id: "sistemas-setor", titulo: "Sistemas por setor" },
  { id: "modelos", titulo: "Modelos de apresentação" },
  { id: "sistemas", titulo: "Sistemas e plataformas" },
  { id: "estudos", titulo: "Estudos de interface" },
];

export default function PaginaPortfolio() {
  const sistemas = CONCEITOS.filter((c) => c.tipo === "sistema");
  const estudos = CONCEITOS.filter((c) => c.tipo === "site");
  return (
    <>
      <Header />
      <main id="conteudo" className={s.pagina}>
        <header className={s.cabeca}>
          <VoltarInicio />
          <span className="label">Portfólio</span>
          <h1 className={s.titulo}>Tudo o que o estúdio já construiu.</h1>
          <p className="mudo">
            Sites e sistemas completos, navegáveis agora. Os negócios são
            fictícios e os dados ficam só no seu navegador. Gostou de algum?
            Os sites estão à venda na loja, como template ou personalizados
            com a sua marca.
          </p>
        </header>

        <nav className={l.filtros} aria-label="Partes do portfólio">
          {SECOES.map((sec) => (
            <a key={sec.id} href={`#${sec.id}`} className="label">
              {sec.titulo}
            </a>
          ))}
          <Link href="/loja" className="label">
            Ir para a loja
          </Link>
        </nav>

        <section
          id="negocios-locais"
          className={s.secao}
          aria-labelledby="t-negocios"
        >
          <h2 id="t-negocios" className={s.secaoTitulo}>
            Sites de negócios locais
          </h2>
          <p className={`mudo ${s.secaoDesc}`}>
            O cliente agenda, pede ou orça sozinho, e o dono acompanha tudo no
            painel. Cada card abre o site; os links abaixo abrem o lado do dono.
          </p>
          <ul className={s.grade}>
            {NEGOCIOS.map((n) => (
              <CartaoNegocio key={n.slug} n={n} />
            ))}
          </ul>
        </section>

        <section
          id="sistemas-setor"
          className={s.secao}
          aria-labelledby="t-setores"
        >
          <h2 id="t-setores" className={s.secaoTitulo}>
            Sistemas por setor
          </h2>
          <p className={`mudo ${s.secaoDesc}`}>
            Para negócios em que o atendimento trava numa conta: orçamento
            técnico, preço por lote, rota da semana. O site faz a conta, o
            cliente decide sozinho e a equipe confere no painel. Um projeto
            assim é sob medida.{" "}
            <Link href="/diagnostico">Conte como funciona o seu.</Link>
          </p>
          <ul className={s.grade}>
            {SETORES.map((n) => (
              <CartaoNegocio key={n.slug} n={n} sobMedida />
            ))}
          </ul>
        </section>

        <section id="modelos" className={s.secao} aria-labelledby="t-modelos">
          <h2 id="t-modelos" className={s.secaoTitulo}>
            Modelos de apresentação
          </h2>
          <p className={`mudo ${s.secaoDesc}`}>
            Restaurante, saúde, advocacia, serviços e imobiliário: sites para
            ser encontrado no Google e receber contatos.
          </p>
          <ul className={s.grade}>
            {MODELOS.map((m) => (
              <CartaoModelo key={m.slug} m={m} />
            ))}
          </ul>
        </section>

        {sistemas.length > 0 && (
          <section id="sistemas" className={s.secao} aria-labelledby="t-sistemas">
            <h2 id="t-sistemas" className={s.secaoTitulo}>
              Sistemas e plataformas
            </h2>
            <p className={`mudo ${s.secaoDesc}`}>
              Demonstrações funcionais com estudo de caso: entre e use, direto
              no navegador. Um projeto assim é sob medida.
            </p>
            <ul className={s.grade}>
              {sistemas.map((c) => (
                <CartaoConceito key={c.slug} c={c} />
              ))}
            </ul>
          </section>
        )}

        <section id="estudos" className={s.secao} aria-labelledby="t-estudos">
          <h2 id="t-estudos" className={s.secaoTitulo}>
            Estudos de interface
          </h2>
          <p className={`mudo ${s.secaoDesc}`}>
            Conceitos fictícios que exploram linguagem visual, motion e
            conversão em nichos de alto valor.
          </p>
          <ul className={s.grade}>
            {estudos.map((c) => (
              <CartaoConceito key={c.slug} c={c} />
            ))}
          </ul>
        </section>

        <footer className={s.rodape}>
          <Link href="/loja" className="label">
            Comprar um site pronto
          </Link>
          <Link href="/diagnostico" className="label">
            Fazer um projeto sob medida
          </Link>
        </footer>
      </main>
    </>
  );
}
