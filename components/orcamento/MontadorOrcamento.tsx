"use client";

// Montador de orçamento com cobrança Pix. Tudo roda no navegador: os dados
// do profissional ficam só neste aparelho (localStorage) e nada vai para o
// servidor. O Pix é estático, gerado a partir da chave do profissional, e o
// dinheiro cai direto na conta dele, sem intermediário.

import { useEffect, useMemo, useState } from "react";
import { CampoArea, CampoLinha } from "@/components/Campos";
import { BotaoLinha } from "@/components/Botoes";
import { gerarBrCode, normalizarChave } from "@/lib/pix/brcode";
import { gerarQr, qrParaSvgPath } from "@/lib/pix/qr";
import {
  entrada,
  formatarCentavos,
  numeroOrcamento,
  reaisParaCentavos,
  subtotal,
  total,
  validadeAte,
  type Item,
} from "@/lib/orcamento/calculo";
import { trackEvento } from "@/lib/eventos";
import s from "./orcamento.module.css";

type LinhaItem = { descricao: string; quantidade: string; valor: string };

const CHAVE_LOCAL = "andrade-orcamento-profissional";

const EXEMPLO: LinhaItem[] = [
  { descricao: "Troca de disjuntor bipolar 40 A", quantidade: "1", valor: "180,00" },
  { descricao: "Instalação de tomada 20 A (por ponto)", quantidade: "3", valor: "65,00" },
  { descricao: "Visita técnica e diagnóstico", quantidade: "1", valor: "90,00" },
];

const COBRANCAS = [
  { id: 100, rotulo: "Valor total" },
  { id: 50, rotulo: "Entrada de 50%" },
  { id: 30, rotulo: "Entrada de 30%" },
  { id: 0, rotulo: "Sem valor fixo" },
];

export type Profissional = { nome: string; cidade: string; chave: string; whatsapp: string };

export type DocumentoEnviado = {
  cliente_nome: string;
  itens: Item[];
  desconto_centavos: number;
  cobrar_percentual: number;
  condicoes: string;
  validade_dias: number;
};

type Props = {
  /** No painel: dados vêm da conta e o bloco "Seus dados" some. */
  profissional?: Profissional;
  /** No painel: salva no servidor e devolve o link público. */
  aoSalvar?: (d: DocumentoEnviado) => Promise<{ link: string; numero: string } | { erro: string }>;
};

