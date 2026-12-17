// Perfil do negócio para o Estúdio de Posts. Sem imports de alias.

export const TONS = ["descontraido", "profissional", "acolhedor"] as const;
export const OBJETIVOS = ["vender", "agendar", "engajar", "autoridade"] as const;
export type Tom = (typeof TONS)[number];
export type Objetivo = (typeof OBJETIVOS)[number];

export type PerfilPosts = {
  nome: string;
  segmento: string;
  cidade: string;
  publico: string;
  produtos: string; // um por linha, pode ter preço
  diferenciais: string;
  tom: Tom;
  objetivo: Objetivo;
};

export const ROTULO_TOM: Record<Tom, string> = {
  descontraido: "Descontraído",
  profissional: "Profissional",
  acolhedor: "Acolhedor",
};

export const ROTULO_OBJETIVO: Record<Objetivo, string> = {
  vender: "Vender mais",
  agendar: "Lotar a agenda",
  engajar: "Mais curtidas e comentários",
  autoridade: "Ser referência no assunto",
};

export function validarPerfilPosts(b: unknown): PerfilPosts | null {
  const c = (b ?? {}) as Record<string, unknown>;
  const t = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+\n/g, "\n").trim().slice(0, max) : "");
  const p: PerfilPosts = {
    nome: t(c.nome, 60),
    segmento: t(c.segmento, 60),
    cidade: t(c.cidade, 60),
    publico: t(c.publico, 200),
    produtos: t(c.produtos, 800),
    diferenciais: t(c.diferenciais, 400),
    tom: (TONS as readonly unknown[]).includes(c.tom) ? (c.tom as Tom) : "descontraido",
    objetivo: (OBJETIVOS as readonly unknown[]).includes(c.objetivo) ? (c.objetivo as Objetivo) : "vender",
  };
  if (p.nome.length < 2 || p.segmento.length < 3) return null;
  return p;
}

/** Hashtags simples e reais a partir do segmento e da cidade. */
export function hashtagsBase(p: PerfilPosts): string[] {
  const limpa = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ")
      .trim();
  const seg = limpa(p.segmento).split(/\s+/).filter((w) => w.length > 2);
  const cid = limpa(p.cidade.split(/[,/-]/)[0] ?? "").replace(/\s+/g, "");
  const tags = new Set<string>();
  if (seg.length) tags.add(seg.join(""));
  seg.slice(0, 2).forEach((w) => tags.add(w));
  if (cid) {
    tags.add(cid);
    if (seg[0]) tags.add(`${seg[0]}${cid}`);
  }
  tags.add(limpa(p.nome).replace(/\s+/g, ""));
  return [...tags].filter((t) => t.length >= 3 && t.length <= 30).slice(0, 6).map((t) => `#${t}`);
}
