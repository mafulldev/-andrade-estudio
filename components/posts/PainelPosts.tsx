"use client";

// Painel do plano mensal do Estúdio de Posts: entrada por link no e-mail,
// perfil do negócio salvo, gerar calendários, editar cada post, marcar como
// postado e assinatura.

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { supabaseBrowser } from "@/lib/supabaseBrowser";
import { CampoArea, CampoLinha } from "@/components/Campos";
import { BotaoLinha } from "@/components/Botoes";
import { mostrarToast } from "@/components/Toast";
import { OBJETIVOS, ROTULO_OBJETIVO, ROTULO_TOM, TONS, type PerfilPosts } from "@/lib/posts/perfil";
import type { Formato, Post } from "@/lib/posts/regras";
import { dataBr, mesBr, mesesPlanejaveis, textoDoCalendario, textoDoPost } from "@/lib/posts/texto";
import p from "@/components/painel/painel.module.css";
import s from "./posts.module.css";

type Status = "teste" | "ativo" | "pausado" | "cancelado";
type Conta = { id: string; email: string; perfil: PerfilPosts | null; status: Status; temAssinatura: boolean };
type Resumo = { id: string; mes: string; fonte: "ia" | "regras"; criado_em: string; total: number; postados: number };
type PostSalvo = Post & { postado?: boolean };
type Calendario = { id: string; mes: string; fonte: "ia" | "regras"; posts: PostSalvo[] };
type Info = {
  totalGerados: number;
  limites: { teste: { calendariosTotal: number; postsMax: number }; ativo: { calendariosMes: number; postsMax: number } };
  quantidades: number[];
  pagamento: boolean;
  preco: string;
};

const VAZIO: PerfilPosts = { nome: "", segmento: "", cidade: "", publico: "", produtos: "", diferenciais: "", tom: "descontraido", objetivo: "vender" };
const FORMATOS: Formato[] = ["Feed", "Carrossel", "Reels", "Stories"];

