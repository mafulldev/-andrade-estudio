// Avalia Aqui: valida o link de avaliação do Google que o dono cola.
// Aceita o link curto do perfil, o link "escrever avaliação" ou só o
// Place ID. Sem imports de alias: roda também no autoteste.
//
// Regra do Google (conteúdo proibido): não desencorajar avaliações
// negativas nem pedir avaliação só para quem gostou. Por isso o produto
// mostra o mesmo botão do Google para TODO cliente, qualquer que seja a nota.

const HOSTS = new Set([
  "g.page",
  "maps.app.goo.gl",
  "goo.gl",
  "search.google.com",
  "www.google.com",
  "google.com",
  "www.google.com.br",
  "google.com.br",
  "maps.google.com",
  "www.maps.google.com",
]);

const PLACE_ID = /^[A-Za-z0-9_-]{20,120}$/;

export function linkAvaliacao(entrada: string): string | null {
  const t = entrada.trim();
  if (!t) return null;
  if (PLACE_ID.test(t) && /^(ChI|Ei|GhI)/.test(t)) {
    return `https://search.google.com/local/writereview?placeid=${t}`;
  }
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.toLowerCase();
  if (!HOSTS.has(host)) return null;
  if (host === "goo.gl" && !u.pathname.startsWith("/maps")) return null;
  if ((host.endsWith("google.com") || host.endsWith("google.com.br")) && host !== "search.google.com") {
    if (!/^\/(maps|search|local)/.test(u.pathname) && !u.searchParams.has("cid")) return null;
  }
  if (host === "search.google.com" && !u.pathname.startsWith("/local")) return null;
  u.protocol = "https:";
  u.hash = "";
  const final = u.toString();
  return final.length <= 500 ? final : null;
}
