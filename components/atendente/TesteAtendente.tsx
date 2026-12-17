"use client";

// Teste ao vivo do Atendente com IA: o visitante conversa com o atendente de
// um negócio de demonstração ou monta o perfil do próprio negócio e testa na
// hora. Nada é gravado: o contato que o atendente captura aparece no cartão
// "o que o dono recebe", para mostrar o resultado sem guardar dados.

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CampoArea, CampoLinha } from "@/components/Campos";
import { BotaoLinha } from "@/components/Botoes";
import { LIMITES, PERFIS_DEMO, type Perfil } from "@/lib/atendente/perfis";
import s from "./atendente.module.css";

type Msg = { papel: "cliente" | "atendente"; texto: string };
type Contato = { nome: string; contato: string; interesse: string };

const VAZIO: Perfil = {
  nome: "",
  segmento: "",
  local: "",
  horarios: "",
  servicos: "",
  perguntas: "",
  acao: "",
};

const SUGESTOES = [
  "Quanto custa?",
  "Vocês abrem no sábado?",
  "Onde fica?",
  "Quero marcar. Meu WhatsApp é (19) 99999-0000",
];

export default function TesteAtendente() {
  const [aba, setAba] = useState<string>(PERFIS_DEMO[0].slug);
  const [perfil, setPerfil] = useState<Perfil>(VAZIO);
  const [perfilPronto, setPerfilPronto] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [contato, setContato] = useState<Contato | null>(null);
  const [fonte, setFonte] = useState<"ia" | "regras" | "">("");
  const lista = useRef<HTMLOListElement>(null);

  const demo = PERFIS_DEMO.find((p) => p.slug === aba);
  const proprio = aba === "proprio";
  const nomeAtual = demo?.nome ?? (perfil.nome || "Seu negócio");

  function reiniciar(novaAba: string) {
    setAba(novaAba);
    setContato(null);
    setErro("");
    setFonte("");
    const d = PERFIS_DEMO.find((p) => p.slug === novaAba);
    setMsgs(d ? [{ papel: "atendente", texto: d.saudacao }] : []);
    if (novaAba === "proprio") setPerfilPronto(false);
  }

  useEffect(() => {
    reiniciar(PERFIS_DEMO[0].slug);
  }, []);

  useEffect(() => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight, behavior: "smooth" });
  }, [msgs, enviando]);

  async function enviar(t: string) {
    const limpo = t.trim().slice(0, 500);
    if (!limpo || enviando) return;
    const novas: Msg[] = [...msgs, { papel: "cliente", texto: limpo }];
    setMsgs(novas);
    setTexto("");
    setErro("");
    setEnviando(true);
    try {
      const resp = await fetch("/api/atendente/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...(proprio ? { perfil } : { demo: aba }),
          mensagens: novas.slice(-12),
        }),
      });
      const dados = (await resp.json()) as {
        resposta?: string;
        contato?: Contato | null;
        fonte?: "ia" | "regras";
        erro?: string;
      };
      if (!resp.ok || !dados.resposta) {
        setErro(dados.erro ?? "Não foi possível responder agora.");
        return;
      }
      setMsgs([...novas, { papel: "atendente", texto: dados.resposta }]);
      if (dados.contato) setContato(dados.contato);
      setFonte(dados.fonte ?? "");
    } catch {
      setErro("Sem conexão. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  function aoEnviar(e: FormEvent) {
    e.preventDefault();
    enviar(texto);
  }

  function aoMontar(e: FormEvent) {
    e.preventDefault();
    if (perfil.nome.trim().length < 2 || perfil.servicos.trim().length < 5) {
      setErro("Preencha pelo menos o nome do negócio e os serviços com preços.");
      return;
    }
    setErro("");
    setPerfilPronto(true);
    setMsgs([
      {
        papel: "atendente",
        texto: `Olá! Sou o atendente virtual de ${perfil.nome.trim()}. Como posso ajudar?`,
      },
    ]);
  }

  const campo = (k: keyof Perfil) => ({
    value: perfil[k],
    maxLength: LIMITES[k],
    onChange: (e: { target: { value: string } }) =>
      setPerfil({ ...perfil, [k]: e.target.value }),
  });

  return (
    <div className={s.teste}>
      <nav className={s.abas} aria-label="Escolha o negócio para testar">
        {PERFIS_DEMO.map((p) => (
          <button
            key={p.slug}
            type="button"
            className={`label ${s.aba}`}
            aria-pressed={aba === p.slug}
            onClick={() => reiniciar(p.slug)}
          >
            {p.nome}
          </button>
        ))}
        <button
          type="button"
          className={`label ${s.aba}`}
          aria-pressed={proprio}
          onClick={() => reiniciar("proprio")}
        >
          Seu negócio
        </button>
      </nav>

      <div className={s.palco}>
        {proprio && !perfilPronto ? (
          <form className={s.perfil} onSubmit={aoMontar}>
            <p className="mudo">
              Escreva o que o seu atendente precisa saber. Ele responde só com
              isso, e nada fica gravado.
            </p>
            <CampoLinha rotulo="Nome do negócio" required {...campo("nome")} />
            <CampoLinha rotulo="Segmento (ex.: salão, clínica, loja)" {...campo("segmento")} />
            <CampoLinha rotulo="Bairro e cidade" {...campo("local")} />
            <CampoLinha rotulo="Horários" {...campo("horarios")} />
            <CampoArea rotulo="Serviços ou produtos, com preços" required {...campo("servicos")} />
            <CampoArea rotulo="Perguntas frequentes e regras" {...campo("perguntas")} />
            <CampoLinha rotulo="Próximo passo do cliente (ex.: agendar pelo WhatsApp)" {...campo("acao")} />
            {erro && (
              <p className={s.erro} role="alert">
                {erro}
              </p>
            )}
            <BotaoLinha tipo="submit" primario>
              Testar o meu atendente
            </BotaoLinha>
          </form>
        ) : (
          <section className={s.chat} aria-label={`Conversa com o atendente de ${nomeAtual}`}>
            <header className={s.chatCabeca}>
              <span className={s.ponto} aria-hidden="true" />
              <span>
                <strong>{nomeAtual}</strong>
                <span className={`label ${s.status}`}>
                  {enviando ? "digitando…" : "online agora"}
                </span>
              </span>
              {proprio && (
                <button
                  type="button"
                  className={`label ${s.editar}`}
                  onClick={() => setPerfilPronto(false)}
                >
                  Editar perfil
                </button>
              )}
            </header>
            <ol className={s.mensagens} ref={lista} aria-live="polite">
              {msgs.map((m, i) => (
                <li key={i} className={m.papel === "cliente" ? s.doCliente : s.doAtendente}>
                  {m.texto}
                </li>
              ))}
              {enviando && (
                <li className={`${s.doAtendente} ${s.digitando}`} aria-label="Atendente digitando">
                  <span />
                  <span />
                  <span />
                </li>
              )}
            </ol>
            <div className={s.sugestoes}>
              {SUGESTOES.map((t) => (
                <button key={t} type="button" className={s.sugestao} onClick={() => enviar(t)}>
                  {t}
                </button>
              ))}
            </div>
            <form className={s.entrada} onSubmit={aoEnviar}>
              <label className={s.sr} htmlFor="msg-atendente">
                Sua mensagem
              </label>
              <input
                id="msg-atendente"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                maxLength={500}
                placeholder="Escreva como se fosse um cliente…"
                autoComplete="off"
              />
              <button type="submit" className={`label ${s.enviar}`} disabled={enviando || !texto.trim()}>
                Enviar
              </button>
            </form>
            {erro && (
              <p className={s.erro} role="alert">
                {erro}
              </p>
            )}
          </section>
        )}

        <aside className={s.dono} aria-label="O que o dono recebe">
          <span className="label">O que o dono recebe</span>
          {contato ? (
            <div className={s.cartaoLead}>
              <strong>Novo contato pelo site</strong>
              <dl>
                {contato.nome && (
                  <>
                    <dt className="label">Nome</dt>
                    <dd>{contato.nome}</dd>
                  </>
                )}
                <dt className="label">Contato</dt>
                <dd>{contato.contato}</dd>
                {contato.interesse && (
                  <>
                    <dt className="label">Interesse</dt>
                    <dd>{contato.interesse}</dd>
                  </>
                )}
              </dl>
            </div>
          ) : (
            <p className="mudo">
              Quando o cliente deixa telefone ou e-mail na conversa, o contato
              chega pronto para o dono, com o nome e o que a pessoa quer. Teste
              mandando um número fictício.
            </p>
          )}
          {fonte === "regras" && (
            <p className={`mudo ${s.nota}`}>
              Respondendo no modo básico, por regras. Com a IA ligada, as
              respostas ficam naturais.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
