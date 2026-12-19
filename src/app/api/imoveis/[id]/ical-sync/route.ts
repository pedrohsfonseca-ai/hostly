/**
 * POST /api/imoveis/[id]/ical-sync
 * Fetches the iCal URL stored on the property, parses VEVENT blocks,
 * and upserts reservations into the `reservas` table.
 *
 * Also accepts { ical_url } in the body to save a new URL before syncing.
 */

import { NextRequest, NextResponse } from "next/server";
import { exigirUtilizador } from "@/lib/supabase-server";
import { criarTarefasParaReserva } from "@/lib/queries";

// ─── iCal parser ─────────────────────────────────────────────────────────────

interface ICalEvent {
  uid: string;
  dtstart: string;   // YYYY-MM-DD
  dtend: string;     // YYYY-MM-DD
  summary: string;
  description: string;
}

function parseDate(raw: string): string {
  // Handles: 20260601 → 2026-06-01
  const s = raw.replace(/[TZ].*/, "").replace(/;.*=.*:/, "").trim();
  if (s.length === 8) {
    return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
  }
  return s;
}

function unfold(text: string): string {
  // RFC 5545 §3.1: long lines are folded with CRLF + whitespace — unfold them first
  return text.replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "");
}

function parseIcal(text: string): ICalEvent[] {
  const events: ICalEvent[] = [];
  const blocks = unfold(text).split("BEGIN:VEVENT");
  blocks.shift(); // drop everything before first VEVENT

  for (const block of blocks) {
    const get = (key: string): string => {
      const match = block.match(new RegExp(`^${key}[^:]*:(.+)$`, "m"));
      return match ? match[1].trim().replace(/\\n/g, " ") : "";
    };

    const uid         = get("UID");
    const dtstart     = get("DTSTART");
    const dtend       = get("DTEND");
    const summary     = get("SUMMARY");
    const description = get("DESCRIPTION");

    if (!uid || !dtstart || !dtend) continue;

    events.push({
      uid,
      dtstart:     parseDate(dtstart),
      dtend:       parseDate(dtend),
      summary:     summary || "Reservado",
      description: description || "",
    });
  }

  return events;
}

// ─── Route handler ────────────────────────────────────────────────────────────

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const supabase = auth.supabase;

  const { id: imovelId } = await params;

  // Optionally save a new iCal URL before syncing
  let body: { ical_url?: string } = {};
  try { body = await req.json(); } catch { /* no body — ok */ }

  if (body.ical_url) {
    await supabase
      .from("imoveis")
      .update({ ical_url: body.ical_url })
      .eq("id", imovelId);
  }

  // Fetch the stored iCal URL
  const { data: imovel } = await supabase
    .from("imoveis")
    .select("ical_url, nome")
    .eq("id", imovelId)
    .single();

  if (!imovel?.ical_url) {
    return NextResponse.json(
      { ok: false, error: "Nenhuma URL iCal configurada para este imóvel." },
      { status: 400 }
    );
  }

  // Fetch and parse the iCal feed
  let icalText: string;
  try {
    const res = await fetch(imovel.ical_url, {
      headers: { "User-Agent": "Yield/1.0 (calendar sync)" },
      next: { revalidate: 0 },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    icalText = await res.text();
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: `Falha ao buscar iCal: ${err instanceof Error ? err.message : err}` },
      { status: 502 }
    );
  }

  const events = parseIcal(icalText);

  if (events.length === 0) {
    return NextResponse.json({ ok: true, synced: 0, message: "Nenhum evento encontrado no calendário." });
  }

  // Upsert reservations
  const rows = events.map((e) => {
    const isBlocked = /not available|indispon[íi]vel|bloqueado/i.test(e.summary);
    const isGeneric = /^(reserved|reservado)$/i.test(e.summary.trim());

    // Airbnb puts the confirmation code in the DESCRIPTION (e.g. "HMXXXXXXXX")
    const confirmationMatch = e.description.match(/\bHM[A-Z0-9]{6,10}\b/i);
    const confirmationCode  = confirmationMatch ? confirmationMatch[0].toUpperCase() : null;

    const hospede = isBlocked
      ? "Indisponível (bloqueado)"
      : isGeneric
      ? "Hóspede Airbnb"
      : e.summary;

    return {
      ical_uid:                    `${imovelId}#${e.uid}`,
      imovel_id:                   imovelId,
      hospede,
      checkin:                     e.dtstart,
      checkout:                    e.dtend,
      valor:                       0,
      plataforma:                  "Airbnb" as const,
      status:                      "confirmada" as const,
      pagamento:                   "pendente" as const,
      ...(confirmationCode ? { airbnb_confirmation_code: confirmationCode } : {}),
    };
  });

  // Fetch existing ical_uids to detect which rows are truly new after upsert
  const { data: existing } = await supabase
    .from("reservas")
    .select("ical_uid")
    .eq("imovel_id", imovelId)
    .not("ical_uid", "is", null);

  const existingUids = new Set((existing ?? []).map((r) => r.ical_uid as string));
  const newIcalUids  = rows.map((r) => r.ical_uid).filter((uid) => !existingUids.has(uid));

  const { error } = await supabase
    .from("reservas")
    .upsert(rows, { onConflict: "ical_uid", ignoreDuplicates: false });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  // Auto-criar tarefas para reservas genuinamente novas
  if (newIcalUids.length > 0) {
    // data_reserva = hoje apenas para as novas; .is(null) garante que
    // re-syncs nunca sobrescrevem a data original (lead time preservado)
    await supabase
      .from("reservas")
      .update({ data_reserva: new Date().toISOString().slice(0, 10) })
      .in("ical_uid", newIcalUids)
      .is("data_reserva", null);

    const { data: novas } = await supabase
      .from("reservas")
      .select("id, checkin, checkout, imovel_id")
      .in("ical_uid", newIcalUids);

    if (novas && novas.length > 0) {
      await Promise.allSettled(
        novas.map((r) =>
          criarTarefasParaReserva(
            r.id as string,
            r.checkin as string,
            r.checkout as string,
            r.imovel_id as string,
            supabase
          )
        )
      );
    }
  }

  // Update last sync timestamp on the imovel
  const { error: tsError } = await supabase
    .from("imoveis")
    .update({ ical_last_sync: new Date().toISOString() })
    .eq("id", imovelId);
  if (tsError) console.error("[ical-sync] falha ao gravar ical_last_sync:", tsError.message);

  return NextResponse.json({
    ok: true,
    synced: rows.length,
    message: `${rows.length} evento${rows.length !== 1 ? "s" : ""} sincronizado${rows.length !== 1 ? "s" : ""} do calendário Airbnb.`,
  });
}
