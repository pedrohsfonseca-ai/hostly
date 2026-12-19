/**
 * GET /api/imoveis/[id]/ical
 * Generates a valid iCal (.ics) feed for a property's reservations.
 * Paste this URL in Airbnb → Calendário → Sincronizar → Etapa 2
 * so Airbnb automatically blocks dates from Yield bookings.
 */

import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";

function toIcalDate(dateStr: string): string {
  // YYYY-MM-DD → YYYYMMDD
  return dateStr.replace(/-/g, "");
}

function escapeIcal(str: string): string {
  return str.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: imovelId } = await params;

  // Feed público (o Airbnb busca sem sessão): lê com service_role, mas só
  // devolve datas, nunca dados de hóspede.
  const supabase = createSupabaseAdminClient();

  // Fetch property info
  const { data: imovel } = await supabase
    .from("imoveis")
    .select("id, nome, cidade, bairro")
    .eq("id", imovelId)
    .single();

  if (!imovel) {
    return new NextResponse("Imóvel não encontrado", { status: 404 });
  }

  // Fetch active reservations and owner blocks
  const { data: reservas } = await supabase
    .from("reservas")
    .select("id, hospede, checkin, checkout, status, plataforma, tipo")
    .eq("imovel_id", imovelId)
    .not("status", "in", '("cancelada")')
    .order("checkin");

  const now = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const nomeImovel = `${imovel.nome} — ${imovel.bairro}, ${imovel.cidade}`;

  const events = (reservas ?? []).map((r) => {
    const uid      = `hostly-${r.id}@${new URL(appUrl).hostname}`;
    const dtstart  = toIcalDate(r.checkin);
    const dtend    = toIcalDate(r.checkout);
    const isBlock  = r.tipo === 'bloqueio';
    const summary  = escapeIcal(
      // O feed é público: o nome do hóspede nunca entra aqui.
      isBlock ? "Indisponível (uso próprio)" : "Reservado"
    );

    return [
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${dtstart}`,
      `DTEND;VALUE=DATE:${dtend}`,
      `SUMMARY:${summary}`,
      `STATUS:CONFIRMED`,
      `TRANSP:OPAQUE`,
      "END:VEVENT",
    ].join("\r\n");
  });

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Yield//Calendar//PT",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcal(nomeImovel)}`,
    "X-WR-CALDESC:Calendário exportado pelo Yield",
    "X-WR-TIMEZONE:America/Sao_Paulo",
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");

  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type":        "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="${imovelId}.ics"`,
      "Cache-Control":       "no-cache, no-store, must-revalidate",
    },
  });
}
