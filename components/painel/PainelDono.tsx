"use client";

// Painel do dono do Atendente com IA: entrada por link no e-mail, contatos
// que o atendente capturou (com atalho para o WhatsApp), uso do mês, edição
// do que o atendente sabe e o código de instalação.

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabaseBrowser } from "@/lib/supabaseBrowser";
import { CampoArea, CampoLinha } from "@/components/Campos";
import { BotaoLinha } from "@/components/Botoes";
import { LIMITES, type Perfil } from "@/lib/atendente/perfis";
import { codigoInstalacao, STATUS_CONTATO } from "@/lib/atendente/validar";
import s from "./painel.module.css";

type Contato = {
  id: string;
  nome: string | null;
  contato: string;
  contato_tipo: "whatsapp" | "email";
  interesse: string | null;
  status: string;
  criado_em: string;
};

type Negocio = {
  id: string;
  slug: string;
  nome: string;
  perfil: Omit<Perfil, "nome">;
  status: string;
  limite_ia_mes: number;
  uso: { mensagens: number; mensagens_ia: number };
  temAssinatura: boolean;
  contatos: Contato[];
};

const ROTULO_STATUS: Record<string, string> = {
  novo: "Novo",
  respondido: "Respondido",
  arquivado: "Arquivado",
};

function linkContato(c: Contato): string {
  if (c.contato_tipo === "email") return `mailto:${c.contato}`;
  const d = c.contato.replace(/\D/g, "");
  return `https://wa.me/${d.length <= 11 ? `55${d}` : d}`;
}

