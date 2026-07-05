// Rodapé legal compacto para as páginas que não herdam o rodapé completo da
// home (pedido, diagnóstico). Identificação do responsável exigida pelo
// Decreto 7.962/2013, art. 2º, em site que vende serviço.

import Link from "next/link";

const EMAIL = "ma.fulldev@gmail.com";

export default function RodapeLegal() {
  return (
    <footer
      aria-label="Identificação legal"
      style={{
        borderTop: "1px solid var(--hairline)",
        margin: "clamp(48px, 8vh, 96px) auto 0",
        padding: "22px var(--margem)",
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "center",
        gap: "6px 16px",
        textAlign: "center",
      }}
    >
      <span className="label mudo">
        ANDRADE, Estúdio digital · Matheus de Andrade · Sumaré, SP
      </span>
      <a
        href={`mailto:${EMAIL}`}
        className="mudo"
        style={{ fontSize: 13, textTransform: "none", letterSpacing: 0 }}
      >
        {EMAIL}
      </a>
      <Link href="/privacidade" className="mudo" style={{ fontSize: 13 }}>
        Privacidade
      </Link>
    </footer>
  );
}
