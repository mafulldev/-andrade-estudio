// Raio-X de Sites: ferramenta grátis que mede o site do visitante e entrega
// um relatório em linguagem simples. Porta de entrada do funil: o botão final
// leva ao diagnóstico com a origem "raio-x" (lead marcado no admin).
// Visual do site preservado: reusa o CSS da galeria e os componentes da casa.

import type { Metadata } from "next";
import Link from "next/link";
import RaioX from "@/components/raiox/RaioX";
import RodapeLegal from "@/components/RodapeLegal";
import s from "../conceitos/conceitos.module.css";
import VoltarInicio from "@/components/VoltarInicio";
import Header from "@/components/Header";

export const metadata: Metadata = {
  alternates: { canonical: "/raio-x" },
  title: "Raio-X de Sites",
  description:
    "Cole o endereço do seu site e receba grátis, em segundos, uma nota de 0 a 100 e o que faz você perder clientes: Google, celular, velocidade e contato.",
};

export default function PaginaRaioX() {
  return (
    <>
      <Header />
      <main id="conteudo" className={s.pagina}>
        <header className={s.cabeca}>
          <VoltarInicio />
          <span className="label">Raio-X de Sites · grátis</span>
          <h1 className={s.titulo}>Seu site está perdendo clientes?</h1>
          <p className="mudo">
            Cole o endereço e, em segundos, o Raio-X mede o que importa para
            quem vende: se o Google encontra, se abre bem no celular, se é
            rápido, se é fácil chamar no WhatsApp e se passa confiança. Você
            recebe uma nota de 0 a 100 e os três ajustes que mais trazem
            clientes.
          </p>
        </header>
        <RaioX />
      </main>
      <RodapeLegal />
    </>
  );
}
