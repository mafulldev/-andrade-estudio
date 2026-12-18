// Lead "de contato": quem deixou só nome e contato fora do diagnóstico (chat
// do site, Raio-X). Usa a mesma tabela leads com respostas padrão (o motor
// roda igual e o admin mostra a origem), sem mudar o esquema do banco.
// As notas guardam o contexto: a conversa resumida, o site analisado, a
// origem da visita (UTM / referência). Falha de automação nunca derruba.

import { avaliar, type Respostas } from "./motor";
import { pontuar } from "./scoring";
import { supabaseAdmin } from "./supabase";
import { enviarNotificacaoInterna } from "./emails";
import { notificarTelegram } from "./telegram";
import { ROTULO_OBJETIVO, ROTULO_SEGMENTO } from "./rotulos";

export const RESPOSTAS_CONTATO: Respostas = {
  segmento: "outro",
  objetivo: "contatos",
  func: [],
  prazo: "flexivel",
  invest: "verEstimativa",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function tipoDoContato(contato: string): "email" | "whatsapp" | null {
  const c = contato.trim();
  if (EMAIL_RE.test(c)) return "email";
  const digitos = c.replace(/\D/g, "");
  if (digitos.length >= 10 && digitos.length <= 13) return "whatsapp";
  return null;
}

/** Origem da visita (UTM, referência), já validada, em uma linha curta. */
export function origemVisitaTexto(bruto: unknown): string | null {
  if (!bruto || typeof bruto !== "object") return null;
  const o = bruto as Record<string, unknown>;
  const partes: string[] = [];
  for (const k of ["fonte", "midia", "campanha", "referencia", "entrada"]) {
    const v = o[k];
    if (typeof v === "string" && v.trim()) partes.push(`${k}: ${v.trim().slice(0, 80)}`);
  }
  return partes.length ? partes.join(" · ") : null;
}

export async function registrarLeadContato(d: {
  nome: string | null;
  contato: string;
  origem: string;
  notas: string;
  respostas?: Respostas;
}): Promise<{ ok: boolean; numero: number | null }> {
  const contatoTipo = tipoDoContato(d.contato);
  if (!contatoTipo) return { ok: false, numero: null };
  const respostas = d.respostas ?? RESPOSTAS_CONTATO;
  const aval = avaliar(respostas);
  const { score, temperatura } = pontuar(respostas, aval.caminho, true);

  let numero: number | null = null;
  const sb = supabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from("leads")
      .insert({
        nome: d.nome?.slice(0, 120) || null,
        contato_tipo: contatoTipo,
        contato: d.contato.trim().slice(0, 200),
        segmento: respostas.segmento,
        objetivo: respostas.objetivo,
        funcionalidades: respostas.func,
        prazo: respostas.prazo,
        investimento: respostas.invest,
        caminho: aval.caminho,
        categoria: aval.categoria,
        faixa_min: aval.faixaMin,
        faixa_max: aval.faixaMax,
        prazo_estimado: aval.prazoEstimado,
        score,
        temperatura,
        consentimento: true,
        origem: d.origem.slice(0, 60),
        notas: d.notas.slice(0, 4000),
      })
      .select("numero")
      .single();
    if (error) {
      console.error("[lead-contato] falha ao salvar:", error.message);
      void notificarTelegram(`[ALERTA] Falha ao salvar lead (${d.origem}): ${error.message}`);
      return { ok: false, numero: null };
    }
    numero = (data?.numero as number) ?? null;
  }

  const tarefas = await Promise.allSettled([
    enviarNotificacaoInterna({
      numero,
      nome: d.nome,
      contato: d.contato,
      contatoTipo,
      segmento: ROTULO_SEGMENTO[respostas.segmento],
      objetivo: ROTULO_OBJETIVO[respostas.objetivo],
      caminho: aval.caminho,
      faixaMin: aval.faixaMin,
      faixaMax: aval.faixaMax,
      temperatura,
      score,
      urlEstimativa: null,
    }),
    notificarTelegram(
      `Novo contato pelo ${d.origem}${numero ? ` (Nº ${numero})` : ""}\n` +
        `${d.nome ?? "Sem nome"} · ${d.contato} (${contatoTipo})\n` +
        d.notas.slice(0, 600),
    ),
  ]);
  for (const t of tarefas) if (t.status === "rejected") console.error("[lead-contato] automação falhou:", t.reason);
  return { ok: true, numero };
}
