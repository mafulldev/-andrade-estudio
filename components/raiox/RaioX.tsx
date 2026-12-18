"use client";

// Interface do Raio-X: formulário, espera com etapas, relatório e o botão
// que leva ao diagnóstico. O trabalho pesado roda no servidor (/api/raio-x).

import { useEffect, useRef, useState, type FormEvent } from "react";
import { BotaoLinha } from "@/components/Botoes";
import { CampoLinha } from "@/components/Campos";
import PedirPlano from "./PedirPlano";
import { trackEvento } from "@/lib/eventos";
import s from "./raiox.module.css";

type Checagem = {
  id: string;
  categoria: string;
  ok: boolean;
  peso: number;
  titulo: string;
  detalhe: string;
  correcao: string;
};

type Relatorio = {
  host: string;
  urlFinal: string;
  notaGeral: number;
  notas: { id: string; rotulo: string; nota: number }[];
  checagens: Checagem[];
  tempoMs: number;
  kb: number;
  texto: {
    resumo: string;
    prioridades: { titulo: string; porque: string; comoResolver: string }[];
    ganho: string;
    fonte: "ia" | "padrao";
  };
};

const ETAPAS = [
  "Abrindo o site",
  "Medindo a velocidade",
  "Lendo como o Google lê",
  "Conferindo o celular e o contato",
  "Escrevendo o relatório",
];

const faixa = (n: number) => (n >= 80 ? "bom" : n >= 55 ? "medio" : "ruim");

export default function RaioX() {
  const [url, setUrl] = useState("");
  const [estado, setEstado] = useState<"livre" | "analisando" | "pronto" | "erro">("livre");
  const [etapa, setEtapa] = useState(0);
  const [erro, setErro] = useState("");
  const [rel, setRel] = useState<Relatorio | null>(null);
  const relRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (estado !== "analisando") return;
    setEtapa(0);
    const t = setInterval(() => setEtapa((e) => Math.min(e + 1, ETAPAS.length - 1)), 1800);
    return () => clearInterval(t);
  }, [estado]);

  useEffect(() => {
    if (estado === "pronto") relRef.current?.focus();
  }, [estado]);

  async function analisar(e: FormEvent) {
    e.preventDefault();
    if (!url.trim()) {
      setErro("Digite o endereço do site, como seunegocio.com.br.");
      setEstado("erro");
      return;
    }
    setEstado("analisando");
    setErro("");
    trackEvento("raiox_iniciado");
    try {
      const r = await fetch("/api/raio-x", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const dados = await r.json();
      if (!r.ok) {
        setErro(dados.erro ?? "Não foi possível analisar agora.");
        setEstado("erro");
        return;
      }
      setRel(dados as Relatorio);
      setEstado("pronto");
    } catch {
      setErro("Sem conexão. Confira a internet e tente de novo.");
      setEstado("erro");
    }
  }

  return (
    <div className={s.raiox}>
      <form className={s.form} onSubmit={analisar} noValidate>
        <CampoLinha
          rotulo="Endereço do seu site"
          name="url"
          inputMode="url"
          autoComplete="url"
          spellCheck={false}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          disabled={estado === "analisando"}
          aria-invalid={estado === "erro"}
          aria-describedby="raiox-ajuda"
        />
        <BotaoLinha primario tipo="submit" cursor="Analisar">
          {estado === "analisando" ? "Analisando" : "Analisar meu site"}
        </BotaoLinha>
        <p id="raiox-ajuda" className={`mudo ${s.ajuda}`}>
          {estado === "erro" && erro ? (
            <span role="alert" className={s.erro}>{erro}</span>
          ) : (
            "Grátis, sem cadastro. Lemos só a página pública; guardamos apenas o endereço e a nota."
          )}
        </p>
      </form>

      {estado === "analisando" && (
        <ol className={s.etapas} aria-live="polite">
          {ETAPAS.map((t, i) => (
            <li key={t} className={i < etapa ? s.feita : i === etapa ? s.atual : s.futura}>
              {t}
            </li>
          ))}
        </ol>
      )}

      {estado === "pronto" && rel && (
        <section ref={relRef} tabIndex={-1} className={s.relatorio} aria-labelledby="raiox-nota">
          <div className={s.topo}>
            <div className={s.nota} data-faixa={faixa(rel.notaGeral)}>
              <span id="raiox-nota" className={s.notaNum}>{rel.notaGeral}</span>
              <span className="label">nota geral de {rel.host}</span>
            </div>
            <ul className={s.barras}>
              {rel.notas.map((n) => (
                <li key={n.id}>
                  <span className={s.barraRotulo}>{n.rotulo}</span>
                  <span className={s.barra} data-faixa={faixa(n.nota)}>
                    <span style={{ width: `${n.nota}%` }} />
                  </span>
                  <span className={s.barraNum}>{n.nota}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className={s.resumo}>{rel.texto.resumo}</p>

          {rel.texto.prioridades.length > 0 && (
            <>
              <h2 className={s.subtitulo}>Os três ajustes que mais trazem clientes</h2>
              <ol className={s.prioridades}>
                {rel.texto.prioridades.map((p, i) => (
                  <li key={p.titulo}>
                    <span className={s.num}>{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <h3>{p.titulo}</h3>
                      <p className="mudo">{p.porque}</p>
                      <p>{p.comoResolver}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </>
          )}

          <p className={s.ganho}>{rel.texto.ganho}</p>

          <PedirPlano
            url={rel.urlFinal}
            host={rel.host}
            nota={rel.notaGeral}
            ajustes={rel.texto.prioridades.map((p) => p.titulo)}
          />

          <div className={s.acoes}>
            <BotaoLinha
              primario
              href="/diagnostico?origem=raio-x"
              onClick={() => trackEvento("raiox_cta_click", { host: rel.host, nota: rel.notaGeral })}
            >
              Ou estimar um site novo
            </BotaoLinha>
            <button
              type="button"
              className={s.linkSimples}
              onClick={() => {
                setEstado("livre");
                setRel(null);
                setUrl("");
              }}
            >
              Analisar outro site
            </button>
          </div>

          <details className={s.detalhes}>
            <summary>Ver as {rel.checagens.length} checagens</summary>
            <ul>
              {rel.checagens.map((c) => (
                <li key={c.id} data-ok={c.ok}>
                  <span className={s.marca} aria-label={c.ok ? "ok" : "precisa de ajuste"}>
                    {c.ok ? "✓" : "!"}
                  </span>
                  <span>
                    <strong>{c.titulo}</strong>
                    <span className="mudo"> · {c.detalhe}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mudo">
              Medido em {new Date().toLocaleDateString("pt-BR")}: resposta em{" "}
              {(rel.tempoMs / 1000).toFixed(1).replace(".", ",")} s, {rel.kb} KB de HTML.
              {rel.texto.fonte === "ia" && " Texto escrito por IA a partir dessas medições."}
            </p>
          </details>
        </section>
      )}
    </div>
  );
}
