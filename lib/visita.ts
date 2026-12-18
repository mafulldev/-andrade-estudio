// Origem da visita: de onde a pessoa veio (Google, Instagram, campanha com
// UTM). Gravada uma vez por sessão, no navegador (sessionStorage, sem cookie),
// e anexada aos leads e ao evento "visita_entrada". Sem dado pessoal.

export type OrigemVisita = {
  fonte?: string;
  midia?: string;
  campanha?: string;
  referencia?: string;
  entrada?: string;
};

const CHAVE = "andrade_visita";

function limpo(v: string | null, max = 80): string | undefined {
  const t = (v ?? "").trim().slice(0, max);
  return t ? t.replace(/[^\w.\-:/ áéíóúãõâêôçÁÉÍÓÚÃÕÂÊÔÇ]/g, "") : undefined;
}

/** Grava a origem na primeira página da sessão; devolve null se já havia. */
export function registrarOrigemVisita(): OrigemVisita | null {
  if (typeof window === "undefined") return null;
  try {
    if (sessionStorage.getItem(CHAVE)) return null;
    const url = new URL(window.location.href);
    const q = url.searchParams;
    let referencia: string | undefined;
    if (document.referrer) {
      const host = new URL(document.referrer).host;
      if (host && host !== window.location.host) referencia = limpo(host);
    }
    const o: OrigemVisita = {
      fonte: limpo(q.get("utm_source")) ?? (q.get("gclid") ? "google-ads" : q.get("fbclid") ? "facebook" : undefined),
      midia: limpo(q.get("utm_medium")),
      campanha: limpo(q.get("utm_campaign")),
      referencia,
      entrada: limpo(url.pathname, 120),
    };
    sessionStorage.setItem(CHAVE, JSON.stringify(o));
    return o;
  } catch {
    return null;
  }
}

export function lerOrigemVisita(): OrigemVisita | null {
  if (typeof window === "undefined") return null;
  try {
    const v = sessionStorage.getItem(CHAVE);
    return v ? (JSON.parse(v) as OrigemVisita) : null;
  } catch {
    return null;
  }
}
