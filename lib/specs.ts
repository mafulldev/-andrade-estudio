// FICHA TÉCNICA do próprio site: "medido, não prometido".
// Honestidade por construção: linha SEM `medidoEm` NÃO é renderizada.
// As medições são refeitas no aceite de cada etapa de publicação.

export type Spec = {
  rotulo: string;
  valor: string;
  detalhe?: string;
  /** data ISO da medição; ausente = a linha não publica */
  medidoEm?: string;
};

export const SPECS: Spec[] = [
  {
    rotulo: "Self-test do motor de orçamento",
    valor: "4 de 4",
    detalhe: "cenários A a D em PASS, mais 11 verificações estáticas da casa",
    medidoEm: "2026-07-03",
  },
  {
    rotulo: "Contraste dos dois temas",
    valor: "AA",
    detalhe: "texto 15.3:1, secundário no mínimo 6.5:1 nos dois temas",
    medidoEm: "2026-07-03",
  },
  {
    rotulo: "Fotografia da página inicial",
    valor: "99 KB",
    detalhe:
      "7 fotografias em AVIF e um terminal SVG autoral; o hero é tipográfico, sem foto",
    medidoEm: "2026-07-03",
  },
  {
    rotulo: "JavaScript inicial da home",
    valor: "255 KB",
    detalhe: "first load, medido no build de produção",
    medidoEm: "2026-07-03",
  },
  {
    rotulo: "Erros de console no aceite",
    valor: "0",
    detalhe: "varrido nas 13 rotas do estúdio",
    medidoEm: "2026-07-03",
  },
  {
    rotulo: "Rastreadores de terceiros",
    valor: "0",
    detalhe:
      "481 requisições no aceite, todas ao próprio domínio; analytics em banco próprio",
    medidoEm: "2026-07-03",
  },
];
