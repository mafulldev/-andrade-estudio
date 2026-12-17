// Datas comemorativas do varejo e serviços no Brasil, e a distribuição dos
// posts no mês. Calculado no servidor: a IA nunca escolhe datas.
// Sem imports de alias: roda também no autoteste.

export type Comemoracao = { dia: number; nome: string };

/** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher). */
export function pascoa(ano: number): Date {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, dia);
}

/** n-ésimo dia da semana (0 = domingo) do mês (1 a 12). */
function enesimo(ano: number, mes: number, semana: number, n: number): number {
  const primeiro = new Date(ano, mes - 1, 1).getDay();
  return 1 + ((semana - primeiro + 7) % 7) + (n - 1) * 7;
}

const FIXAS: [number, number, string][] = [
  [1, 1, "Ano Novo"],
  [3, 8, "Dia Internacional da Mulher"],
  [3, 15, "Dia do Consumidor"],
  [4, 21, "Tiradentes"],
  [5, 1, "Dia do Trabalho"],
  [6, 12, "Dia dos Namorados"],
  [6, 24, "São João"],
  [7, 20, "Dia do Amigo"],
  [7, 26, "Dia dos Avós"],
  [9, 7, "Independência do Brasil"],
  [9, 15, "Dia do Cliente"],
  [10, 12, "Dia das Crianças"],
  [10, 15, "Dia do Professor"],
  [11, 20, "Dia da Consciência Negra"],
  [12, 25, "Natal"],
  [12, 31, "Véspera de Ano Novo"],
];

export function comemoracoes(ano: number, mes: number): Comemoracao[] {
  const lista: Comemoracao[] = FIXAS.filter(([m]) => m === mes).map(([, dia, nome]) => ({ dia, nome }));
  const p = pascoa(ano);
  const desloc = (dias: number) => new Date(p.getFullYear(), p.getMonth(), p.getDate() + dias);
  for (const [d, nome] of [
    [desloc(-47), "Carnaval"],
    [desloc(0), "Páscoa"],
  ] as [Date, string][]) {
    if (d.getMonth() + 1 === mes) lista.push({ dia: d.getDate(), nome });
  }
  if (mes === 5) lista.push({ dia: enesimo(ano, 5, 0, 2), nome: "Dia das Mães" });
  if (mes === 8) lista.push({ dia: enesimo(ano, 8, 0, 2), nome: "Dia dos Pais" });
  if (mes === 11) lista.push({ dia: enesimo(ano, 11, 4, 4) + 1, nome: "Black Friday" });
  return lista.sort((a, b) => a.dia - b.dia);
}

export type Vaga = { data: string; diaSemana: string; comemoracao: string | null };

const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/**
 * Distribui `quantidade` posts no mês (terça, quinta e sábado primeiro) e
 * encaixa as datas comemorativas: o post mais próximo vai para a véspera
 * ou o próprio dia da data. "aaaa-mm".
 */
export function vagasDoMes(mesIso: string, quantidade: number, diaMinimo = 1): Vaga[] {
  const [ano, mes] = mesIso.split("-").map(Number);
  const dias = new Date(ano, mes, 0).getDate();
  const preferidos = [2, 4, 6, 1, 3, 5, 0];
  const candidatos: number[] = [];
  for (const sem of preferidos)
    for (let d = Math.max(1, diaMinimo); d <= dias; d++) if (new Date(ano, mes - 1, d).getDay() === sem) candidatos.push(d);

  // espaça: pega dias em ordem de preferência, mantendo ao menos 1 dia de folga
  const escolhidos: number[] = [];
  for (const d of candidatos) {
    if (escolhidos.length >= quantidade) break;
    if (escolhidos.every((x) => Math.abs(x - d) >= 2)) escolhidos.push(d);
  }
  for (const d of candidatos) {
    if (escolhidos.length >= quantidade) break;
    if (!escolhidos.includes(d)) escolhidos.push(d);
  }

  const datas = comemoracoes(ano, mes).filter((c) => c.dia >= diaMinimo).slice(0, Math.max(1, Math.floor(quantidade / 3)));
  const marcados = new Map<number, string>();
  for (const c of datas) {
    // post na véspera (ou no dia, se for dia 1)
    const alvo = Math.max(diaMinimo, 1, c.dia - 1);
    if (marcados.has(alvo)) continue;
    // troca o post livre (sem data marcada) mais próximo da data
    let maisPerto = -1;
    escolhidos.forEach((d, i) => {
      if (marcados.has(d)) return;
      if (maisPerto < 0 || Math.abs(d - alvo) < Math.abs(escolhidos[maisPerto] - alvo)) maisPerto = i;
    });
    if (maisPerto < 0) continue;
    escolhidos[maisPerto] = alvo;
    marcados.set(alvo, c.nome);
  }

  return [...new Set(escolhidos)]
    .sort((a, b) => a - b)
    .map((d) => {
      const dt = new Date(ano, mes - 1, d);
      return {
        data: `${ano}-${String(mes).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        diaSemana: SEMANA[dt.getDay()],
        comemoracao: marcados.get(d) ?? null,
      };
    });
}
