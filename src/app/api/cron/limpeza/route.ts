import { NextRequest, NextResponse } from "next/server";
import { exigirCron } from "@/lib/servidor/cron";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { reconciliarLimpezasDoImovel, rodarEscala } from "@/lib/servidor/limpeza";

/**
 * GET /api/cron/limpeza (a cada 15 minutos)
 * Garante uma limpeza por saída de hóspede, expira convites sem resposta em
 * 2h e propõe a próxima diarista. Convites entram no cockpit em rascunho.
 */
export async function GET(req: NextRequest) {
  const bloqueio = exigirCron(req);
  if (bloqueio) return bloqueio;
  const db = createSupabaseAdminClient();
  const { data: imoveis } = await db.from("imoveis").select("id");
  for (const i of imoveis ?? []) await reconciliarLimpezasDoImovel(db, i.id);
  const escala = await rodarEscala(db);
  return NextResponse.json({ ok: true, imoveis: imoveis?.length ?? 0, ...escala });
}
