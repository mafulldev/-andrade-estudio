"use client";

// Admin > Atendente: cadastra negócios assinantes e acompanha uso do mês,
// contatos e status. O código de instalação de cada um sai pronto para colar.

import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminNav from "@/components/admin/AdminNav";
import { useAdmin } from "@/components/admin/useAdmin";
import { mostrarToast } from "@/components/Toast";
import { CampoArea, CampoLinha } from "@/components/Campos";
import { BotaoLinha } from "@/components/Botoes";
import { codigoInstalacao, STATUS_NEGOCIO } from "@/lib/atendente/validar";
import s from "@/app/admin/admin.module.css";

type Negocio = {
  id: string;
  slug: string;
  nome: string;
  dono_email: string;
  status: string;
  dominios: string[];
  limite_ia_mes: number;
  dono_id: string | null;
  uso: { mensagens: number; mensagens_ia: number } | null;
  contatos: number;
  contatosNovos: number;
};

const VAZIO = {
  slug: "",
  dono_email: "",
  dominios: "",
  nome: "",
  segmento: "",
  local: "",
  horarios: "",
  servicos: "",
  perguntas: "",
  acao: "",
};

export default function AdminAtendente() {
  const { token, carregando, autorizado } = useAdmin();
  const [lista, setLista] = useState<Negocio[]>([]);
  const [form, setForm] = useState(VAZIO);
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    if (!token) return;
    const r = await fetch("/api/admin/atendente", { headers: autorizado() });
    const d = await r.json();
    if (d.ok) setLista(d.negocios);
    else mostrarToast(d.erro ?? "Falha ao carregar.");
  }, [token, autorizado]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function cadastrar(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    const { slug, dono_email, dominios, ...perfil } = form;
    const r = await fetch("/api/admin/atendente", {
      method: "POST",
      headers: autorizado({ "content-type": "application/json" }),
      body: JSON.stringify({ slug, dono_email, dominios, perfil }),
    });
    const d = await r.json();
    setSalvando(false);
    if (!d.ok) return mostrarToast(d.erro ?? "Falha ao cadastrar.");
    mostrarToast("Negócio cadastrado.");
    setForm(VAZIO);
    carregar();
  }

  async function mudar(id: string, mudancas: Record<string, unknown>) {
    const r = await fetch("/api/admin/atendente", {
      method: "PATCH",
      headers: autorizado({ "content-type": "application/json" }),
      body: JSON.stringify({ id, ...mudancas }),
    });
    const d = await r.json();
    if (!d.ok) return mostrarToast(d.erro ?? "Falha ao salvar.");
    carregar();
  }

  const campo = (k: keyof typeof VAZIO) => ({
    value: form[k],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value }),
  });

  if (carregando) return null;

  return (
    <div className={s.casca}>
      <AdminNav />
      <main className={s.conteudo}>
        <h1 className={s.tituloPagina}>Atendente com IA</h1>

        <section className={s.bloco} aria-labelledby="t-lista">
          <h2 id="t-lista" className="label">
            Negócios assinantes ({lista.length})
          </h2>
          {lista.length === 0 ? (
            <p className={s.vazio}>Nenhum negócio cadastrado ainda.</p>
          ) : (
            <div className={s.tabelaWrap}>
              <table className={s.tabela}>
                <thead>
                  <tr>
                    <th>Negócio</th>
                    <th>Status</th>
                    <th>Uso do mês</th>
                    <th>Contatos</th>
                    <th>Domínios</th>
                    <th>Instalação</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((n) => (
                    <tr key={n.id}>
                      <td>
                        <strong>{n.nome}</strong>
                        <br />
                        <span className="mudo">
                          {n.slug} · {n.dono_email}
                          {n.dono_id ? " · dono já entrou" : ""}
                        </span>
                      </td>
                      <td>
                        <select
                          aria-label={`Status de ${n.nome}`}
                          value={n.status}
                          onChange={(e) => mudar(n.id, { status: e.target.value })}
                        >
                          {STATUS_NEGOCIO.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        {n.uso?.mensagens ?? 0} msgs · IA {n.uso?.mensagens_ia ?? 0}/
                        {n.limite_ia_mes}
                      </td>
                      <td>
                        {n.contatos} ({n.contatosNovos} novos)
                      </td>
                      <td>{n.dominios.length ? n.dominios.join(", ") : "qualquer (teste)"}</td>
                      <td>
                        <button
                          type="button"
                          className={s.sair}
                          onClick={() => {
                            navigator.clipboard.writeText(codigoInstalacao(n.slug));
                            mostrarToast("Código copiado.");
                          }}
                        >
                          Copiar código
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className={`${s.bloco} ${s.blocoCartao}`} aria-labelledby="t-novo">
          <h2 id="t-novo" className="label">
            Cadastrar negócio
          </h2>
          <form onSubmit={cadastrar} style={{ display: "grid", gap: 16, maxWidth: 720 }}>
            <CampoLinha rotulo="Slug (ex.: salao-lirio)" required pattern="[a-z0-9\-]{3,40}" {...campo("slug")} />
            <CampoLinha rotulo="E-mail do dono (login do painel)" type="email" required {...campo("dono_email")} />
            <CampoLinha rotulo="Domínios do site, separados por vírgula (vazio = teste)" {...campo("dominios")} />
            <CampoLinha rotulo="Nome do negócio" required {...campo("nome")} />
            <CampoLinha rotulo="Segmento" {...campo("segmento")} />
            <CampoLinha rotulo="Bairro e cidade" {...campo("local")} />
            <CampoLinha rotulo="Horários" {...campo("horarios")} />
            <CampoArea rotulo="Serviços ou produtos, com preços" required {...campo("servicos")} />
            <CampoArea rotulo="Perguntas frequentes e regras" {...campo("perguntas")} />
            <CampoLinha rotulo="Próximo passo do cliente" {...campo("acao")} />
            <BotaoLinha tipo="submit" primario>
              {salvando ? "Salvando…" : "Cadastrar negócio"}
            </BotaoLinha>
          </form>
        </section>
      </main>
    </div>
  );
}
