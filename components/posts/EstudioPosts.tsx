"use client";

// Estúdio de Posts (versão grátis): o dono descreve o negócio, escolhe o mês
// e recebe 8 posts com data, formato, legenda, hashtags e ideia de foto.
// Os dados do negócio ficam só neste aparelho (localStorage).

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CampoArea, CampoLinha } from "@/components/Campos";
import { BotaoLinha } from "@/components/Botoes";
import { mostrarToast } from "@/components/Toast";
import { trackEvento } from "@/lib/eventos";
import { OBJETIVOS, ROTULO_OBJETIVO, ROTULO_TOM, TONS, type PerfilPosts } from "@/lib/posts/perfil";
import type { Post } from "@/lib/posts/regras";
import { mesesPlanejaveis, textoDoCalendario, textoDoPost, dataBr } from "@/lib/posts/texto";
import s from "./posts.module.css";

const CHAVE_LOCAL = "andrade-posts-negocio";
const VAZIO: PerfilPosts = {
  nome: "",
  segmento: "",
  cidade: "",
  publico: "",
  produtos: "",
  diferenciais: "",
  tom: "descontraido",
  objetivo: "vender",
};

export default function EstudioPosts() {
  const [perfil, setPerfil] = useState<PerfilPosts>(VAZIO);
  const [mes, setMes] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [fonte, setFonte] = useState<"ia" | "regras" | null>(null);
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState("");

  const meses = useMemo(() => mesesPlanejaveis(), []);

  useEffect(() => {
    // Mês padrão: o próximo (quem planeja, planeja à frente).
    setMes(meses[new Date().getDate() > 10 ? 1 : 0].valor);
    try {
      const salvo = localStorage.getItem(CHAVE_LOCAL);
      if (salvo) setPerfil({ ...VAZIO, ...JSON.parse(salvo) });
    } catch {
      // ignora
    }
  }, [meses]);

  const campo = (k: keyof PerfilPosts) => (e: { target: { value: string } }) => setPerfil((p) => ({ ...p, [k]: e.target.value }));

  async function gerar(e: FormEvent) {
    e.preventDefault();
    setGerando(true);
    setErro("");
    try {
      localStorage.setItem(CHAVE_LOCAL, JSON.stringify(perfil));
    } catch {
      // ignora
    }
    try {
      const r = await fetch("/api/posts/gerar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ perfil, mes }),
      });
      const d = await r.json();
      if (!d.ok) {
        setErro(d.erro ?? "Não foi possível gerar agora.");
        return;
      }
      setPosts(d.posts);
      setFonte(d.fonte);
      trackEvento("posts_gerados", { fonte: d.fonte, posts: d.posts.length });
      requestAnimationFrame(() => document.getElementById("calendario")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch {
      setErro("Sem conexão. Tente de novo.");
    } finally {
      setGerando(false);
    }
  }

  async function copiar(texto: string, aviso: string) {
    try {
      await navigator.clipboard.writeText(texto);
      mostrarToast(aviso);
    } catch {
      mostrarToast("Não deu para copiar. Selecione o texto e copie.");
    }
  }

  const tudo = textoDoCalendario(posts);

  return (
    <div className={s.estudio}>
      <form className={s.formulario} onSubmit={gerar}>
        <fieldset className={s.grupo}>
          <legend className="label">Seu negócio</legend>
          <CampoLinha rotulo="Nome do negócio" required maxLength={60} value={perfil.nome} onChange={campo("nome")} />
          <CampoLinha rotulo="Segmento (ex.: barbearia, doceria)" required maxLength={60} value={perfil.segmento} onChange={campo("segmento")} />
          <CampoLinha rotulo="Cidade" maxLength={60} value={perfil.cidade} onChange={campo("cidade")} />
          <CampoLinha rotulo="Quem é o seu cliente" maxLength={200} value={perfil.publico} onChange={campo("publico")} />
          <CampoArea rotulo="Produtos ou serviços (um por linha)" maxLength={800} value={perfil.produtos} onChange={campo("produtos")} />
          <CampoArea rotulo="O que só você tem (diferenciais)" maxLength={400} rows={2} value={perfil.diferenciais} onChange={campo("diferenciais")} />
          <p className={s.nota}>Esses dados ficam só neste aparelho. Não use dados pessoais de clientes.</p>
        </fieldset>

        <fieldset className={s.grupo}>
          <legend className="label">Tom das legendas</legend>
          <div className={s.opcoes} role="radiogroup" aria-label="Tom das legendas">
            {TONS.map((t) => (
              <button key={t} type="button" role="radio" aria-checked={perfil.tom === t} className={s.opcao} onClick={() => setPerfil((p) => ({ ...p, tom: t }))}>
                {ROTULO_TOM[t]}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className={s.grupo}>
          <legend className="label">Objetivo do mês</legend>
          <div className={s.opcoes} role="radiogroup" aria-label="Objetivo do mês">
            {OBJETIVOS.map((o) => (
              <button key={o} type="button" role="radio" aria-checked={perfil.objetivo === o} className={s.opcao} onClick={() => setPerfil((p) => ({ ...p, objetivo: o }))}>
                {ROTULO_OBJETIVO[o]}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className={s.grupo}>
          <legend className="label">Mês</legend>
          <div className={s.opcoes} role="radiogroup" aria-label="Mês do calendário">
            {meses.map((m) => (
              <button key={m.valor} type="button" role="radio" aria-checked={mes === m.valor} className={s.opcao} onClick={() => setMes(m.valor)}>
                {m.rotulo}
              </button>
            ))}
          </div>
        </fieldset>

        {erro && <p role="alert" className={s.alerta}>{erro}</p>}
        <div className={s.acoes}>
          <BotaoLinha tipo="submit" primario cursor="GERAR">
            {gerando ? "Escrevendo os posts…" : "Gerar meus 8 posts"}
          </BotaoLinha>
        </div>
      </form>

      <section id="calendario" className={s.resultado} aria-label="Calendário de posts" aria-live="polite">
        {posts.length === 0 ? (
          <div className={s.vazio}>
            <p>Preencha o seu negócio e clique em gerar. O calendário aparece aqui, com as datas comemorativas do mês já encaixadas.</p>
          </div>
        ) : (
          <>
            <div className={s.acoes}>
              <BotaoLinha compacto onClick={() => copiar(tudo, "Calendário copiado.")}>
                Copiar o calendário inteiro
              </BotaoLinha>
              <span className={s.nota}>
                {fonte === "ia" ? "Escrito pela IA no tom do seu negócio." : "Modelos prontos com os seus dados. Complete os trechos entre colchetes."}
              </span>
            </div>
            <ol className={s.lista}>
              {posts.map((p) => (
                <li key={p.data} className={s.post}>
                  <div className={s.postTopo}>
                    <span className={s.data}>
                      {dataBr(p.data)}, {p.diaSemana}
                    </span>
                    <span className="label">
                      {p.formato}
                      {p.comemoracao ? ` · ${p.comemoracao}` : ""}
                    </span>
                  </div>
                  <p className={s.tema}>{p.tema}</p>
                  <p className={s.legenda}>{p.legenda}</p>
                  <p className={s.detalhe}>
                    <b>Chamada:</b> {p.chamada}
                  </p>
                  <p className={s.tags}>{p.hashtags.join(" ")}</p>
                  <p className={s.detalhe}>
                    <b>Foto ou vídeo:</b> {p.ideiaImagem}
                  </p>
                  <button type="button" className={s.copiar} onClick={() => copiar(textoDoPost(p), "Legenda copiada.")}>
                    Copiar legenda
                  </button>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </div>
  );
}
