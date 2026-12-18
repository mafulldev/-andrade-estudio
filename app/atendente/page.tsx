// Atendente com IA (produto 2 da Fase 2): página de venda com teste ao vivo.
// Nesta fase o visitante testa com negócios de demonstração ou com o perfil
// do próprio negócio; a assinatura abre quando o painel do dono estiver
// pronto. Até lá, o interesse vai para o diagnóstico com origem "atendente".

import type { Metadata } from "next";
import Link from "next/link";
import TesteAtendente from "@/components/atendente/TesteAtendente";
import RodapeLegal from "@/components/RodapeLegal";
import { BotaoLinha } from "@/components/Botoes";
import { formatarPreco, produtoPorSlug } from "@/lib/loja";
import g from "../conceitos/conceitos.module.css";
import l from "../loja/loja.module.css";
import VoltarInicio from "@/components/VoltarInicio";
import Header from "@/components/Header";

export const metadata: Metadata = {
  alternates: { canonical: "/atendente" },
  title: "Atendente com IA",
  description:
    "Atendente com IA no seu site: responde clientes a qualquer hora com os preços e horários do seu negócio e entrega o contato pronto. Teste grátis.",
};

export default function PaginaAtendente() {
  const produto = produtoPorSlug("atendente-ia");
  const preco = produto ? formatarPreco(produto) : "";
  return (
    <>
      <Header />
      <main id="conteudo" className={g.pagina}>
        <header className={g.cabeca}>
          <VoltarInicio />
          <span className="label">Atendente com IA · {preco}</span>
          <h1 className={g.titulo}>Seu site responde clientes, até de madrugada.</h1>
          <p className="mudo">
            O atendente conhece seus preços, horários e regras, responde na
            hora e, quando o cliente deixa telefone ou e-mail, entrega o
            contato pronto para você. Teste abaixo com um dos negócios de
            demonstração ou com o seu.
          </p>
        </header>

        <section className={g.secao} aria-labelledby="t-teste">
          <h2 id="t-teste" className={g.secaoTitulo}>
            Teste agora, grátis
          </h2>
          <p className={`mudo ${g.secaoDesc}`}>
            Escreva como se fosse um cliente. Os negócios são fictícios e nada
            do que você digita fica gravado.
          </p>
          <TesteAtendente />
        </section>

        <section className={g.secao} aria-labelledby="t-como">
          <h2 id="t-como" className={g.secaoTitulo}>
            Como funciona no seu site
          </h2>
          <ol className={l.passos}>
            <li>Você preenche o perfil do negócio: serviços, preços, horários e regras.</li>
            <li>O estúdio instala o atendente no seu site com uma linha de código.</li>
            <li>O atendente responde só com o que está no perfil, nunca inventa preço.</li>
            <li>Cada contato deixado na conversa chega no seu painel e no seu WhatsApp.</li>
          </ol>
        </section>

        <section className={g.secao} aria-labelledby="t-preco">
          <span className="label">Assinatura mensal</span>
          <h2 id="t-preco" className={g.secaoTitulo}>
            {preco}, sem fidelidade.
          </h2>
          <p className={`mudo ${g.secaoDesc}`}>
            O estúdio configura o atendente com os dados do seu negócio e
            entrega o código para colocar no site. Depois você acompanha os
            contatos e assina pelo seu painel. Deixe seu contato no
            diagnóstico para começar.
          </p>
          <BotaoLinha primario href="/diagnostico?origem=atendente" cursor="INICIAR">
            Quero o atendente no meu site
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
