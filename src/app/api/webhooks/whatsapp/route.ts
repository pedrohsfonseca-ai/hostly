import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { lerWebhookZApi } from "@/lib/integracoes/whatsapp/zapi";
import { processarMensagemHospede } from "@/lib/servidor/atendimento";
import { processarMensagemTerceiro } from "@/lib/servidor/limpeza";
import { ModeloClaude } from "@/lib/ia/claude";
import { ModeloSimulado, type ModeloIA } from "@/lib/ia/modelo";

/**
 * POST /api/webhooks/whatsapp?segredo=...
 * Configure na Z-API o webhook "Ao receber" apontando para esta URL com o
 * segredo de WHATSAPP_WEBHOOK_SEGREDO. Mensagem de diarista ou terceiro vai
 * para o fluxo de limpeza; de hóspede, para o agente de atendimento.
 * Nada é enviado daqui: só rascunhos na fila do cockpit.
 */
export async function POST(req: NextRequest) {
  const segredo = process.env.WHATSAPP_WEBHOOK_SEGREDO;
  if (!segredo) return NextResponse.json({ error: "WHATSAPP_WEBHOOK_SEGREDO não configurado" }, { status: 503 });
  if (req.nextUrl.searchParams.get("segredo") !== segredo) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const msg = lerWebhookZApi(await req.json().catch(() => null));
  if (!msg) return NextResponse.json({ ok: true, ignorada: true });

  const db = createSupabaseAdminClient();
  const terceiro = await processarMensagemTerceiro(db, msg);
  if (terceiro) return NextResponse.json({ ok: true, ...terceiro });

  let modelo: ModeloIA;
  try {
    modelo = new ModeloClaude();
  } catch (e) {
    // Sem chave da API: o agente escala tudo para humano, nada se perde.
    const motivo = e instanceof Error ? e.message : "modelo indisponível";
    modelo = new ModeloSimulado(() => new Error(motivo));
  }
  const r = await processarMensagemHospede(db, modelo, msg);
  return NextResponse.json({ ok: true, ...r });
}
