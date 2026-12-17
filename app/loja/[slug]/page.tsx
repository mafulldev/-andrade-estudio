// Página de um produto da Loja: foto, preço, o que inclui, demonstração ao
// vivo e o formulário de compra. Só produtos disponíveis têm página.

import Link from "next/link";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import {
  PRODUTOS,
  ROTULO_TIPO,
  formatarPreco,
  produtoPorSlug,
} from "@/lib/loja";
import g from "../../conceitos/conceitos.module.css";
import s from "../loja.module.css";
import VoltarInicio from "@/components/VoltarInicio";
import Header from "@/components/Header";
import FormCompra from "@/components/loja/FormCompra";

export function generateStaticParams() {
  return PRODUTOS.filter((p) => p.acao === "comprar" || (p.acao === "assinar" && p.pagina)).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = produtoPorSlug(slug);
  if (!p || p.acao !== "comprar") return {};
  return {
    title: `${p.categoria === "template" ? "Template " : ""}${p.nome}, site para ${p.nicho.toLowerCase()}`,
    description: `${p.resumo} ${formatarPreco(p)}, ${p.prazo.toLowerCase()}.`,
  };
}

export default async function PaginaProduto({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = produtoPorSlug(slug);
  if (p?.acao === "assinar" && p.pagina) permanentRedirect(p.pagina);
  if (!p || p.acao !== "comprar") notFound();
  const template = p.categoria === "template";
  const alt = p.alternativa ? produtoPorSlug(p.alternativa) : undefined;

  return (
    <>
      <Header />
      <main id="conteudo" className={g.pagina}>
        <header className={g.cabeca}>
          <VoltarInicio />
          <Link href="/loja" className="label">
            Loja · {ROTULO_TIPO[p.tipo]}
          </Link>
        </header>

        <section className={s.produto} aria-labelledby="nome-produto">
          {p.img ? (
            <a
              className={s.foto}
              href={p.demo}
              target="_blank"
              rel="noopener"
              aria-label={`Abrir a demonstração ao vivo de ${p.nome}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.img} alt="" />
            </a>
          ) : null}
          <div className={s.lado}>
            <span className="label">{p.nicho}</span>
            <h1 id="nome-produto" className={s.nomeProduto}>
              {template ? `Template ${p.nome}` : p.nome}
            </h1>
            <p className="mudo">{p.resumo}</p>
            <div>
              <div className={s.precoGrande}>{formatarPreco(p)}</div>
              <p className={s.condicao}>
                {template
                  ? `Pagamento único no Pix ou no cartão. ${p.prazo}.`
                  : `Pagamento único no Pix ou no cartão. ${p.prazo} depois do envio do seu material.`}
              </p>
            </div>
            <ul className={s.inclui}>
              {p.inclui.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
            {alt ? (
              <p className={s.alternativa}>
                {template
                  ? "Prefere que o estúdio faça tudo por você? "
                  : "Quer editar e publicar você mesmo? "}
                <Link href={`/loja/${alt.slug}`}>
                  {template ? "Site pronto personalizado" : "Template"} por{" "}
                  {formatarPreco(alt)}
                </Link>
              </p>
            ) : null}
            {p.demo ? (
              <a
                className={`label ${s.demoLink} voltar-inicio`}
                href={p.demo}
                target="_blank"
                rel="noopener"
              >
                Ver a demonstração ao vivo <span aria-hidden="true">{"↗"}</span>
              </a>
            ) : null}
          </div>
        </section>

        <section className={s.compra} aria-labelledby="titulo-compra">
          <div className={s.lado}>
            <span className="label">Comprar</span>
            <h2 id="titulo-compra" className={g.secaoTitulo}>
              Como funciona a compra
            </h2>
            {template ? (
              <ol className={s.passos}>
                <li>Você preenche os dados e paga no Mercado Pago.</li>
                <li>
                  Assim que o pagamento é aprovado, recebe por e-mail o link
                  para baixar os arquivos do site e o guia em português.
                </li>
                <li>Troca textos, fotos e cores seguindo o guia.</li>
                <li>Publica de graça com o passo a passo incluído.</li>
              </ol>
            ) : (
              <ol className={s.passos}>
                <li>Você preenche os dados e paga no Mercado Pago.</li>
                <li>
                  Em até 1 dia útil o estúdio pede a sua logo, as fotos e os
                  textos pelo WhatsApp ou e-mail.
                </li>
                <li>Recebe a prévia com a sua marca e pede um ajuste.</li>
                <li>O site vai ao ar com domínio e acessos em seu nome.</li>
              </ol>
            )}
          </div>
          <FormCompra
            slug={p.slug}
            nome={template ? `o template ${p.nome}` : p.nome}
            preco={formatarPreco(p)}
          />
        </section>
      </main>
    </>
  );
}
