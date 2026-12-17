"use client";

// Botões de aprovar ou recusar no link público do orçamento.

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CampoLinha } from "@/components/Campos";
import { BotaoLinha } from "@/components/Botoes";
import s from "./orcamento.module.css";

export default function AceiteOrcamento({ token, nomeSugerido }: { token: string; nomeSugerido: string }) {
  const [nome, setNome] = useState(nomeSugerido);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const router = useRouter();

  async function responder(acao: "aceitar" | "recusar", e?: FormEvent) {
    e?.preventDefault();
    if (acao === "recusar" && !window.confirm("Recusar este orçamento?")) return;
    setEnviando(true);
    setErro("");
    const r = await fetch("/api/orcamento/aceitar", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, acao, nome }),
    });
    const d = await r.json();
    setEnviando(false);
    if (!d.ok) return setErro(d.erro ?? "Tente de novo.");
    router.refresh();
  }

  return (
    <form className={s.aceite} onSubmit={(e) => responder("aceitar", e)}>
      <CampoLinha rotulo="Seu nome" required maxLength={60} autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} />
      {erro && <p role="alert" className={s.alerta}>{erro}</p>}
      <div className={s.acoes}>
        <BotaoLinha tipo="submit" primario>
          {enviando ? "Enviando…" : "Aprovar orçamento"}
        </BotaoLinha>
        <BotaoLinha onClick={() => responder("recusar")}>Recusar</BotaoLinha>
      </div>
    </form>
  );
}
