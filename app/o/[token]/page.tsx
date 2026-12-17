// Link público do orçamento: o cliente do profissional vê o orçamento,
// aprova ou recusa e, depois de aprovar, paga pelo Pix da chave do
// profissional. Sem indexação; o token é o segredo do link.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import AceiteOrcamento from "@/components/orcamento/AceiteOrcamento";
import { buscarOrcamentoPublico } from "@/lib/orcamento/publico";
import { entrada, formatarCentavos, subtotal } from "@/lib/orcamento/calculo";
import { gerarBrCode } from "@/lib/pix/brcode";
import { gerarQr, qrParaSvgPath } from "@/lib/pix/qr";
import g from "../../conceitos/conceitos.module.css";
import s from "@/components/orcamento/orcamento.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Orçamento",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const dataBr = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR");

export default async function PaginaOrcamentoPublico({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const o = await buscarOrcamentoPublico(token);
  if (!o || !o.profissional.ativo) notFound();

  const p = o.profissional;
  const cobrarC = o.cobrar_percentual ? entrada(o.total_centavos, o.cobrar_percentual) : 0;
  let pix: { codigo: string; caminho: string; lado: number } | null = null;
  if (o.status === "aceito" && p.chave_pix) {
    try {
      const codigo = gerarBrCode({
        chave: p.chave_pix,
        nome: p.nome,
        cidade: p.cidade || "Brasil",
        valorCentavos: cobrarC || undefined,
        txid: o.numero.replace(/-/g, ""),
      });
      pix = { codigo, ...qrParaSvgPath(gerarQr(codigo)) };
    } catch {
      pix = null;
    }
  }
  const digitos = (p.whatsapp ?? "").replace(/\D/g, "");
  const whats = digitos ? `https://wa.me/${digitos.length <= 11 ? `55${digitos}` : digitos}?text=${encodeURIComponent(`Olá! Sobre o orçamento ${o.numero}.`)}` : null;

  return (
    <main id="conteudo" className={g.pagina}>
      <div className={s.publico}>
        <span className="label">Orçamento de {p.nome}</span>

        <article className={`${s.documento} doc-imprimir`} aria-label={`Orçamento ${o.numero}`}>
          <header className={s.docTopo}>
            <div>
              <strong className={s.docNome}>{p.nome}</strong>
              {p.cidade && <span className={s.docSub}>{p.cidade}</span>}
            </div>
            <div className={s.docNumero}>
              <span>Orçamento</span>
              <b>{o.numero}</b>
              <span>{dataBr(o.criado_em)}</span>
            </div>
          </header>
          {o.cliente_nome && <p className={s.docCliente}>Para: {o.cliente_nome}</p>}
          <table className={s.tabela}>
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col">Qtd.</th>
                <th scope="col">Valor</th>
              </tr>
            </thead>
            <tbody>
              {o.itens.map((i, k) => (
                <tr key={k}>
                  <td>{i.descricao}</td>
                  <td>{i.quantidade.toLocaleString("pt-BR")}</td>
                  <td>{formatarCentavos(subtotal(i))}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              {o.desconto_centavos > 0 && (
                <tr>
                  <td colSpan={2}>Desconto</td>
                  <td>− {formatarCentavos(o.desconto_centavos)}</td>
                </tr>
              )}
              <tr className={s.total}>
                <td colSpan={2}>Total</td>
                <td>{formatarCentavos(o.total_centavos)}</td>
              </tr>
            </tfoot>
          </table>
          <p className={s.docSub}>Válido até {dataBr(o.validade)}.</p>
          {o.condicoes && <p className={s.docCondicoes}>{o.condicoes}</p>}

          {pix && (
            <section className={s.pix} aria-label="Pagamento por Pix">
              <svg className={s.qr} viewBox={`0 0 ${pix.lado} ${pix.lado}`} role="img" aria-label="QR Code do Pix" shapeRendering="crispEdges">
                <rect width={pix.lado} height={pix.lado} className={s.qrFundo} />
                <path d={pix.caminho} className={s.qrModulo} />
              </svg>
              <div className={s.pixTexto}>
                <b>{cobrarC ? `Pague ${formatarCentavos(cobrarC)} no Pix` : "Pague no Pix"}</b>
                <span>
                  {o.cobrar_percentual === 100
                    ? "Valor total do orçamento."
                    : o.cobrar_percentual
                      ? `Entrada de ${o.cobrar_percentual}% para começar o serviço.`
                      : "Digite o valor combinado no app do banco."}{" "}
                  O dinheiro vai direto para {p.nome}.
                </span>
                <code className={s.copiaCola}>{pix.codigo}</code>
              </div>
            </section>
          )}
        </article>

        {o.status === "enviado" && !o.vencido && <AceiteOrcamento token={token} nomeSugerido={o.cliente_nome ?? ""} />}
        {o.status === "enviado" && o.vencido && <p className={s.situacao}>Este orçamento passou da validade. Fale com {p.nome} para atualizar.</p>}
        {o.status === "aceito" && (
          <p className={s.situacao} role="status">
            Orçamento aprovado{o.aceito_em ? ` em ${dataBr(o.aceito_em)}` : ""}.{" "}
            {pix ? "Use o QR Code ou o código acima no app do seu banco." : `${p.nome} vai combinar o pagamento com você.`}
          </p>
        )}
        {o.status === "pago" && <p className={s.situacao}>Pagamento confirmado por {p.nome}. Obrigado!</p>}
        {o.status === "recusado" && <p className={s.situacao}>Este orçamento foi recusado.</p>}
        {o.status === "cancelado" && <p className={s.situacao}>Este orçamento foi cancelado por {p.nome}.</p>}

        <div className={s.acoes}>
          {whats && (
            <a className="label" href={whats} target="_blank" rel="noopener noreferrer">
              Falar com {p.nome} no WhatsApp
            </a>
          )}
        </div>

        <p className={s.nota}>
          Orçamento feito com o <Link href="/orcamento">Orçamento com Pix</Link> do ANDRADE, Estúdio digital.
        </p>
      </div>
    </main>
  );
}