export default function MontadorOrcamento({ profissional, aoSalvar }: Props = {}) {
  const [profLocal, setProf] = useState<Profissional>({ nome: "", cidade: "", chave: "", whatsapp: "" });
  const prof = profissional ?? profLocal;
  const [salvo, setSalvo] = useState<{ link: string; numero: string } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroSalvar, setErroSalvar] = useState("");
  const [cliente, setCliente] = useState("");
  const [linhas, setLinhas] = useState<LinhaItem[]>(EXEMPLO);
  const [desconto, setDesconto] = useState("");
  const [dias, setDias] = useState("7");
  const [condicoes, setCondicoes] = useState("Material incluso. Garantia de 90 dias no serviço.");
  const [cobranca, setCobranca] = useState(100);
  const [numero, setNumero] = useState("ORC");
  const [hoje, setHoje] = useState<Date | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    setNumero(numeroOrcamento());
    setHoje(new Date());
    if (profissional) return;
    try {
      const salvo = localStorage.getItem(CHAVE_LOCAL);
      if (salvo) setProf((p) => ({ ...p, ...JSON.parse(salvo) }));
    } catch {
      // sem armazenamento: segue sem lembrar
    }
  }, []);

  useEffect(() => {
    if (profissional) return;
    try {
      localStorage.setItem(CHAVE_LOCAL, JSON.stringify(profLocal));
    } catch {
      // ignora
    }
  }, [profLocal, profissional]);

  const itens: Item[] = linhas
    .map((l) => ({
      descricao: l.descricao.trim(),
      quantidade: Math.max(0, Number(l.quantidade.replace(",", ".")) || 0),
      unitarioCentavos: reaisParaCentavos(l.valor) ?? 0,
    }))
    .filter((i) => i.descricao && i.quantidade > 0);
  const descontoC = reaisParaCentavos(desconto) ?? 0;
  const totalC = total(itens, descontoC);
  const cobrarC = cobranca ? entrada(totalC, cobranca) : 0;
  const chaveOk = normalizarChave(prof.chave);
  const nomeExibido = prof.nome.trim() || "Seu negócio";

  const pix = useMemo(() => {
    if (!chaveOk || totalC <= 0) return null;
    try {
      const codigo = gerarBrCode({
        chave: prof.chave,
        nome: prof.nome || "Recebedor",
        cidade: prof.cidade || "Brasil",
        valorCentavos: cobrarC || undefined,
        txid: numero.replace(/-/g, ""),
      });
      return { codigo, ...qrParaSvgPath(gerarQr(codigo)) };
    } catch {
      return null;
    }
  }, [chaveOk, prof.chave, prof.nome, prof.cidade, cobrarC, numero, totalC]);

  const mudaLinha = (i: number, k: keyof LinhaItem, v: string) =>
    setLinhas((ls) => ls.map((l, j) => (j === i ? { ...l, [k]: v } : l)));

  const textoWhats = () => {
    const linhasTxt = itens.map((i) => `• ${i.descricao} (${i.quantidade}x): ${formatarCentavos(subtotal(i))}`).join("\n");
    return [
      `*Orçamento ${numero}* de ${nomeExibido}${cliente ? ` para ${cliente}` : ""}`,
      linhasTxt,
      descontoC ? `Desconto: ${formatarCentavos(descontoC)}` : "",
      `*Total: ${formatarCentavos(totalC)}*`,
      hoje ? `Válido até ${validadeAte(hoje, Number(dias) || 7)}.` : "",
      condicoes.trim(),
      salvo
        ? `\nVeja os detalhes e aprove com um clique: ${salvo.link}`
        : pix
        ? `\nPara aprovar, pague ${cobrarC ? formatarCentavos(cobrarC) : "o valor combinado"} no Pix copia e cola:\n${pix.codigo}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");
  };

  const marcar = (acao: string) => trackEvento("orcamento_gerado", { acao, itens: itens.length, pix: !!pix });

  async function salvar() {
    if (!aoSalvar) return;
    setSalvando(true);
    setErroSalvar("");
    const r = await aoSalvar({
      cliente_nome: cliente,
      itens,
      desconto_centavos: descontoC,
      cobrar_percentual: cobranca,
      condicoes,
      validade_dias: Math.min(90, Math.max(1, Number(dias) || 7)),
    });
    setSalvando(false);
    if ("erro" in r) return setErroSalvar(r.erro);
    setSalvo(r);
    setNumero(r.numero);
    marcar("salvar_link");
  }

  function novo() {
    setSalvo(null);
    setCliente("");
    setLinhas([{ descricao: "", quantidade: "1", valor: "" }]);
    setDesconto("");
    setNumero(numeroOrcamento());
  }

  async function copiarPix() {
    if (!pix) return;
    await navigator.clipboard.writeText(pix.codigo);
    setCopiado(true);
    marcar("copiar_pix");
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <div className={s.montador}>
      <form className={s.formulario} onSubmit={(e) => e.preventDefault()} aria-label="Dados do orçamento">
        {!profissional && (
        <fieldset className={s.grupo}>
          <legend className="label">Seus dados</legend>
          <CampoLinha rotulo="Seu nome ou empresa" maxLength={60} value={prof.nome} onChange={(e) => setProf({ ...prof, nome: e.target.value })} />
          <CampoLinha rotulo="Cidade" maxLength={40} value={prof.cidade} onChange={(e) => setProf({ ...prof, cidade: e.target.value })} />
          <CampoLinha
            rotulo="Sua chave Pix (CPF, CNPJ, celular, e-mail ou aleatória)"
            maxLength={80}
            value={prof.chave}
            aria-invalid={!!prof.chave && !chaveOk}
            onChange={(e) => setProf({ ...prof, chave: e.target.value })}
          />
          {prof.chave && !chaveOk && <p className={s.alerta}>Essa chave não parece válida. Confira os números ou o e-mail.</p>}
          <p className={s.nota}>Seus dados ficam só neste aparelho. O ANDRADE não recebe nem guarda sua chave.</p>
        </fieldset>
        )}

        <fieldset className={s.grupo}>
          <legend className="label">Cliente e itens</legend>
          <CampoLinha rotulo="Nome do cliente" maxLength={60} value={cliente} onChange={(e) => setCliente(e.target.value)} />
          <ul className={s.itens}>
            {linhas.map((l, i) => (
              <li key={i} className={s.item}>
                <CampoLinha rotulo="Serviço ou produto" maxLength={80} value={l.descricao} onChange={(e) => mudaLinha(i, "descricao", e.target.value)} />
                <CampoLinha rotulo="Qtd." inputMode="decimal" maxLength={6} value={l.quantidade} onChange={(e) => mudaLinha(i, "quantidade", e.target.value)} />
                <CampoLinha rotulo="Valor (R$)" inputMode="decimal" maxLength={12} value={l.valor} onChange={(e) => mudaLinha(i, "valor", e.target.value)} />
                <button
                  type="button"
                  className={s.remover}
                  aria-label={`Remover item ${l.descricao || i + 1}`}
                  onClick={() => setLinhas((ls) => ls.filter((_, j) => j !== i))}
                >
                  Remover
                </button>
              </li>
            ))}
          </ul>
          {linhas.length < 20 && (
            <BotaoLinha compacto onClick={() => setLinhas((ls) => [...ls, { descricao: "", quantidade: "1", valor: "" }])}>
              Adicionar item
            </BotaoLinha>
          )}
          <div className={s.duas}>
            <CampoLinha rotulo="Desconto (R$)" inputMode="decimal" maxLength={12} value={desconto} onChange={(e) => setDesconto(e.target.value)} />
            <CampoLinha rotulo="Validade (dias)" inputMode="numeric" maxLength={3} value={dias} onChange={(e) => setDias(e.target.value.replace(/\D/g, ""))} />
          </div>
          <CampoArea rotulo="Condições e observações" maxLength={400} value={condicoes} onChange={(e) => setCondicoes(e.target.value)} />
        </fieldset>

        <fieldset className={s.grupo}>
          <legend className="label">Cobrar no Pix</legend>
          <div className={s.opcoes} role="radiogroup" aria-label="Quanto cobrar no Pix">
            {COBRANCAS.map((c) => (
              <button key={c.id} type="button" role="radio" aria-checked={cobranca === c.id} className={s.opcao} onClick={() => setCobranca(c.id)}>
                {c.rotulo}
              </button>
            ))}
          </div>
        </fieldset>
      </form>

      <div className={s.lado}>
        <article className={`${s.documento} doc-imprimir`} aria-label="Prévia do orçamento">
          <header className={s.docTopo}>
            <div>
              <strong className={s.docNome}>{nomeExibido}</strong>
              {prof.cidade && <span className={s.docSub}>{prof.cidade}</span>}
            </div>
            <div className={s.docNumero}>
              <span>Orçamento</span>
              <b>{numero}</b>
              {hoje && <span>{hoje.toLocaleDateString("pt-BR")}</span>}
            </div>
          </header>
          {cliente && <p className={s.docCliente}>Para: {cliente}</p>}
          <table className={s.tabela}>
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col">Qtd.</th>
                <th scope="col">Valor</th>
              </tr>
            </thead>
            <tbody>
              {itens.map((i, k) => (
                <tr key={k}>
                  <td>{i.descricao}</td>
                  <td>{i.quantidade.toLocaleString("pt-BR")}</td>
                  <td>{formatarCentavos(subtotal(i))}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              {descontoC > 0 && (
                <tr>
                  <td colSpan={2}>Desconto</td>
                  <td>− {formatarCentavos(descontoC)}</td>
                </tr>
              )}
              <tr className={s.total}>
                <td colSpan={2}>Total</td>
                <td>{formatarCentavos(totalC)}</td>
              </tr>
            </tfoot>
          </table>
          {hoje && <p className={s.docSub}>Válido até {validadeAte(hoje, Number(dias) || 7)}.</p>}
          {condicoes.trim() && <p className={s.docCondicoes}>{condicoes}</p>}

          <section className={s.pix} aria-label="Pagamento por Pix">
            {pix ? (
              <>
                <svg className={s.qr} viewBox={`0 0 ${pix.lado} ${pix.lado}`} role="img" aria-label="QR Code do Pix" shapeRendering="crispEdges">
                  <rect width={pix.lado} height={pix.lado} className={s.qrFundo} />
                  <path d={pix.caminho} className={s.qrModulo} />
                </svg>
                <div className={s.pixTexto}>
                  <b>{cobrarC ? `Pague ${formatarCentavos(cobrarC)} no Pix` : "Pague no Pix"}</b>
                  <span>
                    {cobranca === 100 ? "Valor total do orçamento." : cobranca ? `Entrada de ${cobranca}% para aprovar o serviço.` : "Digite o valor combinado no app do banco."}
                  </span>
                  <code className={s.copiaCola}>{pix.codigo}</code>
                </div>
              </>
            ) : (
              <p className={s.nota}>Coloque sua chave Pix ao lado para gerar o QR Code de pagamento.</p>
            )}
          </section>
        </article>

        {aoSalvar && (
          <div className={s.acoes}>
            {salvo ? (
              <>
                <p className={s.nota}>
                  Link do orçamento: <a href={salvo.link} target="_blank" rel="noopener noreferrer">{salvo.link}</a>
                </p>
                <BotaoLinha compacto onClick={novo}>Novo orçamento</BotaoLinha>
              </>
            ) : (
              <BotaoLinha primario onClick={salvar}>
                {salvando ? "Salvando…" : "Salvar e criar link de aceite"}
              </BotaoLinha>
            )}
            {erroSalvar && <p role="alert" className={s.alerta}>{erroSalvar}</p>}
          </div>
        )}
        <div className={s.acoes}>
          <BotaoLinha
            primario={!aoSalvar || !!salvo}
            externo
            href={`https://wa.me/?text=${encodeURIComponent(textoWhats())}`}
            onClick={() => marcar("whatsapp")}
          >
            Enviar pelo WhatsApp
          </BotaoLinha>
          {pix && <BotaoLinha onClick={copiarPix}>{copiado ? "Código copiado" : "Copiar Pix copia e cola"}</BotaoLinha>}
          <BotaoLinha
            onClick={() => {
              marcar("imprimir");
              document.body.dataset.imprimir = "orcamento";
              window.print();
              delete document.body.dataset.imprimir;
            }}
          >
            Salvar em PDF
          </BotaoLinha>
        </div>
      </div>
    </div>
  );
}
