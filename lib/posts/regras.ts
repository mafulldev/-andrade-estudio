// Estúdio de Posts sem IA: modelos prontos que se preenchem com os dados do
// negócio. Nunca inventa depoimento, preço ou promoção: o que não está no
// perfil vira um trecho [entre colchetes] para o dono completar.
// Sem imports de alias: roda também no autoteste.

import type { Vaga } from "./datas";
import { hashtagsBase, type PerfilPosts } from "./perfil";

export type Formato = "Feed" | "Carrossel" | "Reels" | "Stories";

export type Post = {
  data: string;
  diaSemana: string;
  comemoracao: string | null;
  formato: Formato;
  tema: string;
  legenda: string;
  hashtags: string[];
  chamada: string;
  ideiaImagem: string;
};

const CHAMADA: Record<PerfilPosts["objetivo"], string> = {
  vender: "Peça pelo WhatsApp (link na bio).",
  agendar: "Agende seu horário pelo link na bio.",
  engajar: "Conta pra gente nos comentários!",
  autoridade: "Salve este post para consultar depois.",
};

type Modelo = (p: PerfilPosts, produto: string, v: Vaga) => Omit<Post, "data" | "diaSemana" | "comemoracao" | "hashtags">;

function abre(p: PerfilPosts, texto: string): string {
  return p.tom === "descontraido" ? texto : texto.replace(/!+/g, ".").replace(/\s*\.\s*\./g, ".");
}

const MODELOS: Modelo[] = [
  (p, prod) => ({
    formato: "Feed",
    tema: `Destaque: ${prod}`,
    legenda: abre(p, `${prod} é um dos nossos favoritos aqui na ${p.nome}!${p.diferenciais ? ` ${p.diferenciais.split("\n")[0]}.` : ""}\n\n[Conte em uma frase por que o cliente vai gostar.]`),
    chamada: CHAMADA[p.objetivo],
    ideiaImagem: `Foto de perto de ${prod.toLowerCase()}, com luz natural e fundo limpo.`,
  }),
  (p) => ({
    formato: "Reels",
    tema: "Bastidores",
    legenda: abre(p, `Um pouco do dia a dia da ${p.nome}${p.cidade ? ` em ${p.cidade}` : ""}. É assim que cuidamos de cada detalhe!\n\n[Mostre uma etapa do trabalho que o cliente nunca vê.]`),
    chamada: "Segue a gente para ver mais.",
    ideiaImagem: "Vídeo curto (15 a 30 s) do trabalho sendo feito, sem precisar falar.",
  }),
  (p) => ({
    formato: "Carrossel",
    tema: `Dicas de ${p.segmento.toLowerCase()}`,
    legenda: abre(p, `3 dicas rápidas de quem entende de ${p.segmento.toLowerCase()}:\n\n1. [dica]\n2. [dica]\n3. [dica]\n\nQual delas você já conhecia?`),
    chamada: "Salve para não esquecer.",
    ideiaImagem: "Carrossel de 4 telas: capa com o título e uma dica por tela, letras grandes.",
  }),
  (p) => ({
    formato: "Stories",
    tema: "Pergunta para o público",
    legenda: abre(p, `${p.publico ? `Pergunta para você, ${p.publico.split(/[,.]/)[0].toLowerCase()}: ` : "Pergunta rápida: "}o que você mais quer ver por aqui?\n\n[Use a figurinha de enquete com 2 opções.]`),
    chamada: "Responda na enquete!",
    ideiaImagem: "Story com fundo da cor da marca e a figurinha de enquete.",
  }),
  (p) => ({
    formato: "Feed",
    tema: "Quem somos",
    legenda: abre(p, `Prazer, somos a ${p.nome}!${p.cidade ? ` Atendemos em ${p.cidade}.` : ""} ${p.diferenciais ? p.diferenciais.replace(/\n+/g, ". ") + "." : "[Conte em duas frases como o negócio começou.]"}`),
    chamada: CHAMADA[p.objetivo],
    ideiaImagem: "Foto da equipe ou do dono no local de trabalho, sorrindo.",
  }),
  (p, prod) => ({
    formato: "Feed",
    tema: "Chamada para ação",
    legenda: abre(p, `${p.objetivo === "agendar" ? "A agenda da semana está aberta!" : `Que tal ${prod.toLowerCase()} esta semana?`}\n\n[Diga em uma frase o que torna esta semana especial.]`),
    chamada: CHAMADA[p.objetivo],
    ideiaImagem: `Foto de ${prod.toLowerCase()} com um texto curto por cima: o próximo passo.`,
  }),
  (p) => ({
    formato: "Stories",
    tema: "Opinião de quem já veio",
    legenda: abre(p, `Já foi atendido pela ${p.nome}? Conta pra gente como foi!\n\n[Reposte nos stories as respostas e avaliações reais que você receber.]`),
    chamada: "Deixe sua avaliação no Google.",
    ideiaImagem: "Story com a caixinha de perguntas: \"Como foi sua experiência?\"",
  }),
];

const COMEMORACAO: Modelo = (p, prod, v) => ({
  formato: "Feed",
  tema: v.comemoracao ?? "Data especial",
  legenda: abre(p, `${v.comemoracao} chegando! A ${p.nome} deseja um ótimo dia para você e quem você ama.${p.objetivo === "vender" ? `\n\n[Se tiver uma condição especial para a data, escreva aqui.]` : ""}`),
  chamada: CHAMADA[p.objetivo],
  ideiaImagem: `Arte com as cores da marca e o tema de ${v.comemoracao}, com ${prod.toLowerCase()} em destaque.`,
});

export function gerarPorRegras(p: PerfilPosts, vagas: Vaga[]): Post[] {
  const produtos = p.produtos
    .split(/\n|;/)
    .map((x) => x.replace(/[-•*]\s*/, "").trim())
    .filter(Boolean);
  if (!produtos.length) produtos.push(p.segmento);
  const tags = hashtagsBase(p);
  let m = 0;
  return vagas.map((v, i) => {
    const prod = produtos[i % produtos.length];
    const modelo = v.comemoracao ? COMEMORACAO : MODELOS[m++ % MODELOS.length];
    return { data: v.data, diaSemana: v.diaSemana, comemoracao: v.comemoracao, hashtags: tags, ...modelo(p, prod, v) };
  });
}
