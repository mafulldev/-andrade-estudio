// Regra única: status da assinatura no Mercado Pago -> status do negócio.
// Sem imports de alias (roda no autoteste).

export type StatusNegocioAssinatura = "teste" | "ativo" | "pausado" | "cancelado";

/** null = não mexe no negócio (ex.: assinatura ainda pendente). */
export function statusPorAssinatura(mp: string): StatusNegocioAssinatura | null {
  switch (mp) {
    case "authorized":
      return "ativo";
    case "paused":
      return "pausado";
    case "cancelled":
      return "cancelado";
    default:
      return null;
  }
}
