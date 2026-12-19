import { NextRequest, NextResponse } from "next/server";
import { exigirCron } from "@/lib/servidor/cron";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { sincronizarReservas } from "@/lib/servidor/sincronizar-reservas";
import "@/lib/servidor/ganchos";

/**
 * GET /api/cron/sincronizar
 * Lê as reservas de todos os imóveis no channel manager configurado
 * (CHANNEL_MANAGER, padrão iCal) e grava na base única. Agendado na Vercel.
 */
export async function GET(req: NextRequest) {
  const bloqueio = exigirCron(req);
  if (bloqueio) return bloqueio;
  const resultado = await sincronizarReservas(createSupabaseAdminClient());
  return NextResponse.json({ ok: true, ...resultado });
}
