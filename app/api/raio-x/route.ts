// POST /api/raio-x { url } -> relatório do site (medições + texto).
// Limites para nunca dar prejuízo: 5 análises por IP a cada hora, cache de
// 1 h por site e teto diário de chamadas de IA (RAIOX_IA_LIMITE_DIA).
// O custo real de IA de cada análise vai para a tabela `eventos`.

import { NextResponse, type NextRequest } from "next/server";
import { checarLimite } from "@/lib/ratelimit";
import { supabaseAdmin } from "@/lib/supabase";
import {
  analisarHtml,
  buscarPagina,
  ErroRaioX,
  normalizarUrl,
  ROTULO_CATEGORIA,
  type Resultado,
} from "@/lib/raiox/analisar";
import { escreverRelatorio, type Texto } from "@/lib/raiox/ia";

export const runtime = "nodejs";
export const maxDuration = 60;

type Relatorio = {
  host: string;
  urlFinal: string;
  notaGeral: number;
  notas: { id: string; rotulo: string; nota: number }[];
  checagens: Resultado["checagens"];
  tempoMs: number;
  kb: number;
  texto: Omit<Texto, "uso">;
  geradoEm: string;
};

const cache = new Map<string, { em: number; rel: Relatorio }>();
const HORA = 3_600_000;
let iaHoje = { dia: "", n: 0 };

function iaDisponivel(): boolean {
  const dia = new Date().toISOString().slice(0, 10);
  if (iaHoje.dia !== dia) iaHoje = { dia, n: 0 };
  const teto = Number(process.env.RAIOX_IA_LIMITE_DIA ?? 200);
  return iaHoje.n < teto;
}

async function registrar(meta: Record<string, unknown>) {
  const sb = supabaseAdmin();
  if (!sb) return;
  const { error } = await sb
    .from("eventos")
    .insert({ tipo: "raiox_concluido", pagina: "/raio-x", meta });
  if (error) console.log("[raio-x] evento não gravado:", error.message);
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!checarLimite(`raiox:${ip}`, 5, HORA)) {
    return NextResponse.json(
      { erro: "Você já fez 5 análises nesta hora. Tente de novo mais tarde." },
      { status: 429 },
    );
  }

  let entrada = "";
  try {
    const corpo = (await req.json()) as { url?: unknown };
    entrada = typeof corpo.url === "string" ? corpo.url : "";
  } catch {
    return NextResponse.json({ erro: "Pedido inválido." }, { status: 400 });
  }

  try {
    const url = normalizarUrl(entrada);
    const chave = `${url.hostname.replace(/^www\./, "")}${url.pathname}`;
    const guardado = cache.get(chave);
    if (guardado && Date.now() - guardado.em < HORA) {
      return NextResponse.json(guardado.rel);
    }

    const pagina = await buscarPagina(url);
    const resultado = analisarHtml(pagina.html, pagina);

    // teto diário de IA atingido: relatório sai com o texto padrão
    const texto = await escreverRelatorio(resultado, iaDisponivel());
    if (texto.fonte === "ia") iaHoje.n++;

    const rel: Relatorio = {
      host: resultado.medicao.host,
      urlFinal: resultado.medicao.urlFinal,
      notaGeral: resultado.notaGeral,
      notas: (Object.keys(ROTULO_CATEGORIA) as (keyof typeof ROTULO_CATEGORIA)[]).map((id) => ({
        id,
        rotulo: ROTULO_CATEGORIA[id],
        nota: resultado.notas[id],
      })),
      checagens: resultado.checagens,
      tempoMs: resultado.medicao.tempoMs,
      kb: Math.round(resultado.medicao.bytes / 1024),
      texto: {
        resumo: texto.resumo,
        prioridades: texto.prioridades,
        ganho: texto.ganho,
        fonte: texto.fonte,
      },
      geradoEm: new Date().toISOString(),
    };
    cache.set(chave, { em: Date.now(), rel });

    await registrar({
      host: rel.host,
      nota: rel.notaGeral,
      ia: texto.fonte === "ia",
      modelo: texto.uso?.modelo ?? null,
      tokens_entrada: texto.uso?.entrada ?? 0,
      tokens_saida: texto.uso?.saida ?? 0,
    });

    return NextResponse.json(rel);
  } catch (e) {
    if (e instanceof ErroRaioX) {
      return NextResponse.json({ erro: e.message, codigo: e.codigo }, { status: 422 });
    }
    console.log("[raio-x] falha inesperada:", (e as Error)?.message);
    return NextResponse.json(
      { erro: "Algo deu errado na análise. Tente de novo em instantes." },
      { status: 500 },
    );
  }
}
