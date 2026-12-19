/**
 * POST /api/imoveis/[id]/ical-sync
 * Botão "Sincronizar" do painel. Aceita { ical_url } para salvar uma nova URL
 * antes de sincronizar. A lógica vive na camada de integração
 * (src/lib/integracoes), a mesma usada pelo cron.
 */
import { NextRequest, NextResponse } from "next/server";
import { exigirUtilizador } from "@/lib/supabase-server";
import { ICalChannelManager } from "@/lib/integracoes/channel-manager/ical";
import { sincronizarReservas } from "@/lib/servidor/sincronizar-reservas";
import "@/lib/servidor/ganchos";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const supabase = auth.supabase;
  const { id: imovelId } = await params;

  let body: { ical_url?: string } = {};
  try {
    body = await req.json();
  } catch {
    /* sem corpo */
  }
  if (body.ical_url) {
    await supabase.from("imoveis").update({ ical_url: body.ical_url }).eq("id", imovelId);
  }

  const { data: imovel } = await supabase.from("imoveis").select("ical_url").eq("id", imovelId).single();
  if (!imovel?.ical_url) {
    return NextResponse.json({ ok: false, error: "Nenhuma URL iCal configurada para este imóvel." }, { status: 400 });
  }

  const { resultados } = await sincronizarReservas(supabase, { imovelId, provedor: new ICalChannelManager() });
  const r = resultados[0];
  if (!r || "erro" in r) {
    return NextResponse.json({ ok: false, error: r && "erro" in r ? r.erro : "Falha na sincronização" }, { status: 502 });
  }
  const total = r.criadas.length + r.atualizadas.length + r.canceladas.length;
  return NextResponse.json({
    ok: true,
    synced: total,
    criadas: r.criadas.length,
    atualizadas: r.atualizadas.length,
    canceladas: r.canceladas.length,
    message: `${r.criadas.length} nova(s), ${r.atualizadas.length} alterada(s), ${r.canceladas.length} cancelada(s).`,
  });
}
