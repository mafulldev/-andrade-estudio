"use client";

// Fluxo de pedido de modelo em uma tela: modelo (pré-selecionado por
// ?modelo=<slug>), briefing expresso, contato de WhatsApp obrigatório e
// consentimento. Reusa as defesas do /api/lead (honeypot, tempo mínimo,
// Turnstile, rate-limit) e confirma na própria tela com o número do pedido.

import Link from "next/link";
import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BotaoCircular, BotaoLinha } from "@/components/Botoes";
import { CampoArea, CampoCheck, CampoLinha } from "@/components/Campos";
import { IcoCheckCircular } from "@/components/Icones";
import { useTurnstile } from "@/components/diagnostico/useTurnstile";
import { trackEvento } from "@/lib/eventos";
import type { Objetivo, Segmento } from "@/lib/motor";
import s from "@/app/pedido/pedido.module.css";

const WHATSAPP_NUMERO = "5519971460099";

const MODELOS: {
  slug: string;
  nome: string;
  nicho: string;
  segmento: Segmento;
  objetivo: Objetivo;
}[] = [
  {
    slug: "brasa",
    nome: "BRASA",
    nicho: "Restaurantes",
    segmento: "restaurante",
    objetivo: "presenca",
  },
  {
    slug: "vitta",
    nome: "VITTA",
    nicho: "Saúde",
    segmento: "saude",
    objetivo: "agendamentos",
  },
  {
    slug: "foro",
    nome: "FORO",
    nicho: "Advocacia",
    segmento: "advocacia",
    objetivo: "contatos",
  },
  {
    slug: "prumo",
    nome: "PRUMO",
    nicho: "Serviços locais",
    segmento: "servicos",
    objetivo: "contatos",
  },
  {
    slug: "solar",
    nome: "SOLAR",
    nicho: "Imobiliário",
    segmento: "imobiliario",
    objetivo: "contatos",
  },
];

