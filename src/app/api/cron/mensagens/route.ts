import { NextRequest, NextResponse } from "next/server";
import { exigirCron } from "@/lib/servidor/cron";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { rodarMensagensProgramadas } from "@/lib/servidor/mensagens-programadas";
import { criarWhatsApp } from "@/lib/integracoes/whatsapp";

/** GET /api/cron/mensagens: programa, enfileira e envia mensagens por etapa. De hora em hora. */
export async function GET(req: NextRequest) {
  const bloqueio = exigirCron(req);
  if (bloqueio) return bloqueio;
  const resumo = await rodarMensagensProgramadas(createSupabaseAdminClient(), criarWhatsApp());
  return NextResponse.json({ ok: true, ...resumo });
}
