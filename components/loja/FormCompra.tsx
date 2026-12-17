"use client";

// Formulário de compra da Loja. Envia só o slug e os dados de contato: o
// preço é decidido no servidor. Com o Mercado Pago configurado, segue para
// o pagamento; sem ele, o pedido fica registrado e o estúdio envia o link.

import { useRef, useState, type FormEvent } from "react";
import { CampoCheck, CampoLinha } from "@/components/Campos";
import { BotaoLinha } from "@/components/Botoes";
import { trackEvento } from "@/lib/eventos";
import s from "@/app/loja/loja.module.css";

type Estado =
  | { fase: "editando" }
  | { fase: "enviando" }
  | { fase: "registrado"; numero: number | null }
  | { fase: "erro"; mensagem: string };

export default function FormCompra({
  slug,
  nome,
  preco,
}: {
  slug: string;
  nome: string;
  preco: string;
}) {
  const inicio = useRef(Date.now());
  const [estado, setEstado] = useState<Estado>({ fase: "editando" });

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    setEstado({ fase: "enviando" });
    trackEvento("loja_checkout", { slug });
    try {
      const r = await fetch("/api/loja/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          nome: dados.get("nome"),
          email: dados.get("email"),
          whatsapp: dados.get("whatsapp"),
          negocio: dados.get("negocio"),
          consentimento: dados.get("consentimento") === "on",
          website: dados.get("website"),
          duracaoMs: Date.now() - inicio.current,
        }),
      });
      const j = (await r.json()) as {
        ok?: boolean;
        erro?: string;
        url?: string;
        numero?: number | null;
      };
      if (!r.ok || !j.ok) {
        setEstado({
          fase: "erro",
          mensagem: j.erro ?? "Não foi possível registrar o pedido.",
        });
        return;
      }
      if (j.url) {
        window.location.href = j.url;
        return;
      }
      setEstado({ fase: "registrado", numero: j.numero ?? null });
    } catch {
      setEstado({
        fase: "erro",
        mensagem: "Sem conexão. Confira a internet e tente de novo.",
      });
    }
  }

  if (estado.fase === "registrado") {
    return (
      <div className={s.lado} role="status">
        <span className="label">Pedido registrado</span>
        <h3>
          {estado.numero ? `Pedido nº ${estado.numero}` : "Pedido recebido"}
        </h3>
        <p className="mudo">
          O pagamento online ainda está sendo ativado. Em até 1 dia útil o
          estúdio envia o link de pagamento de {preco} pelo WhatsApp ou e-mail
          que você informou.
        </p>
        <BotaoLinha href="/loja">Voltar à loja</BotaoLinha>
      </div>
    );
  }

  const enviando = estado.fase === "enviando";

  return (
    <form className={s.form} onSubmit={enviar} noValidate={false}>
      <span className="label">Seus dados</span>
      <CampoLinha rotulo="Seu nome" name="nome" required maxLength={120} autoComplete="name" />
      <div className={s.formLinha}>
        <CampoLinha
          rotulo="E-mail"
          name="email"
          type="email"
          required
          maxLength={200}
          autoComplete="email"
        />
        <CampoLinha
          rotulo="WhatsApp com DDD"
          name="whatsapp"
          type="tel"
          required
          maxLength={20}
          autoComplete="tel"
        />
      </div>
      <CampoLinha rotulo="Nome do seu negócio" name="negocio" required maxLength={120} />
      {/* honeypot: invisível para pessoas */}
      <div className={s.oculto} aria-hidden="true">
        <label>
          Site
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <CampoCheck
        rotulo="Aceito ser contatado sobre este pedido, conforme a política de privacidade."
        name="consentimento"
        required
      />
      {estado.fase === "erro" ? (
        <p className={s.erro} role="alert">
          {estado.mensagem}
        </p>
      ) : null}
      <BotaoLinha primario tipo="submit" cursor="COMPRAR">
        {enviando ? "Enviando..." : `Comprar ${nome} por ${preco}`}
      </BotaoLinha>
      <p className={s.aviso}>
        O pagamento é feito no ambiente seguro do Mercado Pago. Este site não
        vê nem guarda os dados do seu cartão.
      </p>
    </form>
  );
}