export default function PainelDono() {
  const [token, setToken] = useState<string | null>(null);
  const [pronto, setPronto] = useState(false);
  const [email, setEmail] = useState("");
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const [negocios, setNegocios] = useState<Negocio[]>([]);
  const [ativo, setAtivo] = useState(0);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [pagamento, setPagamento] = useState(false);
  const [preco, setPreco] = useState("");
  const [assinando, setAssinando] = useState(false);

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

  const carregar = useCallback(async () => {
    if (!token) return;
    const r = await fetch("/api/painel/dados", { headers: { authorization: `Bearer ${token}` } });
    const d = await r.json();
    if (!d.ok) {
      setErro(d.erro ?? "Não foi possível carregar.");
      return;
    }
    setErro("");
    setNegocios(d.negocios);
    setPagamento(!!d.pagamento);
    setPreco(d.preco ?? "");
  }, [token]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const n = negocios[ativo];
  useEffect(() => {
    if (n) setPerfil({ nome: n.nome, ...VAZIO_PERFIL, ...n.perfil });
  }, [n]);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    const r = await fetch("/api/painel/entrar", {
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
    setNegocios([]);
  }

  async function marcar(c: Contato, status: string) {
    const r = await fetch("/api/painel/contato", {
      method: "PATCH",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ id: c.id, status }),
    });
    if ((await r.json()).ok) carregar();
  }

  async function salvarPerfil(e: FormEvent) {
    e.preventDefault();
    if (!n || !perfil) return;
    setSalvando(true);
    const r = await fetch("/api/painel/perfil", {
      method: "PUT",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ negocio_id: n.id, perfil }),
    });
    const d = await r.json();
    setSalvando(false);
    setAviso(d.ok ? "Salvo. O atendente já responde com as novas informações." : "");
    setErro(d.ok ? "" : (d.erro ?? "Falha ao salvar."));
    if (d.ok) carregar();
  }

  async function assinatura(metodo: "POST" | "DELETE") {
    if (!n) return;
    if (metodo === "DELETE" && !window.confirm("Cancelar a assinatura? O atendente sai do ar no seu site.")) return;
    setAssinando(true);
    setErro("");
    const r = await fetch("/api/painel/assinatura", {
      method: metodo,
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ negocio_id: n.id }),
    });
    const d = await r.json();
    setAssinando(false);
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
      <form className={s.entrar} onSubmit={entrar}>
        <p className="mudo">
          Digite o e-mail cadastrado no seu atendente. Você recebe um link para
          entrar, sem senha.
        </p>
        <CampoLinha
          rotulo="Seu e-mail"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {erro && <p role="alert">{erro}</p>}
        {aviso && <p role="status">{aviso}</p>}
        <BotaoLinha tipo="submit" primario>
          Receber link de entrada
        </BotaoLinha>
      </form>
    );
  }

  if (erro && !negocios.length) {
    return (
      <div className={s.entrar}>
        <p role="alert">{erro}</p>
        <BotaoLinha onClick={sair}>Sair e usar outro e-mail</BotaoLinha>
      </div>
    );
  }

  if (!n || !perfil) return <p className="mudo">Carregando…</p>;

  const campo = (k: keyof Perfil) => ({
    value: perfil[k],
    maxLength: LIMITES[k],
    onChange: (e: { target: { value: string } }) => setPerfil({ ...perfil, [k]: e.target.value }),
  });
  const novos = n.contatos.filter((c) => c.status === "novo").length;

  return (
    <div className={s.painel}>
      <div className={s.topo}>
        {negocios.length > 1 ? (
          <select aria-label="Escolha o negócio" value={ativo} onChange={(e) => setAtivo(Number(e.target.value))}>
            {negocios.map((x, i) => (
              <option key={x.id} value={i}>
                {x.nome}
              </option>
            ))}
          </select>
        ) : (
          <strong>{n.nome}</strong>
        )}
        <button type="button" className={`label ${s.sair}`} onClick={sair}>
          Sair
        </button>
      </div>

      <dl className={s.numeros}>
        <div>
          <dt className="label">Contatos novos</dt>
          <dd>{novos}</dd>
        </div>
        <div>
          <dt className="label">Mensagens no mês</dt>
          <dd>{n.uso.mensagens}</dd>
        </div>
        <div>
          <dt className="label">Respostas com IA</dt>
          <dd>
            {n.uso.mensagens_ia}
            <small> de {n.limite_ia_mes}</small>
          </dd>
        </div>
        <div>
          <dt className="label">Situação</dt>
          <dd className={s.situacao}>{n.status === "ativo" ? "No ar" : n.status === "teste" ? "Em teste" : "Pausado"}</dd>
        </div>
      </dl>

      <section aria-labelledby="t-assinatura" className={s.bloco}>
        <h2 id="t-assinatura" className="label">
          Assinatura
        </h2>
        {n.status === "ativo" ? (
          <>
            <p className="mudo">
              Assinatura ativa, {preco}, cobrada todo mês no cartão. Você pode cancelar quando quiser,
              sem multa.
            </p>
            {pagamento && n.temAssinatura && (
              <BotaoLinha compacto onClick={() => assinatura("DELETE")}>
                {assinando ? "Cancelando…" : "Cancelar assinatura"}
              </BotaoLinha>
            )}
          </>
        ) : pagamento ? (
          <>
            <p className="mudo">
              {n.status === "teste"
                ? `Seu atendente está em teste. Assine por ${preco} para deixá-lo no ar de vez.`
                : `Seu atendente está pausado. Assine de novo por ${preco} para voltar ao ar.`}{" "}
              O pagamento é feito no Mercado Pago, e você cancela quando quiser.
            </p>
            <BotaoLinha primario onClick={() => assinatura("POST")}>
              {assinando ? "Abrindo o Mercado Pago…" : `Assinar por ${preco}`}
            </BotaoLinha>
          </>
        ) : (
          <p className="mudo">A assinatura online abre em breve. Por enquanto, o estúdio combina o pagamento com você.</p>
        )}
      </section>

      <section aria-labelledby="t-contatos" className={s.bloco}>
        <h2 id="t-contatos" className="label">
          Contatos deixados no atendente
        </h2>
        {n.contatos.length === 0 ? (
          <p className="mudo">Nenhum contato ainda. Quando um cliente deixar telefone ou e-mail, ele aparece aqui.</p>
        ) : (
          <ul className={s.contatos}>
            {n.contatos.map((c) => (
              <li key={c.id} data-status={c.status}>
                <div>
                  <strong>{c.nome || "Sem nome"}</strong>
                  <a href={linkContato(c)} target="_blank" rel="noopener noreferrer">
                    {c.contato}
                  </a>
                  {c.interesse && <p className="mudo">{c.interesse}</p>}
                  <span className="label mudo">{new Date(c.criado_em).toLocaleString("pt-BR")}</span>
                </div>
                <select
                  aria-label={`Situação do contato ${c.nome || c.contato}`}
                  value={c.status}
                  onChange={(e) => marcar(c, e.target.value)}
                >
                  {STATUS_CONTATO.map((st) => (
                    <option key={st} value={st}>
                      {ROTULO_STATUS[st]}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="t-perfil" className={s.bloco}>
        <h2 id="t-perfil" className="label">
          O que o seu atendente sabe
        </h2>
        <form className={s.form} onSubmit={salvarPerfil}>
          <CampoLinha rotulo="Nome do negócio" required {...campo("nome")} />
          <CampoLinha rotulo="Segmento" {...campo("segmento")} />
          <CampoLinha rotulo="Bairro e cidade" {...campo("local")} />
          <CampoLinha rotulo="Horários" {...campo("horarios")} />
          <CampoArea rotulo="Serviços ou produtos, com preços" required {...campo("servicos")} />
          <CampoArea rotulo="Perguntas frequentes e regras" {...campo("perguntas")} />
          <CampoLinha rotulo="Próximo passo do cliente" {...campo("acao")} />
          {erro && <p role="alert">{erro}</p>}
          {aviso && <p role="status">{aviso}</p>}
          <BotaoLinha tipo="submit" primario>
            {salvando ? "Salvando…" : "Salvar"}
          </BotaoLinha>
        </form>
      </section>

      <section aria-labelledby="t-instalar" className={s.bloco}>
        <h2 id="t-instalar" className="label">
          Instalação no seu site
        </h2>
        <p className="mudo">Cole esta linha antes de &lt;/body&gt; em todas as páginas do site. O estúdio pode fazer isso por você.</p>
        <code className={s.codigo}>{codigoInstalacao(n.slug)}</code>
        <BotaoLinha compacto onClick={() => navigator.clipboard.writeText(codigoInstalacao(n.slug))}>
          Copiar código
        </BotaoLinha>
      </section>
    </div>
  );
}

const VAZIO_PERFIL: Omit<Perfil, "nome"> = {
  segmento: "",
  local: "",
  horarios: "",
  servicos: "",
  perguntas: "",
  acao: "",
};