export default function PainelPosts() {
  const [token, setToken] = useState<string | null>(null);
  const [pronto, setPronto] = useState(false);
  const [email, setEmail] = useState("");
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const [conta, setConta] = useState<Conta | null>(null);
  const [lista, setLista] = useState<Resumo[]>([]);
  const [info, setInfo] = useState<Info | null>(null);
  const [perfil, setPerfil] = useState<PerfilPosts>(VAZIO);
  const meses = useMemo(() => mesesPlanejaveis(), []);
  const [mes, setMes] = useState(meses[new Date().getDate() > 10 ? 1 : 0].valor);
  const [quantidade, setQuantidade] = useState(12);
  const [aberto, setAberto] = useState<Calendario | null>(null);
  const [editando, setEditando] = useState<number | null>(null);
  const [ocupado, setOcupado] = useState<"" | "perfil" | "gerar" | "assinar" | "editar">("");

  useEffect(() => {
    const sb = supabaseBrowser();
    if (!sb) {
      setPronto(true);
      return;
    }
    sb.auth.getSession().then(({ data }) => {
      setToken(data.session?.access_token ?? null);
      setPronto(true);
    });
    const { data } = sb.auth.onAuthStateChange((_e, sessao) => setToken(sessao?.access_token ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  const auth = useCallback((extra: Record<string, string> = {}) => ({ ...extra, authorization: `Bearer ${token}` }), [token]);

  const carregar = useCallback(async () => {
    if (!token) return;
    const r = await fetch("/api/posts/conta", { headers: auth() });
    const d = await r.json();
    if (!d.ok) return setErro(d.erro ?? "Não foi possível carregar.");
    setErro("");
    setConta(d.conta);
    setLista(d.calendarios);
    setInfo({ totalGerados: d.totalGerados, limites: d.limites, quantidades: d.quantidades, pagamento: d.pagamento, preco: d.preco });
    setPerfil({ ...VAZIO, ...(d.conta.perfil ?? {}) });
  }, [token, auth]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const campo = (k: keyof PerfilPosts) => (e: { target: { value: string } }) => setPerfil((x) => ({ ...x, [k]: e.target.value }));

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    const r = await fetch("/api/posts/entrar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
    const d = await r.json();
    if (!d.ok) setErro(d.erro ?? "Tente de novo.");
    else setAviso(d.mensagem);
  }

  async function sair() {
    await supabaseBrowser()?.auth.signOut();
    setToken(null);
    setConta(null);
    setAberto(null);
  }

  async function salvarPerfil(e: FormEvent) {
    e.preventDefault();
    setOcupado("perfil");
    const r = await fetch("/api/posts/conta", { method: "PUT", headers: auth({ "content-type": "application/json" }), body: JSON.stringify({ perfil }) });
    const d = await r.json();
    setOcupado("");
    setErro(d.ok ? "" : (d.erro ?? "Falha ao salvar."));
    if (d.ok) {
      mostrarToast("Dados do negócio salvos.");
      carregar();
    }
  }

  async function gerar() {
    setOcupado("gerar");
    setErro("");
    try {
      const r = await fetch("/api/posts/calendarios", { method: "POST", headers: auth({ "content-type": "application/json" }), body: JSON.stringify({ mes, quantidade }) });
      const d = await r.json();
      if (!d.ok) return setErro(d.erro ?? "Não foi possível gerar agora.");
      setAberto(d.calendario);
      setEditando(null);
      carregar();
      requestAnimationFrame(() => document.getElementById("t-aberto")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch {
      setErro("Sem conexão. Tente de novo.");
    } finally {
      setOcupado("");
    }
  }

  async function abrir(id: string) {
    const r = await fetch(`/api/posts/calendarios?id=${id}`, { headers: auth() });
    const d = await r.json();
    if (!d.ok) return setErro(d.erro ?? "Não foi possível abrir.");
    setAberto(d.calendario);
    setEditando(null);
    requestAnimationFrame(() => document.getElementById("t-aberto")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function salvarPost(indice: number, edicao: Record<string, unknown>) {
    if (!aberto) return false;
    setOcupado("editar");
    const r = await fetch("/api/posts/calendarios", {
      method: "PATCH",
      headers: auth({ "content-type": "application/json" }),
      body: JSON.stringify({ id: aberto.id, indice, edicao }),
    });
    const d = await r.json();
    setOcupado("");
    if (!d.ok) {
      mostrarToast(d.erro ?? "Falha ao salvar.");
      return false;
    }
    setAberto((c) => (c ? { ...c, posts: c.posts.map((x, i) => (i === indice ? d.post : x)) } : c));
    setLista((l) => l.map((c) => (c.id === aberto.id ? { ...c, postados: aberto.posts.filter((x, i) => (i === indice ? d.post.postado : x.postado)).length } : c)));
    return true;
  }

  async function copiar(texto: string, msg: string) {
    try {
      await navigator.clipboard.writeText(texto);
      mostrarToast(msg);
    } catch {
      mostrarToast("Não deu para copiar. Selecione o texto e copie.");
    }
  }

  async function assinatura(metodo: "POST" | "DELETE") {
    if (metodo === "DELETE" && !window.confirm("Cancelar a assinatura? Seus calendários continuam salvos, mas não dá para gerar novos.")) return;
    setOcupado("assinar");
    setErro("");
    const r = await fetch("/api/posts/assinatura", { method: metodo, headers: auth() });
    const d = await r.json();
    setOcupado("");
    if (!d.ok) return setErro(d.erro ?? "Tente de novo.");
    if (d.link) window.location.href = d.link;
    else {
      mostrarToast("Assinatura cancelada. Nenhuma nova cobrança será feita.");
      carregar();
    }
  }

  if (!pronto) return null;

  if (!token) {
    return (
      <form className={p.entrar} onSubmit={entrar}>
        <p className="mudo">Digite seu e-mail. Você recebe um link para entrar, sem senha. No primeiro acesso a conta é criada, com um calendário grátis para testar.</p>
        <CampoLinha rotulo="Seu e-mail" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        {erro && <p role="alert">{erro}</p>}
        {aviso && <p role="status">{aviso}</p>}
        <BotaoLinha tipo="submit" primario>
          Receber link de entrada
        </BotaoLinha>
      </form>
    );
  }

  if (!conta || !info) {
    return erro ? (
      <div className={p.entrar}>
        <p role="alert">{erro}</p>
        <BotaoLinha onClick={sair}>Sair</BotaoLinha>
      </div>
    ) : (
      <p className="mudo">Carregando…</p>
    );
  }

  const ativo = conta.status === "ativo";
  const noMes = lista.filter((c) => c.mes === mes).length;
  const restantes = ativo ? Math.max(0, info.limites.ativo.calendariosMes - noMes) : conta.status === "teste" ? Math.max(0, info.limites.teste.calendariosTotal - info.totalGerados) : 0;
  const maxPosts = ativo ? info.limites.ativo.postsMax : info.limites.teste.postsMax;
  const quantidades = info.quantidades.filter((n) => n <= maxPosts);
  const temPerfil = !!conta.perfil;

  return (
    <div className={p.painel} style={{ maxWidth: 1180 }}>
      <div className={p.topo}>
        <strong>{conta.perfil?.nome || conta.email}</strong>
        <button type="button" className={`label ${p.sair}`} onClick={sair}>
          Sair
        </button>
      </div>

      <dl className={p.numeros}>
        <div>
          <dt className="label">Plano</dt>
          <dd className={p.situacao}>{ativo ? "Mensal" : conta.status === "teste" ? "Teste grátis" : "Pausado"}</dd>
        </div>
        <div>
          <dt className="label">Calendários salvos</dt>
          <dd>{info.totalGerados}</dd>
        </div>
        <div>
          <dt className="label">{ativo ? `Restam em ${mesBr(mes)}` : "Restam no teste"}</dt>
          <dd>{restantes}</dd>
        </div>
      </dl>

      {erro && <p role="alert" className={s.alerta}>{erro}</p>}

      <section aria-labelledby="t-negocio" className={p.bloco}>
        <h2 id="t-negocio" className="label">Seu negócio</h2>
        <form className={s.formulario} onSubmit={salvarPerfil}>
          <fieldset className={s.grupo}>
            <legend className="label">Dados</legend>
            <CampoLinha rotulo="Nome do negócio" required maxLength={60} value={perfil.nome} onChange={campo("nome")} />
            <CampoLinha rotulo="Segmento (ex.: barbearia, doceria)" required maxLength={60} value={perfil.segmento} onChange={campo("segmento")} />
            <CampoLinha rotulo="Cidade" maxLength={60} value={perfil.cidade} onChange={campo("cidade")} />
            <CampoLinha rotulo="Quem é o seu cliente" maxLength={200} value={perfil.publico} onChange={campo("publico")} />
            <CampoArea rotulo="Produtos ou serviços (um por linha)" maxLength={800} value={perfil.produtos} onChange={campo("produtos")} />
            <CampoArea rotulo="O que só você tem (diferenciais)" maxLength={400} rows={2} value={perfil.diferenciais} onChange={campo("diferenciais")} />
            <p className={s.nota}>Não use dados pessoais de clientes.</p>
          </fieldset>
          <fieldset className={s.grupo}>
            <legend className="label">Tom das legendas</legend>
            <div className={s.opcoes} role="radiogroup" aria-label="Tom das legendas">
              {TONS.map((t) => (
                <button key={t} type="button" role="radio" aria-checked={perfil.tom === t} className={s.opcao} onClick={() => setPerfil((x) => ({ ...x, tom: t }))}>
                  {ROTULO_TOM[t]}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className={s.grupo}>
            <legend className="label">Objetivo</legend>
            <div className={s.opcoes} role="radiogroup" aria-label="Objetivo">
              {OBJETIVOS.map((o) => (
                <button key={o} type="button" role="radio" aria-checked={perfil.objetivo === o} className={s.opcao} onClick={() => setPerfil((x) => ({ ...x, objetivo: o }))}>
                  {ROTULO_OBJETIVO[o]}
                </button>
              ))}
            </div>
          </fieldset>
          <div className={s.acoes}>
            <BotaoLinha tipo="submit" compacto>
              {ocupado === "perfil" ? "Salvando…" : "Salvar dados"}
            </BotaoLinha>
          </div>
        </form>
      </section>

      <section aria-labelledby="t-gerar" className={p.bloco}>
        <h2 id="t-gerar" className="label">Novo calendário</h2>
        <div className={s.formulario}>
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
          <fieldset className={s.grupo}>
            <legend className="label">Quantos posts</legend>
            <div className={s.opcoes} role="radiogroup" aria-label="Quantidade de posts">
              {quantidades.map((n) => (
                <button key={n} type="button" role="radio" aria-checked={quantidade === n} className={s.opcao} onClick={() => setQuantidade(n)}>
                  {n} posts
                </button>
              ))}
            </div>
          </fieldset>
          {!temPerfil && <p className={s.nota}>Salve os dados do seu negócio acima para gerar.</p>}
          {temPerfil && restantes === 0 && (
            <p className={s.nota}>{ativo ? "Você já usou os calendários deste mês. Escolha outro mês ou edite um dos salvos." : "Assine o plano mensal abaixo para gerar novos calendários."}</p>
          )}
          <div className={s.acoes}>
            <BotaoLinha primario onClick={gerar} cursor="GERAR">
              {ocupado === "gerar" ? "Gerando, leva alguns segundos…" : "Gerar calendário"}
            </BotaoLinha>
          </div>
        </div>
      </section>

      {lista.length > 0 && (
        <section aria-labelledby="t-salvos" className={p.bloco}>
          <h2 id="t-salvos" className="label">Calendários salvos</h2>
          <ul className={p.contatos}>
            {lista.map((c) => (
              <li key={c.id} data-status={aberto?.id === c.id ? "novo" : "arquivado"}>
                <div>
                  <strong>{mesBr(c.mes)}</strong>
                  <span className="mudo">
                    {c.total} posts · {c.postados} postados · gerado em {new Date(c.criado_em).toLocaleDateString("pt-BR")}
                  </span>
                </div>
                <button type="button" className={s.copiar} onClick={() => abrir(c.id)}>
                  Abrir
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {aberto && (
        <section id="t-aberto" aria-labelledby="t-aberto-titulo" className={p.bloco}>
          <h2 id="t-aberto-titulo" className="label">Calendário de {mesBr(aberto.mes)}</h2>
          <div className={s.acoes}>
            <BotaoLinha compacto onClick={() => copiar(textoDoCalendario(aberto.posts), "Calendário inteiro copiado.")}>
              Copiar o mês inteiro
            </BotaoLinha>
            {aberto.fonte === "regras" && <span className={s.nota}>Feito com modelos prontos (a IA não respondeu a tempo). Edite à vontade.</span>}
          </div>
          <ol className={s.lista}>
            {aberto.posts.map((post, i) => (
              <li key={`${post.data}-${i}`} className={s.post} data-postado={post.postado ? "true" : undefined}>
                <div className={s.postTopo}>
                  <span className={s.data}>
                    {dataBr(post.data)} · {post.diaSemana}
                    {post.comemoracao ? ` · ${post.comemoracao}` : ""}
                  </span>
                  <span className="label">{post.formato}</span>
                </div>
                {editando === i ? (
                  <EditarPost post={post} salvando={ocupado === "editar"} onCancelar={() => setEditando(null)} onSalvar={async (ed) => (await salvarPost(i, ed)) && setEditando(null)} />
                ) : (
                  <>
                    <p className={s.tema}>{post.tema}</p>
                    <p className={s.legenda}>{post.legenda}</p>
                    <p className={s.detalhe}>
                      <b>Chamada:</b> {post.chamada}
                    </p>
                    <p className={s.tags}>{post.hashtags.join(" ")}</p>
                    <p className={s.detalhe}>
                      <b>Foto ou vídeo:</b> {post.ideiaImagem}
                    </p>
                    <div className={s.acoesPost}>
                      <button type="button" className={s.copiar} onClick={() => copiar(textoDoPost(post), "Legenda copiada.")}>
                        Copiar legenda
                      </button>
                      <button type="button" className={s.copiar} onClick={() => setEditando(i)}>
                        Editar
                      </button>
                      <label className={s.marcarPostado}>
                        <input type="checkbox" checked={!!post.postado} onChange={(e) => salvarPost(i, { ...post, postado: e.target.checked })} />
                        Já postei
                      </label>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-labelledby="t-plano" className={p.bloco}>
        <h2 id="t-plano" className="label">Plano mensal</h2>
        {ativo ? (
          <>
            <p className="mudo">
              Plano mensal ativo, {info.preco}. Até {info.limites.ativo.calendariosMes} calendários por mês, com até {info.limites.ativo.postsMax} posts cada. Cancele quando quiser, sem multa.
            </p>
            {info.pagamento && conta.temAssinatura && (
              <BotaoLinha compacto onClick={() => assinatura("DELETE")}>
                {ocupado === "assinar" ? "Cancelando…" : "Cancelar assinatura"}
              </BotaoLinha>
            )}
          </>
        ) : info.pagamento ? (
          <>
            <p className="mudo">
              Até {info.limites.ativo.calendariosMes} calendários por mês com IA, até {info.limites.ativo.postsMax} posts cada, tudo salvo e editável, por {info.preco}. Pagamento no Mercado Pago; cancele quando quiser.
            </p>
            <BotaoLinha primario onClick={() => assinatura("POST")}>
              {ocupado === "assinar" ? "Abrindo o Mercado Pago…" : `Assinar por ${info.preco}`}
            </BotaoLinha>
          </>
        ) : (
          <p className="mudo">A assinatura online abre em breve. Por enquanto, o estúdio combina o pagamento com você.</p>
        )}
      </section>
    </div>
  );
}

function EditarPost({
  post,
  salvando,
  onSalvar,
  onCancelar,
}: {
  post: PostSalvo;
  salvando: boolean;
  onSalvar: (edicao: Record<string, unknown>) => void;
  onCancelar: () => void;
}) {
  const [f, setF] = useState({ tema: post.tema, formato: post.formato, legenda: post.legenda, chamada: post.chamada, hashtags: post.hashtags.join(" "), ideiaImagem: post.ideiaImagem });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  return (
    <form
      className={s.editar}
      onSubmit={(e) => {
        e.preventDefault();
        onSalvar({ ...f, hashtags: f.hashtags.split(/[\s,]+/).filter(Boolean), postado: !!post.postado });
      }}
    >
      <CampoLinha rotulo="Tema" maxLength={120} value={f.tema} onChange={set("tema")} />
      <div className={s.opcoes} role="radiogroup" aria-label="Formato">
        {FORMATOS.map((fm) => (
          <button key={fm} type="button" role="radio" aria-checked={f.formato === fm} className={s.opcao} onClick={() => setF((x) => ({ ...x, formato: fm }))}>
            {fm}
          </button>
        ))}
      </div>
      <CampoArea rotulo="Legenda" required maxLength={2200} rows={6} value={f.legenda} onChange={set("legenda")} />
      <CampoLinha rotulo="Chamada" maxLength={160} value={f.chamada} onChange={set("chamada")} />
      <CampoLinha rotulo="Hashtags (separadas por espaço)" maxLength={1200} value={f.hashtags} onChange={set("hashtags")} />
      <CampoArea rotulo="Ideia de foto ou vídeo" maxLength={300} rows={2} value={f.ideiaImagem} onChange={set("ideiaImagem")} />
      <div className={s.acoesPost}>
        <BotaoLinha tipo="submit" compacto>
          {salvando ? "Salvando…" : "Salvar post"}
        </BotaoLinha>
        <button type="button" className={s.copiar} onClick={onCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
