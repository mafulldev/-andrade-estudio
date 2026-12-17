// Validações do cadastro de negócios do atendente (admin e painel do dono).
// Sem imports de alias: roda também no autoteste (tsx).

export const STATUS_NEGOCIO = ["teste", "ativo", "pausado", "cancelado"] as const;
export type StatusNegocio = (typeof STATUS_NEGOCIO)[number];

export const STATUS_CONTATO = ["novo", "respondido", "arquivado"] as const;
export type StatusContato = (typeof STATUS_CONTATO)[number];

export function slugValido(s: unknown): s is string {
  return typeof s === "string" && /^[a-z0-9-]{3,40}$/.test(s);
}

export function emailValido(s: unknown): s is string {
  return typeof s === "string" && s.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

/** "meusite.com.br, www.outro.com" -> ["meusite.com.br", "outro.com"] */
export function normalizarDominios(bruto: unknown): string[] | null {
  const lista = Array.isArray(bruto) ? bruto : typeof bruto === "string" ? bruto.split(/[\s,;]+/) : [];
  const saida = new Set<string>();
  for (const item of lista) {
    if (typeof item !== "string") continue;
    const d = item.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
    if (!d) continue;
    if (!/^(?=.{3,100}$)[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)) return null;
    saida.add(d);
  }
  if (saida.size > 5) return null;
  return [...saida];
}

/** A linha que vai no site do cliente, antes de </body>. */
export function codigoInstalacao(slug: string, base?: string): string {
  const origem =
    base ?? (typeof window !== "undefined" ? window.location.origin : "https://andradestudio.dev.br");
  return `<script src="${origem}/atendente.js" data-negocio="${slug}" async></script>`;
}
