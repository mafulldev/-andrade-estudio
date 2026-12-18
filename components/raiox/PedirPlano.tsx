"use client";

// Fim do relatório do Raio-X: quem quiser ajuda deixa WhatsApp ou e-mail e
// vira lead (origem "raio-x") com o site, a nota e os ajustes nas notas.
// Mesmas travas do diagnóstico: honeypot, tempo mínimo, Turnstile, limite.

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { CampoCheck, CampoLinha } from "@/components/Campos";
import { BotaoLinha } from "@/components/Botoes";
import { useTurnstile } from "@/components/diagnostico/useTurnstile";
import { trackEvento } from "@/lib/eventos";
import { lerOrigemVisita } from "@/lib/visita";
import s from "./raiox.module.css";

export default function PedirPlano({
  url,
  host,
  nota,
  ajustes,
}: {
  url: string;
  host: string;
  nota: number;
  ajustes: string[];
}) {
  const [nome, setNome] = useState("");
  const [contato, setContato] = useState("");
  const [aceite, setAceite] = useState(false);
  const [hp, setHp] = useState("");
  const [estado, setEstado] = useState<"livre" | "enviando" | "feito">("livre");
  const [erro, setErro] = useState("");
  const inicio = useRef(Date.now());
  const { slotRef, obterToken } = useTurnstile();

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (estado === "enviando") return;
    setErro("");
    if (!contato.trim()) return setErro("Informe um WhatsApp com DDD ou um e-mail.");
    if (!aceite) return setErro("Marque a autorização para o Matheus responder.");
    setEstado("enviando");
    try {
      const token = await obterToken();
      const r = await fetch("/api/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          acao: "contato",
          origem: "raio-x",
          nome: nome.trim() || null,
          contato: contato.trim(),
          consentimento: true,
          contexto: { url, nota, ajustes },
          visita: lerOrigemVisita(),
          website: hp,
          duracaoMs: Date.now() - inicio.current,
          turnstileToken: token,
        }),
      });
      const d = (await r.json().catch(() => ({}))) as { erro?: string };
      if (!r.ok) throw new Error(d.erro || "Não deu para enviar agora.");
      setEstado("feito");
      trackEvento("raiox_relatorio_email", { host, nota });
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não deu para enviar agora.");
      setEstado("livre");
    }
  }

  if (estado === "feito") {
    return (
      <div className={s.plano} role="status">
        <h2 className={s.subtitulo}>Pedido recebido</h2>
        <p>
          O Matheus vai olhar o Raio-X de {host} e responder com um plano de
          correção, sem compromisso, em até 1 dia útil.
        </p>
      </div>
    );
  }

  return (
    <form className={s.plano} onSubmit={enviar} noValidate>
      <h2 className={s.subtitulo}>Quer ajuda para corrigir?</h2>
      <p className="mudo">
        Deixe seu WhatsApp ou e-mail e o Matheus responde com um plano de
        correção para {host}, sem compromisso.
      </p>
      <div className={s.planoCampos}>
        <CampoLinha rotulo="Seu nome (opcional)" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} autoComplete="name" />
        <CampoLinha rotulo="WhatsApp com DDD ou e-mail" value={contato} onChange={(e) => setContato(e.target.value)} maxLength={200} autoComplete="email" required />
      </div>
      <input
        type="text"
        name="website"
        value={hp}
        onChange={(e) => setHp(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className={s.hp}
      />
      <CampoCheck
        rotulo="Autorizo a ANDRADE a me responder sobre este pedido."
        checked={aceite}
        onChange={(e) => setAceite(e.target.checked)}
      />
      <p className="mudo">
        Usamos o contato só para responder. <Link href="/privacidade">Privacidade</Link>.
      </p>
      <div ref={slotRef} />
      {erro && (
        <p className={s.erro} role="alert">
          {erro}
        </p>
      )}
      <BotaoLinha primario tipo="submit">
        {estado === "enviando" ? "Enviando…" : "Quero o plano de correção"}
      </BotaoLinha>
    </form>
  );
}
