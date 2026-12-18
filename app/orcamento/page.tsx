// Orçamento e Cobrança com Pix (produto 3 da Fase 2). Nesta etapa a
// ferramenta é grátis e roda no navegador: monta o orçamento, gera o Pix
// da chave do profissional e envia pelo WhatsApp ou salva em PDF.
// O plano por assinatura (link online com aceite, histórico e lembretes)
// vem na próxima etapa; o interesse vai para o diagnóstico.

import type { Metadata } from "next";
import Link from "next/link";
import MontadorOrcamento from "@/components/orcamento/MontadorOrcamento";
import RodapeLegal from "@/components/RodapeLegal";
import { BotaoLinha } from "@/components/Botoes";
import { formatarPreco, produtoPorSlug } from "@/lib/loja";
import g from "../conceitos/conceitos.module.css";
import l from "../loja/loja.module.css";
import VoltarInicio from "@/components/VoltarInicio";
import Header from "@/components/Header";

export const metadata: Metadata = {
  alternates: { canonical: "/orcamento" },
  title: "Orçamento com Pix grátis",
  description:
    "Monte um orçamento profissional em minutos, com QR Code Pix da sua chave, e envie pelo WhatsApp ou salve em PDF. Grátis, sem cadastro e sem taxa por pagamento.",
};

export default function PaginaOrcamento() {
  const produto = produtoPorSlug("orcamento-pix");
  const preco = produto ? formatarPreco(produto) : "";
  return (
    <>
      <Header />
      <main id="conteudo" className={g.pagina}>
        <header className={g.cabeca}>
          <VoltarInicio />
          <span className="label">Orçamento e Cobrança com Pix · grátis</span>
          <h1 className={g.titulo}>Orçamento com Pix, pronto para mandar no WhatsApp.</h1>
          <p className="mudo">
            Para eletricistas, diaristas, técnicos, designers e todo prestador
            de serviço. Monte o orçamento, o QR Code Pix da sua chave sai junto,
            e o dinheiro cai direto na sua conta, sem taxa e sem intermediário.
          </p>
        </header>

        <section className={g.secao} aria-labelledby="t-montar">
          <h2 id="t-montar" className={g.secaoTitulo}>
            Monte o seu orçamento
          </h2>
          <p className={`mudo ${g.secaoDesc}`}>
            Os itens abaixo são um exemplo. Troque pelos seus, coloque sua
            chave Pix e envie. Sem cadastro.
          </p>
          <MontadorOrcamento />
        </section>

        <section className={g.secao} aria-labelledby="t-como">
          <h2 id="t-como" className={g.secaoTitulo}>
            Como o cliente paga
          </h2>
          <ol className={l.passos}>
            <li>Você envia o orçamento pelo WhatsApp, com o Pix copia e cola no fim da mensagem.</li>
            <li>O cliente abre o app do banco, cola o código ou lê o QR do PDF.</li>
            <li>O valor e o número do orçamento já vêm preenchidos.</li>
            <li>O dinheiro cai na hora na conta da sua chave Pix. Confira no seu banco.</li>
          </ol>
        </section>

        <section className={g.secao} aria-labelledby="t-plano">
          <span className="label">Plano completo · {preco}</span>
          <h2 id="t-plano" className={g.secaoTitulo}>
            Link do orçamento, aceite com um clique e lembrete de cobrança.
          </h2>
          <p className={`mudo ${g.secaoDesc}`}>
            No plano completo, cada orçamento ganha um link próprio que o
            cliente aprova com um clique, o Pix aparece logo depois do aceite,
            fica tudo guardado num painel e você recebe um aviso por e-mail
            quando o cliente responde ou quando um orçamento vence sem
            resposta. Os 5 primeiros orçamentos são grátis.
          </p>
          <BotaoLinha primario href="/orcamento/painel" cursor="INICIAR">
            Testar grátis o plano completo
          </BotaoLinha>
        </section>

        <footer className={g.rodape}>
          <Link href="/loja" className="label">
            Ver a loja
          </Link>
          <Link href="/" className="label">
            Voltar à página inicial
          </Link>
        </footer>
      </main>
      <RodapeLegal />
    </>
  );
}
