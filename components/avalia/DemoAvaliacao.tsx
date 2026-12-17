"use client";

// Demonstração do que o cliente vê no plano completo (negócio fictício).
// Mesmo convite para o Google em qualquer nota; o recado privado é uma
// opção a mais, oferecida a todos. Nada é gravado nesta demonstração.

import { useState } from "react";
import { CampoArea } from "@/components/Campos";
import { BotaoLinha } from "@/components/Botoes";
import s from "./avalia.module.css";

export default function DemoAvaliacao() {
  const [nota, setNota] = useState(0);
  const [passo, setPasso] = useState<"nota" | "escolha" | "recado" | "fim" | "google">("nota");
  const [recado, setRecado] = useState("");

  function reiniciar() {
    setNota(0);
    setRecado("");
    setPasso("nota");
  }

  return (
    <div className={s.celular} aria-label="Demonstração: tela do cliente">
      <span className="label">Barbearia Risco · demonstração</span>

      {passo === "nota" && (
        <>
          <p className={s.placaNome} style={{ color: "var(--ink)" }}>Como foi o seu atendimento hoje?</p>
          <div className={s.estrelas} role="radiogroup" aria-label="Sua nota de 1 a 5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={nota === n}
                aria-label={`${n} de 5`}
                data-acesa={n <= nota}
                className={s.estrela}
                onClick={() => {
                  setNota(n);
                  setPasso("escolha");
                }}
              >
                ★
              </button>
            ))}
          </div>
        </>
      )}

      {passo === "escolha" && (
        <>
          <p style={{ margin: 0, color: "var(--ink)" }}>
            Obrigado pela nota {nota}! Sua opinião ajuda a barbearia e outras pessoas da cidade.
          </p>
          <div className={s.escolhas}>
            <button type="button" className={s.escolha} onClick={() => setPasso("google")}>
              Publicar minha avaliação no Google
            </button>
            <button type="button" className={s.escolha} onClick={() => setPasso("recado")}>
              Mandar um recado só para o dono
            </button>
          </div>
          <p className={s.nota}>As duas opções aparecem para todo cliente, com qualquer nota.</p>
        </>
      )}

      {passo === "recado" && (
        <>
          <CampoArea rotulo="Seu recado para o dono" maxLength={500} value={recado} onChange={(e) => setRecado(e.target.value)} />
          <div className={s.acoes}>
            <BotaoLinha primario onClick={() => setPasso("fim")}>Enviar recado</BotaoLinha>
          </div>
          <button type="button" className={s.escolha} onClick={() => setPasso("google")}>
            Também quero avaliar no Google
          </button>
        </>
      )}

      {passo === "fim" && (
        <>
          <p style={{ margin: 0, color: "var(--ink)" }}>Recado enviado. O dono recebe na hora e pode responder.</p>
          <p className={s.nota}>Demonstração: nada foi gravado nem enviado.</p>
          <button type="button" className={s.escolha} onClick={() => setPasso("google")}>
            Avaliar também no Google
          </button>
        </>
      )}

      {passo === "google" && (
        <>
          <p style={{ margin: 0, color: "var(--ink)" }}>
            Na versão real, aqui abre a tela de avaliação do Google do negócio, já com as estrelas para marcar.
          </p>
          <p className={s.nota}>Demonstração: o negócio é fictício e não tem perfil no Google.</p>
        </>
      )}

      {passo !== "nota" && (
        <button type="button" className="label" onClick={reiniciar} style={{ background: "none", border: 0, justifySelf: "start", minHeight: 44, cursor: "pointer", color: "var(--muted)" }}>
          Recomeçar a demonstração
        </button>
      )}
    </div>
  );
}
