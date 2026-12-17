"use client";

// Painel do plano completo do Orçamento: entrada por link no e-mail, dados
// do profissional, novo orçamento com link de aceite, lista com situação
// (marcar pago ou cancelar) e assinatura.

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabaseBrowser } from "@/lib/supabaseBrowser";
import { CampoLinha } from "@/components/Campos";
import { BotaoLinha } from "@/components/Botoes";
import { formatarCentavos } from "@/lib/orcamento/calculo";
import MontadorOrcamento, { type DocumentoEnviado } from "./MontadorOrcamento";
import p from "@/components/painel/painel.module.css";
import s from "./orcamento.module.css";

type Conta = {
  id: string;
  email: string;
  nome: string | null;
  cidade: string | null;
  chave_pix: string | null;
  whatsapp: string | null;
  status: "teste" | "ativo" | "pausado" | "cancelado";
  temAssinatura: boolean;
};

type Doc = {
  id: string;
  numero: string;
  token: string;
  cliente_nome: string | null;
  total_centavos: number;
  status: string;
  validade: string;
  aceito_nome: string | null;
  criado_em: string;
};

const ROTULO: Record<string, string> = {
  enviado: "Aguardando o cliente",
  aceito: "Aprovado, aguardando Pix",
  recusado: "Recusado",
  pago: "Pago",
  cancelado: "Cancelado",
};

