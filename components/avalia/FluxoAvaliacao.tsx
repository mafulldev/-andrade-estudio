"use client";

// Tela do cliente na página do negócio (/a/<slug>). Mesmo convite para o
// Google em qualquer nota; recado privado opcional, oferecido a todos.

import { useState } from "react";
import { CampoArea, CampoLinha } from "@/components/Campos";
import { BotaoLinha } from "@/components/Botoes";
import s from "./avalia.module.css";

type Props = { slug: string; nome: string; linkGoogle: string; gravaRespostas: boolean };

export default function FluxoAvaliacao({ slug, nome, linkGoogle, gravaRespostas }: Props) {
  const [nota, setNota] = useState(0);
  const [id, setId] = useState<string | null>(null);
  const [passo, setPasso] = useState<"nota" | "escolha" | "recado" | "fim">("nota");
  const [recado, setRecado] = useState("");
  const [contato, setContato] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function escolherNota(n: number) {
    setNota(n);
    setPasso("escolha");
    try {
      const r = await fetch("/api/avalia/responder", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, nota: n }),
      });
      const d = await r.json();
      if (d.ok && d.id) setId(d.id);
    } catch {
      // sem rede: o convite para o Google continua funcionando
    }
  }

  function irAoGoogle() {
    if (id) {
      // keepalive: o aviso sai mesmo com a página trocando para o Google
      void fetch("/api/avalia/responder", {
        method: "PATCH",
        keepalive: true,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, id, google: true }),
      }).catch(() => undefined);
    }
    window.location.href = linkGoogle;
  }

  async function enviarRecado() {
    if (!id) return;
    setEnviando(true);
    setErro("");
    try {
      const r = await fetch("/api/avalia/responder", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, id, recado, contato }),
      });
      const d = await r.json();
      if (!d.ok) setErro(d.erro ?? "Não foi possível enviar.");
      else setPasso("fim");
    } catch {
      setErro("Sem conexão. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  const podeRecado = gravaRespostas && !!id;

  return (
    <div className={s.celular}>
      <span className="label">{nome}</span>

      {passo === "nota" && (
        <>
          <h1 className={s.fluxoTitulo}>Como foi a sua experiência hoje?</h1>
          <div className={s.estrelas} role="radiogroup" aria-label="Sua nota de 1 a 5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={nota === n} aria-label={`${n} de 5`} data-acesa={n <= nota} className={s.estrela} onClick={() => escolherNota(n)}>
                ★
              </button>
            ))}
          </div>
        </>
      )}

      {passo === "escolha" && (
        <>
          <p className={s.fluxoTexto}>Obrigado pela nota {nota}! Sua opinião ajuda {nome} e outras pessoas.</p>
          <div className={s.escolhas}>
            <button type="button" className={s.escolha} onClick={irAoGoogle}>
              Publicar minha avaliação no Google
            </button>
            {podeRecado && (
              <button type="button" className={s.escolha} onClick={() => setPasso("recado")}>
                Mandar um recado só para o dono
              </button>
            )}
          </div>
        </>
      )}

      {passo === "recado" && (
        <>
          <CampoArea rotulo="Seu recado" maxLength={500} value={recado} onChange={(e) => setRecado(e.target.value)} />
          <CampoLinha rotulo="WhatsApp ou e-mail para resposta (opcional)" maxLength={120} value={contato} onChange={(e) => setContato(e.target.value)} />
          {erro && <p role="alert" className={s.alerta}>{erro}</p>}
          <div className={s.acoes}>
            <BotaoLinha primario onClick={enviarRecado}>
              {enviando ? "Enviando…" : "Enviar recado"}
            </BotaoLinha>
          </div>
          <button type="button" className={s.escolha} onClick={irAoGoogle}>
            Publicar no Google em vez disso
          </button>
        </>
      )}

      {passo === "fim" && (
        <>
          <p className={s.fluxoTexto} role="status">Recado enviado. Só {nome} vai ler.</p>
          <button type="button" className={s.escolha} onClick={irAoGoogle}>
            Avaliar também no Google
          </button>
        </>
      )}

      <p className={s.nota}>Recados vão só para o dono. Seu contato é opcional e não é usado para propaganda.</p>
    </div>
  );
}
