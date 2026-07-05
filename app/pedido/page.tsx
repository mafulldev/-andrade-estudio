// Pedido self-service de um modelo pronto: o cliente escolhe o modelo,
// preenche o briefing expresso e o pedido cai no estúdio (mini-CRM,
// Telegram e e-mail de confirmação). Sem pagamento online: o sinal via
// PIX é combinado na confirmação por WhatsApp, e a prévia navegável sai
// em até 1 dia útil depois disso, como o plano Pronto já promete.

import { Suspense } from "react";
import type { Metadata } from "next";
import FormPedido from "@/components/pedido/FormPedido";
import RodapeLegal from "@/components/RodapeLegal";

export const metadata: Metadata = {
  title: "Pedir um modelo",
  description:
    "Escolha um dos cinco modelos do estúdio, preencha o briefing expresso e receba a prévia navegável em até 1 dia útil após a confirmação. A partir de R$ 1.200.",
};

export default function PaginaPedido() {
  return (
    /* Suspense obrigatório: o form lê useSearchParams (?modelo=<slug>) */
    <>
      <Suspense fallback={null}>
        <FormPedido />
      </Suspense>
      <RodapeLegal />
    </>
  );
}