export default function FormPedido() {
  const paramModelo = useSearchParams().get("modelo");
  const inicial = MODELOS.some((m) => m.slug === paramModelo)
    ? (paramModelo as string)
    : "brasa";

  const [modelo, setModelo] = useState(inicial);
  const [nomeNegocio, setNomeNegocio] = useState("");
  const [nome, setNome] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [slogan, setSlogan] = useState("");
  const [descricao, setDescricao] = useState("");
  const [consentimento, setConsentimento] = useState(false);
  const [hp, setHp] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [numero, setNumero] = useState<number | null>(null);
  const [enviado, setEnviado] = useState(false);

  const inicioRef = useRef(Date.now());
  const { slotRef, obterToken } = useTurnstile();
  const escolhido = MODELOS.find((m) => m.slug === modelo) ?? MODELOS[0];

  async function enviar() {
    setErro(null);
    if (!nomeNegocio.trim()) {
      setErro("Informe o nome do seu negócio.");
      return;
    }
    if (!nome.trim()) {
      setErro("Informe o seu nome.");
      return;
    }
    const digitos = whatsapp.replace(/\D/g, "");
    if (digitos.length < 10 || digitos.length > 13) {
      setErro("Informe um WhatsApp válido, com DDD.");
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setErro("O e-mail informado parece inválido.");
      return;
    }
    if (!consentimento) {
      setErro("Preciso do seu consentimento para entrar em contato.");
      return;
    }

    setEnviando(true);
    try {
      const turnstileToken = await obterToken();
      const resposta = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          respostas: {
            segmento: escolhido.segmento,
            objetivo: escolhido.objetivo,
            func: [],
            prazo: "urgente",
            invest: "ate2500",
          },
          nome: nome.trim(),
          contato: whatsapp.trim(),
          contatoTipo: "whatsapp",
          consentimento: true,
          origem: `pedido-${escolhido.slug}`,
          briefing: {
            modelo: escolhido.slug,
            nomeNegocio: nomeNegocio.trim(),
            slogan: slogan.trim() || null,
            descricao: descricao.trim() || null,
            email: email.trim() || null,
          },
          website: hp,
          duracaoMs: Date.now() - inicioRef.current,
          turnstileToken,
        }),
      });
      const dados = (await resposta.json()) as {
        ok?: boolean;
        erro?: string;
        numero?: number | null;
      };
      if (!resposta.ok || !dados.ok) {
        setErro(dados.erro ?? "Não deu para enviar agora. Tente de novo.");
        return;
      }
      setNumero(dados.numero ?? null);
      setEnviado(true);
      trackEvento("pedido_enviado", { modelo: escolhido.slug });
    } catch {
      setErro(
        "Não deu para enviar agora. Verifique a conexão e tente de novo.",
      );
    } finally {
      setEnviando(false);
    }
  }

  if (enviado) {
    const msg = `Olá, Matheus. Acabei de enviar o pedido${numero ? ` Nº ${numero}` : ""} do modelo ${escolhido.nome} para "${nomeNegocio}". Quero adiantar a confirmação.`;
    return (
      <main id="conteudo" className={s.pagina}>
        <div className={s.confirma}>
          <IcoCheckCircular size={40} />
          <h1 className={s.titulo}>
            Pedido recebido{numero ? `, Nº ${numero}` : ""}.
          </h1>
          <p className="mudo">
            Modelo <strong>{escolhido.nome}</strong> para{" "}
            <strong>{nomeNegocio}</strong>. O que acontece agora:
          </p>
          <ol className={s.passos}>
            <li>
              Eu te chamo no seu WhatsApp em horário comercial para confirmar os
              detalhes e enviar os dados do sinal (PIX). Nada é cobrado antes
              dessa conversa.
            </li>
            <li>
              Com o sinal e o conteúdo confirmados, você recebe a prévia
              navegável em até 1 dia útil.
            </li>
            <li>
              Uma rodada de ajustes inclusa e o site vai ao ar, com código e
              domínio no seu nome.
            </li>
          </ol>
          <div className={s.acoesConfirma}>
            <BotaoCircular
              href={`https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(msg)}`}
              externo
              cheio
            >
              Adiantar pelo WhatsApp
            </BotaoCircular>
            <BotaoLinha href="/">Voltar ao estúdio</BotaoLinha>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main id="conteudo" className={s.pagina}>
      <header className={s.cabeca}>
        <Link
          href="/"
          className="monograma"
          aria-label="ANDRADE, voltar ao site"
        >
          A
        </Link>
        <span className="label">Pedido · plano Pronto</span>
        <h1 className={s.titulo}>Peça seu site agora.</h1>
        <p className="mudo">
          Escolha o modelo, conte o essencial do seu negócio e pronto: eu
          confirmo os detalhes no seu WhatsApp e a prévia navegável chega em até
          1 dia útil após a confirmação. A partir de R$ 1.200, com uma rodada de
          ajustes inclusa.
        </p>
      </header>

      <section className={s.secao} aria-label="Escolha do modelo">
        <h2 className={s.secaoTitulo}>1. O modelo</h2>
        <div className={s.modelos} role="radiogroup" aria-label="Modelos">
          {MODELOS.map((m) => (
            <button
              key={m.slug}
              type="button"
              role="radio"
              aria-checked={modelo === m.slug}
              className={`${s.modelo} ${modelo === m.slug ? s.modeloAtivo : ""}`}
              onClick={() => setModelo(m.slug)}
            >
              <span className={s.modeloNome}>{m.nome}</span>
              <span className={s.modeloNicho}>{m.nicho}</span>
            </button>
          ))}
        </div>
        <a
          className={s.verModelo}
          href={`/demos/${escolhido.slug}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Ver o {escolhido.nome} ao vivo antes de pedir
        </a>
      </section>

      <section className={s.secao} aria-label="Briefing expresso">
        <h2 className={s.secaoTitulo}>2. Seu negócio</h2>
        <div className={s.grade}>
          <CampoLinha
            rotulo="Nome do negócio"
            value={nomeNegocio}
            onChange={(e) => setNomeNegocio(e.target.value)}
            maxLength={120}
            required
          />
          <CampoLinha
            rotulo="Slogan ou frase de abertura (opcional)"
            value={slogan}
            onChange={(e) => setSlogan(e.target.value)}
            maxLength={160}
          />
        </div>
        <CampoArea
          rotulo="Descreva o negócio em poucas linhas (opcional)"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          maxLength={600}
        />
      </section>

      <section className={s.secao} aria-label="Contato">
        <h2 className={s.secaoTitulo}>3. Você</h2>
        <div className={s.grade}>
          <CampoLinha
            rotulo="Seu nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            maxLength={120}
            required
          />
          <CampoLinha
            rotulo="WhatsApp com DDD"
            type="tel"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            maxLength={20}
            required
          />
        </div>
        <CampoLinha
          rotulo="E-mail para a confirmação por escrito (opcional)"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={200}
        />
        {/* honeypot: humano não vê nem preenche */}
        <input
          type="text"
          name="website"
          value={hp}
          onChange={(e) => setHp(e.target.value)}
          className={s.honeypot}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />
        <CampoCheck
          rotulo="Autorizo o contato do estúdio sobre este pedido."
          checked={consentimento}
          onChange={(e) => setConsentimento(e.target.checked)}
        />
      </section>

      {erro && (
        <p className={s.erro} role="alert">
          {erro}
        </p>
      )}

      <div className={s.acoes}>
        <BotaoCircular onClick={enviar} cheio>
          {enviando ? "Enviando o pedido" : "Enviar pedido"}
        </BotaoCircular>
        <p className={s.nota}>
          Sem pagamento agora: o sinal via PIX é combinado na confirmação, no
          seu WhatsApp. Prefere estimar outro formato?{" "}
          <Link href="/diagnostico">Use o diagnóstico</Link>.
        </p>
      </div>
      <div ref={slotRef} aria-hidden="true" />
    </main>
  );
}
