// Link visível de volta à página inicial, no topo de toda página interna.

import Link from "next/link";

export default function VoltarInicio() {
  return (
    <Link href="/" className="label voltar-inicio">
      <span aria-hidden="true">{"←"}</span> Página inicial
    </Link>
  );
}
