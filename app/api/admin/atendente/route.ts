// GET    /api/admin/atendente -> negócios assinantes com uso do mês e contatos
// POST   /api/admin/atendente -> cadastra um negócio (slug, nome, e-mail do dono, domínios, perfil)
// PATCH  /api/admin/atendente -> muda status, domínios ou limite mensal de IA
// Só o ADMIN_EMAIL (lib/adminAuth.ts). A service role nunca vai ao cliente.

import { NextResponse, type NextRequest } from "next/server";
import { autenticarAdmin } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabase";
import { validarPerfil } from "@/lib/atendente/perfis";
import {
  emailValido,
  normalizarDominios,
  slugValido,
  STATUS_NEGOCIO,
} from "@/lib/atendente/validar";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const erro = (m: string, status = 400) => NextResponse.json({ ok: false, erro: m }, { status });

export async function GET(req: NextRequest) {
  const auth = await autenticarAdmin(req);
  if (!auth.ok) return erro(auth.mensagem, auth.status);
  const sb = supabaseAdmin()!;
  const mes = new Date().toISOString().slice(0, 7) + "-01";
  const [neg, uso, con] = await Promise.all([
    sb.from("atendente_negocios").select("*").order("criado_em", { ascending: false }),
    sb.from("atendente_uso").select("negocio_id, mensagens, mensagens_ia, tokens_entrada, tokens_saida").eq("mes", mes),
    sb.from("atendente_contatos").select("negocio_id, status"),
  ]);
  if (neg.error) return erro("Falha ao consultar negócios.", 500);
  const negocios = (neg.data ?? []).map((n) => ({
    ...n,
    uso: (uso.data ?? []).find((u) => u.negocio_id === n.id) ?? null,
    contatos: (con.data ?? []).filter((c) => c.negocio_id === n.id).length,
    contatosNovos: (con.data ?? []).filter((c) => c.negocio_id === n.id && c.status === "novo").length,
  }));
  return NextResponse.json({ ok: true, negocios });
}

export async function POST(req: NextRequest) {
  const auth = await autenticarAdmin(req);
  if (!auth.ok) return erro(auth.mensagem, auth.status);
  let c: Record<string, unknown>;
  try {
    c = (await req.json()) as Record<string, unknown>;
  } catch {
    return erro("Payload inválido.");
  }
  if (!slugValido(c.slug)) return erro("Slug: de 3 a 40 letras minúsculas, números ou hífen.");
  if (!emailValido(c.dono_email)) return erro("E-mail do dono inválido.");
  const dominios = normalizarDominios(c.dominios);
  if (!dominios) return erro("Domínios inválidos (até 5, ex.: meusite.com.br).");
  const perfil = validarPerfil(c.perfil);
  if (!perfil) return erro("Perfil: preencha pelo menos nome e serviços.");
  const { nome, ...resto } = perfil;

  const sb = supabaseAdmin()!;
  const { data, error } = await sb
    .from("atendente_negocios")
    .insert({
      slug: c.slug,
      nome,
      dono_email: (c.dono_email as string).toLowerCase(),
      dominios,
      perfil: resto,
    })
    .select("id, slug")
    .single();
  if (error) {
    if (error.code === "23505") return erro("Esse slug já existe.", 409);
    return erro("Falha ao cadastrar.", 500);
  }
  return NextResponse.json({ ok: true, negocio: data });
}

export async function PATCH(req: NextRequest) {
  const auth = await autenticarAdmin(req);
  if (!auth.ok) return erro(auth.mensagem, auth.status);
  let c: Record<string, unknown>;
  try {
    c = (await req.json()) as Record<string, unknown>;
  } catch {
    return erro("Payload inválido.");
  }
  if (typeof c.id !== "string" || !UUID.test(c.id)) return erro("Identificador inválido.");
  const mudancas: Record<string, unknown> = {};
  if (c.status !== undefined) {
    if (!(STATUS_NEGOCIO as readonly unknown[]).includes(c.status)) return erro("Status inválido.");
    mudancas.status = c.status;
  }
  if (c.dominios !== undefined) {
    const d = normalizarDominios(c.dominios);
    if (!d) return erro("Domínios inválidos.");
    mudancas.dominios = d;
  }
  if (c.limite_ia_mes !== undefined) {
    const n = Number(c.limite_ia_mes);
    if (!Number.isInteger(n) || n < 0 || n > 100000) return erro("Limite inválido.");
    mudancas.limite_ia_mes = n;
  }
  if (!Object.keys(mudancas).length) return erro("Nada para mudar.");
  const sb = supabaseAdmin()!;
  const { error } = await sb.from("atendente_negocios").update(mudancas).eq("id", c.id);
  if (error) return erro("Falha ao salvar.", 500);
  return NextResponse.json({ ok: true });
}
