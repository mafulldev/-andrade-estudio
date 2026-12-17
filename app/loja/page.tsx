// LOJA: vitrine do que se compra direto pelo site. Reusa o visual da
// galeria (conceitos.module.css) para manter a direção do site; os dados e
// os preços moram em lib/loja.ts.

import Link from "next/link";
import type { Metadata } from "next";
import {
  CATEGORIAS,
  PRODUTOS,
  ROTULO_TIPO,
  formatarPreco,
  type Produto,
} from "@/lib/loja";
import g from "../conceitos/conceitos.module.css";
import s from "./loja.module.css";
import VoltarInicio from "@/components/VoltarInicio";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "Loja de sites prontos",
  description:
    "Templates a partir de R$ 290, sites prontos personalizados a partir de R$ 990 e projetos estruturados a partir de R$ 6.500. Barbearia, mercadinho, clínica, pilates, oficina, restaurante, advocacia, serviços e imobiliária.",
};

function Seta() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CartaoProduto({ p }: { p: Produto }) {
  const conteudo = (
    <>
      {p.img ? (
        <span className={g.thumbWrap}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className={`${g.thumb} ${g.thumbCheia}`}
            src={p.img}
            alt=""
            loading="lazy"
          />
          <span className={g.tag}>{ROTULO_TIPO[p.tipo]}</span>
        </span>
      ) : null}
      <span className={g.corpo}>
        <span className={`label ${g.nicho}`}>{p.nicho}</span>
        <h3 className={g.nome}>{p.nome}</h3>
        <p className={g.desc}>{p.resumo}</p>
        <span className={s.precoLinha}>
          <span className={s.preco}>{formatarPreco(p)}</span>
          {p.acao === "em-breve" || p.acao === "assinar" ? (
            <span className={s.emBreve}>
              {p.acao === "assinar" ? "Teste grátis" : "Em breve"}
            </span>
          ) : (
            <span className={s.prazoCurto}>{p.prazo}</span>
          )}
        </span>
        {p.acao !== "em-breve" || p.pagina ? (
          <span className={g.ver} aria-hidden="true">
            {p.acao === "comprar"
              ? "Ver detalhes e comprar"
              : p.acao === "proposta"
                ? "Pedir proposta"
                : "Testar grátis"}
            <Seta />
          </span>
        ) : null}
      </span>
    </>
  );
  return (
    <li className={g.item}>
      {p.acao === "comprar" ? (
        <Link className={g.card} href={`/loja/${p.slug}`}>
          {conteudo}
        </Link>
      ) : p.acao === "proposta" ? (
        <Link className={g.card} href={`/diagnostico?origem=loja-${p.slug}`}>
          {conteudo}
        </Link>
      ) : p.pagina ? (
        <Link className={`${g.card} ${s.cardSemFoto}`} href={p.pagina}>
          {conteudo}
        </Link>
      ) : (
        <div className={`${g.card} ${s.cardSemFoto}`}>{conteudo}</div>
      )}
    </li>
  );
}

export default function PaginaLoja() {
  return (
    <>
      <Header />
      <main id="conteudo" className={g.pagina}>
        <header className={g.cabeca}>
          <VoltarInicio />
          <span className="label">Loja</span>
          <h1 className={g.titulo}>Sites prontos para o seu negócio.</h1>
          <p className="mudo">
            Três níveis, do template que você mesmo edita ao projeto completo
            que vende sozinho. Veja a demonstração ao vivo e pague aqui mesmo,
            no Pix ou no cartão. Templates a partir de R$ 290, sites prontos a
            partir de R$ 990.
          </p>
        </header>

        <nav className={s.filtros} aria-label="Categorias da loja">
          {CATEGORIAS.map((c) => (
            <a key={c.id} href={`#${c.id}`} className="label">
              {c.nivel} · {c.titulo}
            </a>
          ))}
          <Link href="/diagnostico" className="label">
            Precisa de algo sob medida?
          </Link>
        </nav>

        {CATEGORIAS.map((c) => (
          <section
            key={c.id}
            id={c.id}
            className={g.secao}
            aria-labelledby={`t-${c.id}`}
          >
            <span className="label">
              {c.nivel} · {c.faixa}
            </span>
            <h2 id={`t-${c.id}`} className={g.secaoTitulo}>
              {c.titulo}
            </h2>
            <p className={`mudo ${g.secaoDesc}`}>{c.desc}</p>
            <dl className={s.nivelInfo}>
              <div>
                <dt className="label">Retorno para o seu negócio</dt>
                <dd>{c.retorno}</dd>
              </div>
              <div>
                <dt className="label">Como funciona</dt>
                <dd>{c.dificuldade}</dd>
              </div>
            </dl>
            <ul className={g.grade}>
              {PRODUTOS.filter((p) => p.categoria === c.categoria)
                .sort((x, y) => x.precoCentavos - y.precoCentavos)
                .map((p) => (
                  <CartaoProduto key={p.slug} p={p} />
                ))}
            </ul>
          </section>
        ))}

        <footer className={g.rodape}>
          <Link href="/diagnostico" className="label">
            Quero um projeto sob medida
          </Link>
          <Link href="/" className="label">
            Voltar à página inicial
          </Link>
        </footer>
      </main>
    </>
  );
}
