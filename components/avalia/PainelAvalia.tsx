"use client";

// Painel do Avalia Aqui: entrada por link no e-mail, dados do negócio,
// plaquinha com QR para a página do negócio, notas, recados e assinatura.

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabaseBrowser } from "@/lib/supabaseBrowser";
import { CampoLinha } from "@/components/Campos";
import { BotaoLinha } from "@/components/Botoes";
import { sugerirSlug } from "@/lib/avalia/validar";
import PlaquinhaAvalia from "./PlaquinhaAvalia";
import p from "@/components/painel/painel.module.css";
import s from "./avalia.module.css";

type Conta = {
  id: string;
  email: string;
  nome: string | null;
  slug: string | null;
  link_google: string | null;
  status: "teste" | "ativo" | "pausado" | "cancelado";
  temAssinatura: boolean;
};
type Resumo = { total: number; media: number; google: number; recados: number; porNota: number[] };
type Recado = { id: string; nota: number; recado: string; contato: string | null; lido: boolean; criado_em: string };

export default function PainelAvalia() {
  const [token, setToken] = useState<string | null>(null);
  const [pronto, setPronto] = useState(false);
  const [email, setEmail] = useState("");
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const [conta, setConta] = useState<Conta | null>(null);
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const [recados, setRecados] = useState<Recado[]>([]);
  const [info, setInfo] = useState({ limiteTeste: 30, totalGeral: 0, pagamento: false, preco: "" });
  const [perfil, setPerfil] = useState({ nome: "", slug: "", link_google: "" });
  const [ocupado, setOcupado] = useState(false);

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
    const r = await fetch("/api/avalia/conta", { headers: auth() });
    const d = await r.json();
    if (!d.ok) return setErro(d.erro ?? "Não foi possível carregar.");
    setErro("");
    setConta(d.conta);
    setResumo(d.resumo90);
    setRecados(d.recados);
    setInfo({ limiteTeste: d.limiteTeste, totalGeral: d.totalGeral, pagamento: d.pagamento, preco: d.preco });
    setPerfil({ nome: d.conta.nome ?? "", slug: d.conta.slug ?? "", link_google: d.conta.link_google ?? "" });
  }, [token, auth]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    const r = await fetch("/api/avalia/entrar", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const d = await r.json();
    if (!d.ok) setErro(d.erro ?? "Tente de novo.");
    else setAviso(d.mensagem);
  }

  async function sair() {
    await supabaseBrowser()?.auth.signOut();
    setToken(null);
    setConta(null);
  }

  async function salvarPerfil(e: FormEvent) {
    e.preventDefault();
    setOcupado(true);
    const r = await fetch("/api/avalia/conta", {
      method: "PUT",
      headers: auth({ "content-type": "application/json" }),
      body: JSON.stringify(perfil),
    });
    const d = await r.json();
    setOcupado(false);
    setErro(d.ok ? "" : (d.erro ?? "Falha ao salvar."));
    setAviso(d.ok ? "Dados salvos." : "");
    if (d.ok) carregar();
  }

  async function marcarLido(rc: Recado) {
    const r = await fetch("/api/avalia/respostas", {
      method: "PATCH",
      headers: auth({ "content-type": "application/json" }),
      body: JSON.stringify({ id: rc.id, lido: !rc.lido }),
    });
    if ((await r.json()).ok) carregar();
  }

  async function assinatura(metodo: "POST" | "DELETE") {
    if (metodo === "DELETE" && !window.confirm("Cancelar a assinatura? A plaquinha continua levando ao Google, mas notas e recados deixam de ser gravados.")) return;
    setOcupado(true);
    setErro("");
    const r = await fetch("/api/avalia/assinatura", { method: metodo, headers: auth() });
    const d = await r.json();
    setOcupado(false);
    if (!d.ok) return setErro(d.erro ?? "Tente de novo.");
    if (d.link) window.location.href = d.link;
    else {
      setAviso("Assinatura cancelada. Nenhuma nova cobrança será feita.");
      carregar();
    }
  }

  if (!pronto) return null;

  if (!token) {
    return (
      <form className={p.entrar} onSubmit={entrar}>
        <p className="mudo">Digite seu e-mail. Você recebe um link para entrar, sem senha. No primeiro acesso a conta é criada, com {info.limiteTeste} respostas grátis para testar.</p>
        <CampoLinha rotulo="Seu e-mail" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        {erro && <p role="alert">{erro}</p>}
        {aviso && <p role="status">{aviso}</p>}
        <BotaoLinha tipo="submit" primario>
          Receber link de entrada
        </BotaoLinha>
      </form>
    );
  }

  if (!conta) {
    return erro ? (
      <div className={p.entrar}>
        <p role="alert">{erro}</p>
        <BotaoLinha onClick={sair}>Sair</BotaoLinha>
      </div>
    ) : (
      <p className="mudo">Carregando…</p>
    );
  }

  const pagina = conta.slug && typeof window !== "undefined" ? `${window.location.origin}/a/${conta.slug}` : null;
  const naoLidos = recados.filter((r) => !r.lido).length;
  const gravando = conta.status === "ativo" || (conta.status === "teste" && info.totalGeral < info.limiteTeste);

  return (
    <div className={p.painel} style={{ maxWidth: 1180 }}>
      <div className={p.topo}>
        <strong>{conta.nome || conta.email}</strong>
        <button type="button" className={`label ${p.sair}`} onClick={sair}>
          Sair
        </button>
      </div>

      <dl className={p.numeros}>
        <div>
          <dt className="label">Nota média (90 dias)</dt>
          <dd>{resumo?.total ? resumo.media.toLocaleString("pt-BR") : "–"}</dd>
        </div>
        <div>
          <dt className="label">Respostas</dt>
          <dd>{resumo?.total ?? 0}</dd>
        </div>
        <div>
          <dt className="label">Foram ao Google</dt>
          <dd>{resumo?.google ?? 0}</dd>
        </div>
        <div>
          <dt className="label">Plano</dt>
          <dd className={p.situacao}>
            {conta.status === "ativo" ? "Completo" : conta.status === "teste" ? `Teste (${Math.max(0, info.limiteTeste - info.totalGeral)} restantes)` : "Pausado"}
          </dd>
        </div>
      </dl>

      {erro && <p role="alert" className={s.alerta}>{erro}</p>}
      {aviso && <p role="status" className={s.nota}>{aviso}</p>}
      {!gravando && conta.slug && (
        <p className={s.alerta}>Sua página continua levando os clientes ao Google, mas notas e recados não estão sendo gravados. Assine abaixo para voltar a receber.</p>
      )}

      <section aria-labelledby="t-dados" className={p.bloco}>
        <h2 id="t-dados" className="label">Seu negócio</h2>
        <form className={p.form} onSubmit={salvarPerfil}>
          <CampoLinha
            rotulo="Nome do negócio"
            required
            maxLength={60}
            value={perfil.nome}
            onChange={(e) => {
              const nome = e.target.value;
              setPerfil((x) => ({ ...x, nome, slug: conta.slug || x.slug !== sugerirSlug(x.nome) ? x.slug : sugerirSlug(nome) }));
            }}
          />
          <CampoLinha rotulo="Endereço da sua página (ex.: barbearia-risco)" required maxLength={40} value={perfil.slug} onChange={(e) => setPerfil({ ...perfil, slug: e.target.value.toLowerCase() })} />
          <CampoLinha rotulo="Link de avaliação do Google" required maxLength={500} inputMode="url" value={perfil.link_google} onChange={(e) => setPerfil({ ...perfil, link_google: e.target.value })} />
          <BotaoLinha tipo="submit" compacto>
            {ocupado ? "Salvando…" : "Salvar dados"}
          </BotaoLinha>
        </form>
        <p className={s.nota}>
          Não sabe o link do Google? Veja o passo a passo na <a href="/avalia#t-link">página do Avalia Aqui</a>.
        </p>
      </section>

      {pagina && (
        <section aria-labelledby="t-placa" className={p.bloco}>
          <h2 id="t-placa" className="label">Sua plaquinha</h2>
          <p className={s.nota}>
            Sua página: <a href={pagina} target="_blank" rel="noopener noreferrer">{pagina}</a>
          </p>
          <PlaquinhaAvalia destino={pagina} nomeInicial={conta.nome ?? ""} />
        </section>
      )}

      {resumo && resumo.total > 0 && (
        <section aria-labelledby="t-notas" className={p.bloco}>
          <h2 id="t-notas" className="label">Notas dos últimos 90 dias</h2>
          <ul className={s.barras}>
            {[5, 4, 3, 2, 1].map((n) => (
              <li key={n}>
                <span>{n} ★</span>
                <span className={s.barra} aria-hidden="true">
                  <span style={{ width: `${(resumo.porNota[n - 1] / resumo.total) * 100}%` }} />
                </span>
                <span>{resumo.porNota[n - 1]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="t-recados" className={p.bloco}>
        <h2 id="t-recados" className="label">Recados {naoLidos ? `(${naoLidos} novos)` : ""}</h2>
        {recados.length === 0 ? (
          <p className="mudo">Nenhum recado ainda. Quando um cliente deixar, você recebe por e-mail e ele aparece aqui.</p>
        ) : (
          <ul className={p.contatos}>
            {recados.map((rc) => (
              <li key={rc.id} data-status={rc.lido ? "arquivado" : "novo"}>
                <div>
                  <strong>
                    Nota {rc.nota} · {new Date(rc.criado_em).toLocaleDateString("pt-BR")}
                  </strong>
                  <span>{rc.recado}</span>
                  {rc.contato && <span className="mudo">Contato: {rc.contato}</span>}
                </div>
                <button type="button" className={s.marcar} onClick={() => marcarLido(rc)}>
                  {rc.lido ? "Marcar como novo" : "Marcar como lido"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="t-plano" className={p.bloco}>
        <h2 id="t-plano" className="label">Plano completo</h2>
        {conta.status === "ativo" ? (
          <>
            <p className="mudo">Plano completo ativo, {info.preco}. Respostas ilimitadas. Cancele quando quiser, sem multa.</p>
            {info.pagamento && conta.temAssinatura && (
              <BotaoLinha compacto onClick={() => assinatura("DELETE")}>
                {ocupado ? "Cancelando…" : "Cancelar assinatura"}
              </BotaoLinha>
            )}
          </>
        ) : info.pagamento ? (
          <>
            <p className="mudo">Notas e recados ilimitados, com aviso por e-mail, por {info.preco}. Pagamento no Mercado Pago; cancele quando quiser.</p>
            <BotaoLinha primario onClick={() => assinatura("POST")}>
              {ocupado ? "Abrindo o Mercado Pago…" : `Assinar por ${info.preco}`}
            </BotaoLinha>
          </>
        ) : (
          <p className="mudo">A assinatura online abre em breve. Por enquanto, o estúdio combina o pagamento com você.</p>
        )}
      </section>
    </div>
  );
}
