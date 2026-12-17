// Página do negócio no Avalia Aqui: o QR da plaquinha abre aqui. Sem
// indexação. Negócio inexistente ou cancelado dá 404.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import FluxoAvaliacao from "@/components/avalia/FluxoAvaliacao";
import { buscarNegocioAvalia } from "@/lib/avalia/publico";
import s from "@/components/avalia/avalia.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Avalie o atendimento",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function PaginaAvaliarNegocio({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const n = await buscarNegocioAvalia(slug);
  if (!n) notFound();
  return (
    <main id="conteudo" className={s.paginaFluxo}>
      <FluxoAvaliacao slug={slug} nome={n.nome} linkGoogle={n.link_google} gravaRespostas={n.gravaRespostas} />
      <p className={s.creditos}>
        Feito com o <Link href="/avalia">Avalia Aqui</Link> do ANDRADE, Estúdio digital.
      </p>
    </main>
  );
}
