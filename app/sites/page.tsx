// Índice das páginas por segmento: o hub que o Google rastreia e que liga
// cada /sites/<slug>. Mesmo visual do Portfólio (conceitos.module.css).

import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import VoltarInicio from "@/components/VoltarInicio";
import RodapeLegal from "@/components/RodapeLegal";
import { SEGMENTOS_PAGINA } from "@/lib/segmentos";
import s from "../conceitos/conceitos.module.css";

export const metadata: Metadata = {
  title: "Sites por segmento",
  description:
    "Site para barbearia, dentista, mercadinho, pilates, oficina, restaurante, clínica, advocacia, prestador de serviços e imobiliária. Sumaré e região.",
  alternates: { canonical: "/sites" },
};

export default function PaginaSites() {
  return (
    <>
      <Header />
      <main id="conteudo" className={s.pagina}>
        <header className={s.cabeca}>
          <VoltarInicio />
          <span className="label">Sites por segmento</span>
          <h1 className={s.titulo}>Um site pensado para o seu tipo de negócio.</h1>
          <p className="mudo">
            Cada segmento tem uma demonstração funcionando, preço fechado e o
            que o site faz pelo seu dia a dia. Escolha o seu.
          </p>
        </header>

        <section className={s.secao} aria-labelledby="t-segmentos">
          <h2 id="t-segmentos" className={s.secaoTitulo}>
            Segmentos
          </h2>
          <ul className={s.grade}>
            {SEGMENTOS_PAGINA.map((p) => (
              <li key={p.slug} className={s.item}>
                <Link className={s.card} href={`/sites/${p.slug}`}>
                  <span className={s.thumbWrap}>
                    {/* foto da demonstração, servida como arquivo estático */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className={`${s.thumb} ${s.thumbCheia}`}
                      src={p.demo.img}
                      alt={`Demonstração ${p.demo.nome}, ${p.rotulo.toLowerCase()}`}
                      loading="lazy"
                    />
                  </span>
                  <span className={s.corpo}>
                    <span className={`label ${s.nicho}`}>{p.plural}</span>
                    <h3 className={s.nome}>{p.rotulo}</h3>
                    <p className={s.desc}>{p.faz[0]}.</p>
                    <span className={s.ver} aria-hidden="true">
                      Ver preço e demonstração
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <footer className={s.rodape}>
          <Link href="/diagnostico" className="label">
            Meu segmento não está aqui: estimar sob medida
          </Link>
          <Link href="/raio-x" className="label">
            Já tenho site: fazer o Raio-X grátis
          </Link>
        </footer>
      </main>
      <RodapeLegal />
    </>
  );
}
