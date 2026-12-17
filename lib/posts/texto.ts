// Formatação dos posts para copiar e mostrar (grátis e plano mensal).

import type { Post } from "./regras";

export const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export function textoDoPost(p: Post): string {
  return [p.legenda, "", p.chamada, "", p.hashtags.join(" ")].join("\n").trim();
}

export const dataBr = (iso: string) => {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} de ${MESES[m - 1]}`;
};

export const mesBr = (mes: string) => {
  const [a, m] = mes.split("-").map(Number);
  return `${MESES[m - 1]} ${a}`;
};

export function textoDoCalendario(posts: Post[]): string {
  return posts
    .map((p) => `${dataBr(p.data)} (${p.diaSemana}) · ${p.formato} · ${p.tema}\n\n${textoDoPost(p)}\n\nFoto ou vídeo: ${p.ideiaImagem}`)
    .join("\n\n---\n\n");
}

/** Os três meses que dá para planejar: o atual e os próximos dois. */
export function mesesPlanejaveis(agora = new Date()): { valor: string; rotulo: string }[] {
  return [0, 1, 2].map((k) => {
    const d = new Date(agora.getFullYear(), agora.getMonth() + k, 1);
    return { valor: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, rotulo: `${MESES[d.getMonth()]} ${d.getFullYear()}` };
  });
}