export default function PainelOrcamento() {
  const [token, setToken] = useState<string | null>(null);
  const [pronto, setPronto] = useState(false);
  const [email, setEmail] = useState("");
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const [conta, setConta] = useState<Conta | null>(null);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [info, setInfo] = useState({ limiteTeste: 5, pagamento: false, preco: "" });
  const [perfil, setPerfil] = useState({ nome: "", cidade: "", chave_pix: "", whatsapp: "" });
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
    const r = await fetch("/api/orcamento/conta", { headers: auth() });
    const d = await r.json();
    if (!d.ok) return setErro(d.erro ?? "Não foi possível carregar.");
    setErro("");
    setConta(d.conta);
    setDocs(d.documentos);
    setInfo({ limiteTeste: d.limiteTeste, pagamento: d.pagamento, preco: d.preco });
    setPerfil({
      nome: d.conta.nome ?? "",
      cidade: d.conta.cidade ?? "",
      chave_pix: d.conta.chave_pix ?? "",
      whatsapp: d.conta.whatsapp ?? "",
    });
  }, [token, auth]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    const r = await fetch("/api/orcamento/entrar", {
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
    const r = await fetch("/api/orcamento/conta", {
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

  const aoSalvar = useCallback(
    async (doc: DocumentoEnviado) => {
      const r = await fetch("/api/orcamento/documentos", {
        method: "POST",
        headers: auth({ "content-type": "application/json" }),
        body: JSON.stringify(doc),
      });
      const d = await r.json();
      if (!d.ok) return { erro: d.erro ?? "Não foi possível salvar." };
      carregar();
      return { link: d.link as string, numero: d.numero as string };
    },
    [auth, carregar],
  );

  async function marcar(doc: Doc, status: "pago" | "cancelado") {
    if (status === "cancelado" && !window.confirm(`Cancelar o orçamento ${doc.numero}? O link deixa de aceitar aprovação.`)) return;
    const r = await fetch("/api/orcamento/documentos", {
      method: "PATCH",
      headers: auth({ "content-type": "application/json" }),
      body: JSON.stringify({ id: doc.id, status }),
    });
    if ((await r.json()).ok) carregar();
  }

  async function assinatura(metodo: "POST" | "DELETE") {
    if (metodo === "DELETE" && !window.confirm("Cancelar a assinatura? Você volta a não poder salvar orçamentos novos.")) return;
    setOcupado(true);
    setErro("");
    const r = await fetch("/api/orcamento/assinatura", { method: metodo, headers: auth() });
    const d = await r.json();
    setOcupado(false);
    if (!d.ok) return setErro(d.erro ?? "Tente de novo.");
    if (d.link) window.location.href = d.link;
    else {
      setAviso("Assinatura cancelada. Nenhuma nova cobrança será feita.");
      carregar();
    }
  }

  const linkDe = (t: string) => `${window.location.origin}/o/${t}`;

  if (!pronto) return null;

  if (!token) {
    return (
      <form className={p.entrar} onSubmit={entrar}>
        <p className="mudo">Digite seu e-mail. Você recebe um link para entrar, sem senha. No primeiro acesso, a conta é criada e você ganha {info.limiteTeste} orçamentos grátis para testar.</p>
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

  const salvos = docs.length;
  const podeSalvar = conta.status === "ativo" || (conta.status === "teste" && salvos < info.limiteTeste);
  const aguardando = docs.filter((d) => d.status === "aceito").reduce((a, d) => a + d.total_centavos, 0);
  const recebido = docs.filter((d) => d.status === "pago").reduce((a, d) => a + d.total_centavos, 0);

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
          <dt className="label">Orçamentos</dt>
          <dd>{salvos}</dd>
        </div>
        <div>
          <dt className="label">Aprovados a receber</dt>
          <dd style={{ fontSize: "1.4rem" }}>{formatarCentavos(aguardando)}</dd>
        </div>
        <div>
          <dt className="label">Marcados como pagos</dt>
          <dd style={{ fontSize: "1.4rem" }}>{formatarCentavos(recebido)}</dd>
        </div>
        <div>
          <dt className="label">Plano</dt>
          <dd className={p.situacao}>
            {conta.status === "ativo" ? "Completo" : conta.status === "teste" ? `Teste (${Math.max(0, info.limiteTeste - salvos)} restantes)` : "Pausado"}
          </dd>
        </div>
      </dl>

      {erro && <p role="alert" className={s.alerta}>{erro}</p>}
      {aviso && <p role="status" className={s.nota}>{aviso}</p>}

      <section aria-labelledby="t-dados" className={p.bloco}>
        <h2 id="t-dados" className="label">Seus dados</h2>
        <form className={p.form} onSubmit={salvarPerfil}>
          <CampoLinha rotulo="Seu nome ou empresa" required maxLength={60} value={perfil.nome} onChange={(e) => setPerfil({ ...perfil, nome: e.target.value })} />
          <CampoLinha rotulo="Cidade" maxLength={40} value={perfil.cidade} onChange={(e) => setPerfil({ ...perfil, cidade: e.target.value })} />
          <CampoLinha rotulo="Chave Pix" maxLength={80} value={perfil.chave_pix} onChange={(e) => setPerfil({ ...perfil, chave_pix: e.target.value })} />
          <CampoLinha rotulo="WhatsApp para o cliente falar com você" inputMode="tel" maxLength={20} value={perfil.whatsapp} onChange={(e) => setPerfil({ ...perfil, whatsapp: e.target.value })} />
          <BotaoLinha tipo="submit" compacto>
            {ocupado ? "Salvando…" : "Salvar dados"}
          </BotaoLinha>
        </form>
      </section>

      <section aria-labelledby="t-novo" className={p.bloco}>
        <h2 id="t-novo" className="label">Novo orçamento</h2>
        {!conta.nome ? (
          <p className="mudo">Salve seus dados acima para começar.</p>
        ) : podeSalvar ? (
          <MontadorOrcamento
            profissional={{ nome: conta.nome, cidade: conta.cidade ?? "", chave: conta.chave_pix ?? "", whatsapp: conta.whatsapp ?? "" }}
            aoSalvar={aoSalvar}
          />
        ) : (
          <p className="mudo">
            {conta.status === "teste"
              ? `Você usou os ${info.limiteTeste} orçamentos do teste. Assine abaixo para continuar.`
              : "Sua assinatura está pausada. Assine abaixo para voltar a salvar orçamentos."}
          </p>
        )}
      </section>

      <section aria-labelledby="t-lista" className={p.bloco}>
        <h2 id="t-lista" className="label">Seus orçamentos</h2>
        {docs.length === 0 ? (
          <p className="mudo">Nenhum orçamento salvo ainda.</p>
        ) : (
          <ul className={p.contatos}>
            {docs.map((d) => (
              <li key={d.id} data-status={d.status === "cancelado" || d.status === "recusado" ? "arquivado" : d.status}>
                <div>
                  <strong>
                    {d.numero} · {d.cliente_nome || "Sem nome"} · {formatarCentavos(d.total_centavos)}
                  </strong>
                  <span className="mudo">
                    {ROTULO[d.status] ?? d.status}
                    {d.aceito_nome && d.status !== "enviado" ? ` por ${d.aceito_nome}` : ""}
                  </span>
                  <a href={linkDe(d.token)} target="_blank" rel="noopener noreferrer">
                    Abrir o link do cliente
                  </a>
                </div>
                <div className={s.acoes}>
                  {(d.status === "aceito" || d.status === "enviado") && (
                    <BotaoLinha compacto onClick={() => marcar(d, "pago")}>Marcar pago</BotaoLinha>
                  )}
                  {(d.status === "aceito" || d.status === "enviado") && (
                    <button type="button" className={s.remover} onClick={() => marcar(d, "cancelado")}>
                      Cancelar
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="t-plano" className={p.bloco}>
        <h2 id="t-plano" className="label">Plano completo</h2>
        {conta.status === "ativo" ? (
          <>
            <p className="mudo">Plano completo ativo, {info.preco}. Até 500 orçamentos por mês. Cancele quando quiser, sem multa.</p>
            {info.pagamento && conta.temAssinatura && (
              <BotaoLinha compacto onClick={() => assinatura("DELETE")}>
                {ocupado ? "Cancelando…" : "Cancelar assinatura"}
              </BotaoLinha>
            )}
          </>
        ) : info.pagamento ? (
          <>
            <p className="mudo">Até 500 orçamentos por mês, com link de aceite, Pix e aviso de vencimento, por {info.preco}. Pagamento no Mercado Pago; cancele quando quiser.</p>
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
