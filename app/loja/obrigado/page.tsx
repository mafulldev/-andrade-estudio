// Volta do Mercado Pago. A página só orienta: quem confirma o pagamento é o
// aviso do Mercado Pago lido no servidor (/api/loja/webhook).

import Link from "next/link";
import type { Metadata } from "next";
import g from "../../conceitos/conceitos.module.css";
import VoltarInicio from "@/components/VoltarInicio";
import Header from "@/components/Header";
import { produtoPorSlug } from "@/lib/loja";

export const metadata: Metadata = {
  title: "Pedido na loja",
  robots: { index: false },
};

const TEXTOS: Record<string, { titulo: string; texto: string }> = {
  approved: {
    titulo: "Pagamento recebido. Obrigado!",
    texto:
      "Em até 1 dia útil o estúdio pede a sua logo, as fotos e os textos pelo WhatsApp ou e-mail que você informou. A prévia chega no prazo do seu site.",
  },
  pending: {
    titulo: "Pagamento em análise.",
    texto:
      "Pix e boleto podem levar alguns minutos para compensar. Assim que o Mercado Pago confirmar, o estúdio entra em contato.",
  },
  failure: {
    titulo: "O pagamento não foi concluído.",
    texto:
      "Nada foi cobrado. Você pode tentar de novo pela página do site ou falar com o estúdio.",
  },
};

// Template: a entrega é automática, por e-mail, depois da aprovação.
const TEXTOS_TEMPLATE: Record<string, { titulo: string; texto: string }> = {
  approved: {
    titulo: "Pagamento recebido. Obrigado!",
    texto:
      "O link para baixar o template e o guia chega no e-mail que você informou em poucos minutos. Confira também a caixa de spam.",
  },
  pending: {
    titulo: "Pagamento em análise.",
    texto:
      "Pix e boleto podem levar alguns minutos para compensar. Assim que o Mercado Pago confirmar, o link de download chega no seu e-mail.",
  },
};

// Volta de um link de download que não pôde ser usado.
const TEXTOS_DOWNLOAD: Record<string, { titulo: string; texto: string }> = {
  expirado: {
    titulo: "Este link de download venceu.",
    texto:
      "Por segurança, o link vale por 7 dias. Responda o e-mail da compra que o estúdio envia um link novo.",
  },
  invalido: {
    titulo: "Este link de download não é válido.",
    texto:
      "Confira se o endereço foi copiado inteiro do e-mail. Se continuar, responda o e-mail da compra.",
  },
  indisponivel: {
    titulo: "O arquivo está indisponível agora.",
    texto:
      "Tente de novo em alguns minutos. Se continuar, responda o e-mail da compra que o estúdio resolve.",
  },
};

export default async function PaginaObrigado({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const q = await searchParams;
  const status = q.collection_status ?? q.status ?? "pending";
  const produto = q.produto ? produtoPorSlug(q.produto) : undefined;
  const t =
    (q.download ? (TEXTOS_DOWNLOAD[q.download] ?? TEXTOS_DOWNLOAD.invalido) : undefined) ??
    (produto?.categoria === "template" ? TEXTOS_TEMPLATE[status] : undefined) ??
    TEXTOS[status] ??
    TEXTOS.pending;

  return (
    <>
      <Header />
      <main id="conteudo" className={g.pagina}>
        <header className={g.cabeca}>
          <VoltarInicio />
          <span className="label">Loja</span>
          <h1 className={g.titulo}>{t.titulo}</h1>
          <p className="mudo">{t.texto}</p>
        </header>
        <footer className={g.rodape}>
          {produto && status === "failure" ? (
            <Link href={`/loja/${produto.slug}`} className="label">
              Tentar de novo
            </Link>
          ) : null}
          <Link href="/loja" className="label">
            Voltar à loja
          </Link>
        </footer>
      </main>
    </>
  );
}
