// GET /api/loja/download?t=<token>: entrega o pacote do template comprado.
// O token é assinado e expira (lib/entregaTemplate.ts). Link inválido ou
// vencido leva à página de obrigado com a explicação.

import { NextResponse, type NextRequest } from "next/server";
import { lerPacote, lerTokenDownload } from "@/lib/entregaTemplate";
import { checarLimite } from "@/lib/ratelimit";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function aviso(req: NextRequest, motivo: string) {
  return NextResponse.redirect(new URL(`/loja/obrigado?download=${motivo}`, req.nextUrl.origin), 303);
}

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!checarLimite(`download:${ip}`, 20, 3_600_000)) {
    return new NextResponse("Muitos downloads em pouco tempo. Tente de novo em uma hora.", { status: 429 });
  }
  const lido = lerTokenDownload(req.nextUrl.searchParams.get("t") ?? "");
  if (!lido.ok) return aviso(req, lido.motivo);

  const pacote = await lerPacote(lido.dados.slug);
  if (!pacote) {
    console.error("[loja] pacote não encontrado:", lido.dados.slug);
    return aviso(req, "indisponivel");
  }

  const db = supabaseAdmin();
  if (db) {
    await db.from("eventos").insert({
      tipo: "loja_download",
      pagina: "/api/loja/download",
      meta: { slug: lido.dados.slug },
      lead_id: lido.dados.pedido,
    });
  }

  return new NextResponse(new Uint8Array(pacote), {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="${lido.dados.slug}.zip"`,
      "content-length": String(pacote.length),
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex",
    },
  });
}
