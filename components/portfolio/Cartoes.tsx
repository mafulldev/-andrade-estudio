// Cartões do Portfólio (/portfolio): negócios locais, modelos de
// apresentação, sistemas e estudos. Antes moravam em /negocios-locais e
// /conceitos, que agora redirecionam para o Portfólio.

import Image from "next/image";
import { type Conceito } from "@/lib/conceitos";
import { type Negocio } from "@/lib/negocios";
import s from "@/app/conceitos/conceitos.module.css";

export function CartaoConceito({ c }: { c: Conceito }) {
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
              alt={`Tela da demonstração ${c.nome}, ${c.nicho}`}
              loading="lazy"
            />
          ) : (
            <Image
              className={s.thumb}
              src={c.img}
              alt={`Tela da demonstração ${c.nome}, ${c.nicho}`}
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

// sobMedida: demos de "Sistemas por setor" (lib/setores.ts), que não estão
// na loja; o link de compra vira um pedido de diagnóstico.
export function CartaoNegocio({ n, sobMedida = false }: { n: Negocio; sobMedida?: boolean }) {
  const base = `/trabalhos/${n.slug}`;
  return (
    <li className={s.item}>
      <a className={s.card} href={`${base}/index.html`}>
        <span className={s.thumbWrap}>
          {/* foto do próprio site: <img> comum, fora do otimizador */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className={`${s.thumb} ${s.thumbCheia}`}
            src={n.img}
            alt={`Site ${n.nome} para ${n.nicho.toLowerCase()}, demonstração da ANDRADE`}
            loading="lazy"
          />
          <span className={s.tag}>demo funcional</span>
        </span>
        <span className={s.corpo}>
          <span className={`label ${s.nicho}`}>{n.nicho}</span>
          <h3 className={s.nome}>{n.nome}</h3>
          <p className={s.desc}>{n.desc}</p>
          <span className={s.stack}>{n.funciona}</span>
          <span className={s.ver} aria-hidden="true">
            Ver o site ao vivo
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
      {sobMedida ? (
        <a
          className={s.linkDemo}
          href="/diagnostico"
          aria-label={`Pedir um sistema como ${n.nome}, sob medida`}
        >
          Quero um sistema assim, sob medida
        </a>
      ) : (
        <a
          className={s.linkDemo}
          href={`/loja/${n.slug}`}
          aria-label={`Comprar um site como ${n.nome}`}
        >
          Quero um site assim, a partir de R$ 490
        </a>
      )}
      {n.extras.map((e) => (
        <a
          key={e.arquivo}
          className={s.linkDemo}
          href={`${base}/${e.arquivo}`}
          aria-label={`${e.rotulo} de ${n.nome}`}
        >
          {e.rotulo}
        </a>
      ))}
    </li>
  );
}

export type Modelo = {
  slug: string;
  nome: string;
  nicho: string;
  desc: string;
  img: string;
};

export function CartaoModelo({ m }: { m: Modelo }) {
  return (
    <li className={s.item}>
      <a className={s.card} href={`/demos/${m.slug}`}>
        <span className={s.thumbWrap}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className={`${s.thumb} ${s.thumbCheia}`}
            src={m.img}
            alt={`Site ${m.nome} para ${m.nicho.toLowerCase()}, modelo da ANDRADE`}
            loading="lazy"
          />
          <span className={s.tag}>modelo</span>
        </span>
        <span className={s.corpo}>
          <span className={`label ${s.nicho}`}>{m.nicho}</span>
          <h3 className={s.nome}>{m.nome}</h3>
          <p className={s.desc}>{m.desc}</p>
          <span className={s.ver} aria-hidden="true">
            Ver o site ao vivo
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
      <a
        className={s.linkDemo}
        href={`/loja/${m.slug}`}
        aria-label={`Comprar um site como ${m.nome}`}
      >
        Quero um site assim, a partir de R$ 290
      </a>
    </li>
  );
}
