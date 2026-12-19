import { NextRequest, NextResponse } from "next/server";
import { exigirCron } from "@/lib/servidor/cron";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { exigirUtilizador } from "@/lib/supabase-server";
import { rodarMotorDePreco } from "@/lib/servidor/precos";

/**
 * GET /api/cron/precos (diário, depois da coleta do Modo Watch)
 * Roda o motor de preço e manda um lote de tarifas por imóvel para o cockpit.
 * Nada é publicado sem aprovação.
 */
export async function GET(req: NextRequest) {
  const bloqueio = exigirCron(req);
  if (bloqueio) return bloqueio;
  const resultados = await rodarMotorDePreco(createSupabaseAdminClient());
  return NextResponse.json({ ok: true, resultados });
}

/** POST /api/cron/precos { imovelId? }: admin roda o motor agora pela tela de preços. */
export async function POST(req: NextRequest) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const body = await req.json().catch(() => ({}));
  const imovelId = typeof body?.imovelId === "string" ? body.imovelId : undefined;
  const resultados = await rodarMotorDePreco(auth.supabase, { imovelId });
  return NextResponse.json({ ok: true, resultados });
}
