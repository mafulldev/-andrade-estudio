// Funil de eventos próprio: analytics que o dono possui, sem mensalidade.
// Helper de cliente; falha em silêncio para nunca afetar a navegação.

export const TIPOS_EVENTO = [
  "visita_home",
  "diagnostico_aberto",
  "diagnostico_iniciado",
  "etapa_concluida",
  "resultado_gerado",
  "whatsapp_click",
  "email_click",
  "pdf_click",
  "link_copiado",
  "demo_view",
  "demo_quero_click",
  "diagnostico_prefill",
  "pedido_enviado",
  "raiox_iniciado",
  "raiox_concluido",
  "raiox_cta_click",
  "loja_checkout",
  "loja_pago",
  "atendente_mensagem",
  "orcamento_gerado",
  "posts_gerados",
  "avalia_plaquinha",
  "assinatura_status",
  "visita_entrada",
  "chat_aberto",
  "chat_lead",
  "raiox_relatorio_email",
] as const;

export type TipoEvento = (typeof TIPOS_EVENTO)[number];

// Visitas do próprio estúdio ficam fora do funil: abra qualquer página com
// ?interno=1 uma vez neste navegador (?interno=0 desfaz). Navegadores
// automatizados (Playwright, Puppeteer, Selenium) também não contam.
const CHAVE_INTERNO = "andrade_interno";

function visitaIgnorada(): boolean {
  try {
    if (navigator.webdriver) return true;
    const q = new URLSearchParams(window.location.search).get("interno");
    if (q === "1") localStorage.setItem(CHAVE_INTERNO, "1");
    if (q === "0") localStorage.removeItem(CHAVE_INTERNO);
    return localStorage.getItem(CHAVE_INTERNO) === "1";
  } catch {
    return false;
  }
}

export function trackEvento(
  tipo: TipoEvento,
  meta: Record<string, unknown> = {},
  leadId?: string,
) {
  if (typeof window === "undefined") return;
  if (visitaIgnorada()) return;
  try {
    const corpo = JSON.stringify({
      tipo,
      pagina: window.location.pathname,
      meta,
      lead_id: leadId ?? null,
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon(
        "/api/evento",
        new Blob([corpo], { type: "application/json" }),
      );
    } else {
      fetch("/api/evento", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: corpo,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // silencioso de propósito
  }
}
