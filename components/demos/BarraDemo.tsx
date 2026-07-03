"use client";

// Barra fixa de toda demo: identifica o modelo como demonstração do
// estúdio, registra demo_view na montagem e demo_quero_click antes de
// levar ao PEDIDO self-service com o modelo já selecionado.

import Link from "next/link";
import { useEffect } from "react";
import { trackEvento } from "@/lib/eventos";
import s from "./barra.module.css";

export default function BarraDemo({ marca }: { marca: string }) {
  useEffect(() => {
    trackEvento("demo_view", { marca });
  }, [marca]);

  return (
    <div
      className={s.barra}
      role="complementary"
      aria-label="Barra de demonstração"
    >
      <span className={s.rotulo}>
        Modelo de demonstração · <strong>ANDRADE</strong> Estúdio
      </span>
      <span className={s.acoes}>
        <Link href="/" className={s.acao}>
          Voltar
        </Link>
        <Link
          href={`/pedido?modelo=${marca.toLowerCase()}`}
          className={`${s.acao} ${s.quero}`}
          onClick={() => trackEvento("demo_quero_click", { marca })}
        >
          Quero este site
        </Link>
      </span>
    </div>
  );
}
