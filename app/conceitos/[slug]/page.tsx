// Estudo de caso de um sistema demonstrativo: problema da vertical, o que a
// demo prova, decisões técnicas e números MEDIDOS (o peso do arquivo é lido
// do disco em build). Honestidade: estudo exploratório, nunca cliente real.
// SSG puro: generateStaticParams cobre só os sistemas; o resto é 404.

import { statSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CONCEITOS } from "@/lib/conceitos";
import { ESTUDOS } from "@/lib/estudos";
import Eyebrow from "@/components/Eyebrow";
import { IcoLosango } from "@/components/Icones";
import { BotaoCircular, BotaoLinha } from "@/components/Botoes";
import s from "./estudo.module.css";
import VoltarInicio from "@/components/VoltarInicio";
import Header from "@/components/Header";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(ESTUDOS).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const estudo = ESTUDOS[slug];
  return {
    title: estudo.tituloSeo,
    description: estudo.descricaoSeo,
    openGraph: {
      title: estudo.tituloSeo,
      description: estudo.descricaoSeo,
      type: "article",
    },
  };
}

export default async function PaginaEstudo({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const estudo = ESTUDOS[slug];
  const conceito = CONCEITOS.find((c) => c.slug === slug);
  if (!estudo || !conceito) notFound();

  // medido em build (SSG total): o peso real do arquivo da demonstração
  const kb = Math.round(
    statSync(join(process.cwd(), "public", "trabalhos", slug, "index.html"))
      .size / 1024,
  );
  const urlDemo = `/trabalhos/${slug}/index.html`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Conceitos",
        item: "https://www.andradestudio.dev.br/conceitos",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: conceito.nome,
        item: `https://www.andradestudio.dev.br/conceitos/${slug}`,
      },
    ],
  };

  return (
    <>
    <Header />
    <main id="conteudo" className={s.pagina}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className={s.cabeca}>
        <VoltarInicio />
        <nav className={s.trilha} aria-label="Trilha">
          <Link href="/portfolio#sistemas">Portfólio</Link>
          <span aria-hidden="true">/</span>
          <span>{conceito.nome}</span>
        </nav>
        <h1 className={s.titulo}>{estudo.tituloSeo}.</h1>
        <span className={s.tagHonesta}>
          estudo exploratório · demo funcional · não é cliente real
        </span>
      </header>

      <figure className={s.figura}>
        {/* thumb.svg autoral do sistema, fora do otimizador de imagem */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={conceito.img} alt={`Interface do sistema ${conceito.nome}`} />
      </figure>

      <section className={s.secao} aria-labelledby="sec-problema">
        <Eyebrow num="01">O problema</Eyebrow>
        <h2 id="sec-problema" className={s.secaoTitulo}>
          {estudo.problema.titulo}
        </h2>
        {estudo.problema.paragrafos.map((p) => (
          <p key={p.slice(0, 24)} className={s.paragrafo}>
            {p}
          </p>
        ))}
      </section>

      <section className={s.secao} aria-labelledby="sec-provas">
        <Eyebrow num="02">O que a demonstração prova</Eyebrow>
        <h2 id="sec-provas" className={s.secaoTitulo}>
          Entre e teste cada um destes pontos.
        </h2>
        <ul className={s.provas}>
          {estudo.provas.map((p) => (
            <li key={p.rotulo} className={s.prova}>
              <IcoLosango size={14} />
              <div>
                <p className={s.provaRotulo}>{p.rotulo}</p>
                <p className={s.provaTexto}>{p.texto}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={s.secao} aria-labelledby="sec-decisoes">
        <Eyebrow num="03">Decisões técnicas</Eyebrow>
        <h2 id="sec-decisoes" className={s.secaoTitulo}>
          Como isto foi construído.
        </h2>
        <div className={s.decisoes}>
          {estudo.decisoes.map((d) => (
            <div key={d.titulo} className={s.decisao}>
              <p className={s.decisaoTitulo}>{d.titulo}</p>
              <p className={s.decisaoTexto}>{d.texto}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={s.secao} aria-labelledby="sec-numeros">
        <Eyebrow num="04">Medido, não prometido</Eyebrow>
        <h2 id="sec-numeros" className={s.secaoTitulo}>
          Números desta demonstração.
        </h2>
        <div className={s.numeros}>
          <div className={s.numero}>
            <p className={s.numeroValor}>{kb} KB</p>
            <p className={s.numeroRotulo}>
              peso total do sistema, em um único arquivo
            </p>
            <p className={s.numeroData}>medido no build</p>
          </div>
          {estudo.numeros.map((n) => (
            <div key={n.rotulo} className={s.numero}>
              <p className={s.numeroValor}>{n.valor}</p>
              <p className={s.numeroRotulo}>{n.rotulo}</p>
              <p className={s.numeroData}>medido em {n.medidoEm}</p>
            </div>
          ))}
        </div>
      </section>

      <div className={s.ctas}>
        <BotaoCircular href={urlDemo} cheio>
          Usar a demonstração
        </BotaoCircular>
        <BotaoLinha href={`/diagnostico?vertical=${slug}`}>
          Quero um sistema assim
        </BotaoLinha>
        <p className={s.ctaNota}>
          A demonstração abre nesta aba, com dados fictícios que ficam só no
          seu navegador. O diagnóstico chega pré-preenchido com esta vertical e
          leva minutos.
        </p>
      </div>

      <footer className={s.rodape}>
        <Link href="/portfolio#sistemas" className="label">
          Voltar aos conceitos
        </Link>
        <Link href="/" className="label">
          Voltar ao estúdio
        </Link>
      </footer>
    </main>
    </>
  );
}
