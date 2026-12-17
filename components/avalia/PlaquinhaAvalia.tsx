"use client";

// Plaquinha de balcão com QR que abre a tela de avaliação do Google do
// negócio. Tudo roda no navegador; nada é enviado ao estúdio.

import { useMemo, useState } from "react";
import { CampoLinha } from "@/components/Campos";
import { BotaoLinha } from "@/components/Botoes";
import { gerarQr, qrParaSvgPath } from "@/lib/pix/qr";
import { linkAvaliacao } from "@/lib/avalia/link";
import { trackEvento } from "@/lib/eventos";
import s from "./avalia.module.css";

type Props = {
  /** No painel: o QR aponta para a página do negócio (/a/<slug>). */
  destino?: string;
  nomeInicial?: string;
};

export default function PlaquinhaAvalia({ destino, nomeInicial = "" }: Props = {}) {
  const [nome, setNome] = useState(nomeInicial);
  const [link, setLink] = useState("");
  const [frase, setFrase] = useState("Gostou? Conte para outras pessoas.");

  const valido = useMemo(() => destino ?? linkAvaliacao(link), [link, destino]);
  const qr = useMemo(() => (valido ? qrParaSvgPath(gerarQr(valido)) : null), [valido]);

  const [aviso, setAviso] = useState("");

  function imprimir() {
    if (!valido) {
      setAviso("Cole o link de avaliação do Google antes de imprimir: sem ele a plaquinha sai sem o QR.");
      return;
    }
    setAviso("");
    trackEvento("avalia_plaquinha", { acao: "imprimir" });
    document.body.dataset.imprimir = "avalia";
    window.print();
    delete document.body.dataset.imprimir;
  }

  return (
    <div className={s.montador}>
      <div className={s.formulario}>
        <CampoLinha rotulo="Nome do negócio" maxLength={50} value={nome} onChange={(e) => setNome(e.target.value)} />
        {!destino && (
        <CampoLinha
          rotulo="Link de avaliação do Google ou Place ID"
          maxLength={500}
          inputMode="url"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          aria-invalid={!!link && !valido}
        />
        )}
        {link && !valido && <p role="alert" className={s.alerta}>Esse link não parece ser do Google. Copie o link de avaliação do seu Perfil da Empresa (passo a passo abaixo).</p>}
        <CampoLinha rotulo="Frase da plaquinha" maxLength={60} value={frase} onChange={(e) => setFrase(e.target.value)} />
        {aviso && !valido && <p role="alert" className={s.alerta}>{aviso}</p>}
        <p className={s.nota}>
          {destino
            ? "O QR abre a sua página: o cliente dá a nota, recebe o convite para o Google e pode deixar um recado só para você."
            : "O QR leva direto para a avaliação no Google. Todo cliente vê o mesmo convite, como o Google exige."}
        </p>
        <div className={s.acoes}>
          <BotaoLinha primario onClick={imprimir}>
            Imprimir a plaquinha
          </BotaoLinha>
          {valido && (
            <a className="label" href={valido} target="_blank" rel="noopener noreferrer">
              Testar o link
            </a>
          )}
        </div>
      </div>

      <div className={s.lado}>
        <article className={`${s.placa} doc-imprimir`} aria-label="Prévia da plaquinha">
          <p className={s.placaNome}>{nome || "Seu negócio"}</p>
          <p className={s.placaFrase}>{frase}</p>
          {qr ? (
            <svg className={s.qr} viewBox={`0 0 ${qr.lado} ${qr.lado}`} role="img" aria-label="QR Code da avaliação no Google" shapeRendering="crispEdges">
              <rect width={qr.lado} height={qr.lado} className={s.qrFundo} />
              <path d={qr.caminho} className={s.qrModulo} />
            </svg>
          ) : (
            <div className={s.qrVazio}>O QR aparece quando você colar o link do Google.</div>
          )}
          <p className={s.placaDica}>Aponte a câmera do celular e deixe sua avaliação no Google.</p>
        </article>
      </div>
    </div>
  );
}
