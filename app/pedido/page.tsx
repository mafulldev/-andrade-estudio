// /pedido foi substituído pela Loja: o pedido de um modelo agora é a
// compra direta. Links antigos (/pedido?modelo=<slug>) levam ao produto.

import { permanentRedirect } from "next/navigation";
import { produtoPorSlug } from "@/lib/loja";

export default async function PaginaPedido({
  searchParams,
}: {
  searchParams: Promise<{ modelo?: string }>;
}) {
  const { modelo } = await searchParams;
  const p = modelo ? produtoPorSlug(modelo) : undefined;
  permanentRedirect(p && p.acao === "comprar" ? `/loja/${p.slug}` : "/loja");
}
