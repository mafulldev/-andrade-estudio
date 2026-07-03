// Galeria de conceitos: peças de demonstração (fictícias) em duas famílias.
// O array CONCEITOS mora em lib/conceitos.ts (fonte única: galeria, estudos
// e selftest E9). Honestidade: demo/conceito, nunca cliente real.

import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { CONCEITOS, type Conceito } from "@/lib/conceitos";
import s from "./conceitos.module.css";

export const metadata: Metadata = {
  title: "Conceitos",
  description:
    "Sistemas funcionais e estudos de interface do ANDRADE, Estúdio digital: demonstrações que exploram produto, linguagem visual, motion e conversão em nichos de alto valor.",
};

function CartaoConceito({ c }: { c: Conceito }) {
  const sistema = c.tipo === "sistema";
  // sistema: o card leva ao ESTUDO (/conceitos/<slug>); a demo direta vira
  // link irmão abaixo (nunca âncora aninhada). site: direto pro HTML.
  const destino = sistema
    ? `/conceitos/${c.slug}`
    : `/trabalhos/${c.slug}/index.html`;
  return (
    <li className={s.item}>
      <a className={s.card} href={destino}>
        <span className={s.thumbWrap}>
          {c.img.endsWith(".svg") ? (
            /* thumb.svg autoral dos sistemas: <img> comum, fora do otimizador */
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              className={`${s.thumb} ${s.thumbCheia}`}
              src={c.img}
              alt=""
              loading="lazy"
            />
          ) : (
            <Image
              className={s.thumb}
              src={c.img}
              alt=""
              fill
              sizes="(max-width: 760px) 100vw, 400px"
            />
          )}
          <span className={s.tag}>
            {sistema ? "demo funcional" : "conceito"}
          </span>
        </span>
        <span className={s.corpo}>
          <span className={`label ${s.nicho}`}>{c.nicho}</span>
          <h3 className={s.nome}>{c.nome}</h3>
          <p className={s.desc}>{c.desc}</p>
          <span className={s.stack}>{c.stack}</span>
          <span className={s.ver} aria-hidden="true">
            {sistema ? "Ver o estudo e a demo" : "Ver ao vivo"}
            <svg
              viewBox="0 0 24 24"
              width="13"
              height="13"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path
                d="M7 17 17 7M9 7h8v8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </span>
      </a>
      {sistema && (
        <a
          className={s.linkDemo}
          href={`/trabalhos/${c.slug}/index.html`}
          aria-label={`Abrir a demonstração de ${c.nome} direto`}
        >
          Abrir a demo direto
        </a>
      )}
    </li>
  );
}

export default function PaginaConceitos() {
  const sistemas = CONCEITOS.filter((c) => c.tipo === "sistema");
  const sites = CONCEITOS.filter((c) => c.tipo === "site");
  return (
    <main id="conteudo" className={s.pagina}>
      <header className={s.cabeca}>
        <Link
          href="/"
          className="monograma"
          aria-label="ANDRADE, voltar ao site"
        >
          A
        </Link>
        <span className="label">Conceitos</span>
        <h1 className={s.titulo}>Sistemas e estudos.</h1>
        <p className="mudo">
          Peças de demonstração: conceitos fictícios criados para explorar
          produto, linguagem visual, motion e conversão em nichos de alto valor.
          Não são clientes reais, são exercícios de capacidade. Nos sistemas,
          tudo funciona de verdade no navegador, com dados fictícios.
        </p>
      </header>

      {sistemas.length > 0 && (
        <section className={s.secao} aria-labelledby="sec-sistemas">
          <h2 id="sec-sistemas" className={s.secaoTitulo}>
            Sistemas e plataformas
          </h2>
          <p className={`mudo ${s.secaoDesc}`}>
            Demonstrações funcionais: entre e use, direto no navegador.
          </p>
          <ul className={s.grade}>
            {sistemas.map((c) => (
              <CartaoConceito key={c.slug} c={c} />
            ))}
          </ul>
        </section>
      )}

      <section className={s.secao} aria-labelledby="sec-sites">
        <h2 id="sec-sites" className={s.secaoTitulo}>
          Estudos de interface
        </h2>
        <ul className={s.grade}>
          {sites.map((c) => (
            <CartaoConceito key={c.slug} c={c} />
          ))}
        </ul>
      </section>

      <footer className={s.rodape}>
        <Link href="/" className="label">
          Voltar ao estúdio
        </Link>
      </footer>
    </main>
  );
}
