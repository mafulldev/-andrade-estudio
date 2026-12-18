// Avalia Aqui (produto 5 da Fase 2). Nesta etapa é grátis: plaquinha de
// balcão com QR para a avaliação no Google e a demonstração do fluxo do
// plano completo (recado privado + painel). Segue a regra do Google: o
// convite para avaliar é igual para todo cliente, qualquer que seja a nota.

import type { Metadata } from "next";
import Link from "next/link";
import PlaquinhaAvalia from "@/components/avalia/PlaquinhaAvalia";
import DemoAvaliacao from "@/components/avalia/DemoAvaliacao";
import RodapeLegal from "@/components/RodapeLegal";
import { BotaoLinha } from "@/components/Botoes";
import { formatarPreco, produtoPorSlug } from "@/lib/loja";
import g from "../conceitos/conceitos.module.css";
import l from "../loja/loja.module.css";
import VoltarInicio from "@/components/VoltarInicio";
import Header from "@/components/Header";

export const metadata: Metadata = {
  alternates: { canonical: "/avalia" },
  title: "Avalia Aqui: QR de avaliação no Google grátis",
  description:
    "Plaquinha de balcão com QR Code que leva o cliente direto para avaliar o seu negócio no Google. Grátis, pronta para imprimir, dentro das regras do Google.",
};

export default function PaginaAvalia() {
  const produto = produtoPorSlug("avalia-aqui");
  const preco = produto ? formatarPreco(produto) : "";
  return (
    <>
      <Header />
      <main id="conteudo" className={g.pagina}>
        <header className={g.cabeca}>
          <VoltarInicio />
          <span className="label">Avalia Aqui · grátis</span>
          <h1 className={g.titulo}>Mais avaliações no Google com uma plaquinha no balcão.</h1>
          <p className="mudo">
            Para salão, restaurante, loja, oficina e todo negócio com balcão.
            O cliente aponta a câmera e cai direto na tela de avaliação do seu
            perfil no Google. Sem aplicativo e sem cadastro.
          </p>
        </header>

        <section className={g.secao} aria-labelledby="t-placa">
          <h2 id="t-placa" className={g.secaoTitulo}>
            Monte a sua plaquinha
          </h2>
          <p className={`mudo ${g.secaoDesc}`}>
            Cole o link de avaliação do seu Perfil da Empresa no Google, confira a
            prévia e imprima. Cabe num display de acrílico A6.
          </p>
          <PlaquinhaAvalia />
        </section>

        <section className={g.secao} aria-labelledby="t-link">
          <h2 id="t-link" className={g.secaoTitulo}>
            Onde pegar o link de avaliação
          </h2>
          <ol className={l.passos}>
            <li>Entre no Google com a conta que administra o perfil do seu negócio.</li>
            <li>Pesquise o nome do negócio e abra o painel do seu perfil.</li>
            <li>Toque em &quot;Pedir avaliações&quot; (ou &quot;Receber mais avaliações&quot;).</li>
            <li>Copie o link que aparece e cole no campo acima.</li>
          </ol>
        </section>

        <section className={g.secao} aria-labelledby="t-demo">
          <span className="label">Plano completo · {preco}</span>
          <h2 id="t-demo" className={g.secaoTitulo}>
            O cliente avalia no Google e, se quiser, fala só com você.
          </h2>
          <p className={`mudo ${g.secaoDesc}`}>
            No plano completo, o QR abre uma página do seu negócio: o cliente dá
            a nota, recebe o convite para o Google e pode mandar um recado
            privado, que chega na hora para você. Seu painel mostra as notas da
            semana. Toque nas estrelas para ver como funciona.
          </p>
          <DemoAvaliacao />
          <p className={`mudo ${g.secaoDesc}`}>
            O Google proíbe mandar só os clientes satisfeitos para avaliar e
            esconder quem não gostou. Aqui todo cliente recebe o mesmo convite,
            e o seu perfil fica protegido.
          </p>
          <BotaoLinha primario href="/avalia/painel" cursor="INICIAR">
            Testar grátis o plano completo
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
