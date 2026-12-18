// Página por segmento (/sites/<slug>): responde a quem procura no Google
// "site para barbearia", "site para dentista" etc. Mesmo visual das páginas
// de estudo (estudo.module.css), dados de lib/segmentos.ts e preços reais da
// Loja. O diagnóstico chega pré-preenchido com o segmento e o lead entra no
// admin marcado com a origem "sites-<slug>".

import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CIDADES, SEGMENTOS_PAGINA, segmentoPorSlug } from "@/lib/segmentos";
import { formatarPreco, produtoPorSlug } from "@/lib/loja";
import { BotaoCircular, BotaoLinha } from "@/components/Botoes";
import Eyebrow from "@/components/Eyebrow";
import { IcoLosango } from "@/components/Icones";
import Header from "@/components/Header";
import VoltarInicio from "@/components/VoltarInicio";
import RodapeLegal from "@/components/RodapeLegal";
import s from "../../conceitos/[slug]/estudo.module.css";

const SITE = "https://www.andradestudio.dev.br";

export const dynamicParams = false;

export function generateStaticParams() {
  return SEGMENTOS_PAGINA.map((p) => ({ segmento: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ segmento: string }>;
}): Promise<Metadata> {
  const { segmento } = await params;
  const p = segmentoPorSlug(segmento);
  if (!p) return {};
  return {
    title: p.tituloSeo,
    description: p.descricaoSeo,
    alternates: { canonical: `/sites/${p.slug}` },
    openGraph: { title: p.tituloSeo, description: p.descricaoSeo, type: "website", url: `/sites/${p.slug}` },
  };
}

export default async function PaginaSegmento({
  params,
}: {
  params: Promise<{ segmento: string }>;
}) {
  const { segmento } = await params;
  const p = segmentoPorSlug(segmento);
  if (!p) notFound();
  const site = produtoPorSlug(p.produtoSite);
  const template = produtoPorSlug(p.produtoTemplate);
  if (!site || !template) notFound();

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: p.rotulo,
      serviceType: "Criação de site",
      description: p.descricaoSeo,
      provider: { "@type": "ProfessionalService", name: "ANDRADE, Estúdio digital", url: SITE },
      areaServed: CIDADES.map((c) => ({ "@type": "City", name: c })),
      offers: [
        { "@type": "Offer", name: `Site pronto ${site.nome}`, price: site.precoCentavos / 100, priceCurrency: "BRL", url: `${SITE}/loja/${site.slug}` },
        { "@type": "Offer", name: `Template ${template.nome}`, price: template.precoCentavos / 100, priceCurrency: "BRL", url: `${SITE}/loja/${template.slug}` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: p.perguntas.map((q) => ({
        "@type": "Question",
        name: q.pergunta,
        acceptedAnswer: { "@type": "Answer", text: q.resposta },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Sites por segmento", item: `${SITE}/sites` },
        { "@type": "ListItem", position: 2, name: p.rotulo, item: `${SITE}/sites/${p.slug}` },
      ],
    },
  ];

  const outros = SEGMENTOS_PAGINA.filter((o) => o.slug !== p.slug);

  return (
    <>
      <Header />
      <main id="conteudo" className={s.pagina}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

        <header className={s.cabeca}>
          <VoltarInicio />
          <nav className={s.trilha} aria-label="Trilha">
            <Link href="/sites">Sites por segmento</Link>
            <span aria-hidden="true">/</span>
            <span>{p.rotulo}</span>
          </nav>
          <h1 className={s.titulo}>{p.tituloSeo}.</h1>
          <span className={s.tagHonesta}>
            {CIDADES.slice(0, 4).join(", ")} e região · atendimento remoto para todo o Brasil
          </span>
        </header>

        <figure className={s.figura}>
          {/* foto da demonstração, servida como arquivo estático */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.demo.img} alt={`Demonstração ${p.demo.nome}, ${p.rotulo.toLowerCase()} feito pela ANDRADE`} />
        </figure>

        <section className={s.secao} aria-labelledby="sec-dor">
          <Eyebrow num="01">O problema</Eyebrow>
          <h2 id="sec-dor" className={s.secaoTitulo}>O que acontece hoje</h2>
          <p className={s.paragrafo}>{p.dor}</p>
        </section>

        <section className={s.secao} aria-labelledby="sec-faz">
          <Eyebrow num="02">A solução</Eyebrow>
          <h2 id="sec-faz" className={s.secaoTitulo}>O que o site faz</h2>
          <ul className={s.provas}>
            {p.faz.map((f, i) => (
              <li key={f} className={s.prova}>
                <IcoLosango size={14} />
                <p className={i === 0 ? s.provaRotulo : s.provaTexto}>{f}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={s.secao} aria-labelledby="sec-preco">
          <Eyebrow num="03">Preço</Eyebrow>
          <h2 id="sec-preco" className={s.secaoTitulo}>Quanto custa</h2>
          <div className={s.numeros}>
            <div className={s.numero}>
              <p className={s.numeroValor}>{formatarPreco(site)}</p>
              <p className={s.numeroRotulo}>Site pronto {site.nome}, com a sua marca, publicado em seu nome</p>
              <p className={s.numeroData}>{site.prazo}</p>
            </div>
            <div className={s.numero}>
              <p className={s.numeroValor}>{formatarPreco(template)}</p>
              <p className={s.numeroRotulo}>Template {template.nome}: o código para você mesmo editar e publicar</p>
              <p className={s.numeroData}>download na hora</p>
            </div>
            <div className={s.numero}>
              <p className={s.numeroValor}>Sob medida</p>
              <p className={s.numeroRotulo}>Precisa de algo diferente? O diagnóstico estima preço e prazo em minutos</p>
              <p className={s.numeroData}>sem compromisso</p>
            </div>
          </div>
        </section>

        <section className={s.secao} aria-labelledby="sec-perguntas">
          <Eyebrow num="04">Dúvidas</Eyebrow>
          <h2 id="sec-perguntas" className={s.secaoTitulo}>Perguntas frequentes</h2>
          <div className={s.decisoes}>
            {p.perguntas.map((q) => (
              <div key={q.pergunta} className={s.decisao}>
                <p className={s.decisaoTitulo}>{q.pergunta}</p>
                <p className={s.decisaoTexto}>{q.resposta}</p>
              </div>
            ))}
          </div>
        </section>

        <div className={s.ctas}>
          <BotaoCircular href={`/diagnostico?segmento=${p.slug}`} cheio>
            Estimar o meu site
          </BotaoCircular>
          <BotaoLinha href={p.demo.url}>Ver a demonstração {p.demo.nome}</BotaoLinha>
          <BotaoLinha href={`/loja/${site.slug}`}>Comprar o site pronto</BotaoLinha>
          <p className={s.ctaNota}>
            A demonstração usa dados fictícios. O diagnóstico chega pré-preenchido
            para {p.plural} e mostra a faixa de preço e o prazo na hora.
          </p>
        </div>

        <section className={s.secao} aria-labelledby="sec-outros">
          <h2 id="sec-outros" className={s.secaoTitulo}>Outros segmentos</h2>
          <p className={s.paragrafo}>
            {outros.map((o, i) => (
              <span key={o.slug}>
                <Link href={`/sites/${o.slug}`}>{o.rotulo}</Link>
                {i < outros.length - 1 ? " · " : ""}
              </span>
            ))}
          </p>
        </section>

        <footer className={s.rodape}>
          <Link href="/sites" className="label">Todos os segmentos</Link>
          <Link href="/raio-x" className="label">Já tenho site: fazer o Raio-X grátis</Link>
        </footer>
      </main>
      <RodapeLegal />
    </>
  );
}
