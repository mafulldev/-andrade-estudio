"use client";

// Chat da ANDRADE no canto da tela: o mesmo Atendente com IA vendido em
// /atendente, com o perfil do estúdio (lib/atendente/perfilAndrade.ts).
// Responde preços e prazos a qualquer hora; quando o visitante deixa WhatsApp
// ou e-mail, o servidor grava o lead (origem "chat-site") e avisa no Telegram.
// Visual: as mesmas peças do teste do Atendente (atendente.module.css).

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { trackEvento } from "@/lib/eventos";
import { lerOrigemVisita } from "@/lib/visita";
import { SAUDACAO_ANDRADE } from "@/lib/atendente/perfilAndrade";
import a from "@/components/atendente/atendente.module.css";
import s from "./chatSite.module.css";

type Msg = { papel: "cliente" | "atendente"; texto: string };

// páginas onde o chat atrapalharia: painéis, links privados, as demos de
// clientes fictícios e a página do próprio produto (que já tem um chat)
const FORA = [/^\/admin/, /^\/painel/, /^\/estimativa\//, /^\/o\//, /^\/a\//, /^\/demos\//, /^\/atendente/, /\/painel/, /^\/loja\/obrigado/];

const SUGESTOES = ["Quanto custa um site?", "Em quanto tempo fica pronto?", "Vocês fazem site para barbearia?"];

export default function ChatSite() {
  const caminho = usePathname() ?? "/";
  const [aberto, setAberto] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([{ papel: "atendente", texto: SAUDACAO_ANDRADE }]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [anotado, setAnotado] = useState(false);
  const lista = useRef<HTMLOListElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight, behavior: "smooth" });
  }, [msgs, enviando]);

  useEffect(() => {
    if (!aberto) return;
    campo.current?.focus();
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAberto(false);
        botao.current?.focus();
      }
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [aberto]);

  if (FORA.some((r) => r.test(caminho))) return null;

  function abrir() {
    setAberto(true);
    trackEvento("chat_aberto", { pagina: caminho });
  }

  async function enviar(t: string) {
    const limpo = t.trim().slice(0, 500);
    if (!limpo || enviando) return;
    const novas: Msg[] = [...msgs, { papel: "cliente", texto: limpo }];
    setMsgs(novas);
    setTexto("");
    setErro("");
    setEnviando(true);
    try {
      const r = await fetch("/api/atendente/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ site: true, mensagens: novas, pagina: caminho, visita: lerOrigemVisita() }),
      });
      const d = (await r.json().catch(() => ({}))) as { resposta?: string; contato?: unknown; erro?: string };
      if (!r.ok || !d.resposta) throw new Error(d.erro || "Não deu para responder agora.");
      setMsgs([...novas, { papel: "atendente", texto: d.resposta }]);
      if (d.contato && !anotado) {
        setAnotado(true);
        trackEvento("chat_lead", { pagina: caminho });
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu para responder agora.");
    } finally {
      setEnviando(false);
    }
  }

  function aoEnviar(e: FormEvent) {
    e.preventDefault();
    void enviar(texto);
  }

  return (
    <div className={`chat-site ${s.raiz}`}>
      {aberto && (
        <section id="chat-andrade" className={`${a.chat} ${s.painel}`} aria-label="Conversa com o atendente da ANDRADE">
          <header className={a.chatCabeca}>
            <span className={a.ponto} aria-hidden="true" />
            <span>
              <strong>ANDRADE</strong>
              <span className={`label ${a.status}`}>{enviando ? "digitando…" : "responde na hora"}</span>
            </span>
            <button
              type="button"
              className={`label ${a.editar}`}
              onClick={() => {
                setAberto(false);
                botao.current?.focus();
              }}
            >
              Fechar
            </button>
          </header>
          <ol className={a.mensagens} ref={lista} aria-live="polite">
            {msgs.map((m, i) => (
              <li key={i} className={m.papel === "cliente" ? a.doCliente : a.doAtendente}>
                {m.texto}
              </li>
            ))}
            {enviando && (
              <li className={`${a.doAtendente} ${a.digitando}`} aria-label="Atendente digitando">
                <span />
                <span />
                <span />
              </li>
            )}
          </ol>
          {msgs.length === 1 ? (
            <div className={a.sugestoes}>
              {SUGESTOES.map((t) => (
                <button key={t} type="button" className={a.sugestao} onClick={() => enviar(t)}>
                  {t}
                </button>
              ))}
            </div>
          ) : (
            <p className={`mudo ${s.aviso}`}>
              {anotado ? (
                "Contato anotado: o Matheus responde em horário comercial."
              ) : (
                <>
                  Se deixar WhatsApp ou e-mail, o Matheus responde. <Link href="/privacidade">Privacidade</Link>
                </>
              )}
            </p>
          )}
          <form className={a.entrada} onSubmit={aoEnviar}>
            <label className={a.sr} htmlFor="msg-chat-site">
              Sua mensagem
            </label>
            <input
              id="msg-chat-site"
              ref={campo}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              maxLength={500}
              placeholder="Escreva sua dúvida…"
              autoComplete="off"
            />
            <button type="submit" className={`label ${a.enviar}`} disabled={enviando || !texto.trim()}>
              Enviar
            </button>
          </form>
          {erro && (
            <p className={a.erro} role="alert">
              {erro}
            </p>
          )}
        </section>
      )}
      <button
        ref={botao}
        type="button"
        className={`label ${s.lancador}`}
        aria-expanded={aberto}
        aria-controls="chat-andrade"
        onClick={() => (aberto ? setAberto(false) : abrir())}
      >
        <span className={a.ponto} aria-hidden="true" />
        {aberto ? "Fechar conversa" : "Tirar uma dúvida"}
      </button>
    </div>
  );
}
