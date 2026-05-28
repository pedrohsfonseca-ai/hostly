/**
 * POST /api/airbnb/sync
 * Pulls the latest listings, reservations and message threads from Airbnb
 * and persists them to Supabase.
 * Returns mock data when AIRBNB_ACCESS_TOKEN is not configured.
 */

import { NextResponse } from "next/server";
import { isAirbnbConnected } from "@/lib/integration-config";
import { getListings, getReservations, getThreads } from "@/lib/airbnb-api";
import { supabase } from "@/lib/supabase";
import { reservas, conversas } from "@/lib/mock-data";

// ─── Normalisers ──────────────────────────────────────────────────────────────

function normaliseStatus(
  status: string
): "confirmada" | "em_andamento" | "pendente" | "cancelada" | "concluida" {
  switch (status) {
    case "accept":      return "confirmada";
    case "pending":     return "pendente";
    case "cancelled":
    case "timedout":    return "cancelada";
    default:            return "confirmada";
  }
}

// ─── Persist helpers ──────────────────────────────────────────────────────────

async function persistListings(listings: Awaited<ReturnType<typeof getListings>>) {
  if (!listings.ok || listings.data.length === 0) return;

  const rows = listings.data.map((l) => ({
    airbnb_listing_id: l.listing.id,
    nome:       l.listing.name,
    cidade:     l.listing.city || "—",
    bairro:     l.listing.state || "—",
    status:     "disponivel" as const,
    plataforma: "Airbnb" as const,
    plataformas: ["Airbnb"],
    foto:       l.listing.picture_url ?? null,
  }));

  await supabase
    .from("imoveis")
    .upsert(rows, { onConflict: "airbnb_listing_id", ignoreDuplicates: false });
}

async function persistReservations(
  reservationsResult: Awaited<ReturnType<typeof getReservations>>,
  listingMap: Map<string, string>
) {
  if (!reservationsResult.ok || reservationsResult.data.length === 0) return;

  const rows = reservationsResult.data
    .map((r) => {
      const imovelId = listingMap.get(r.listing_id_str);
      if (!imovelId) return null;
      return {
        airbnb_confirmation_code: r.confirmation_code,
        imovel_id:  imovelId,
        hospede:    `${r.guest.user.first_name} ${r.guest.user.last_name}`,
        checkin:    r.start_date,
        checkout:   r.end_date,
        valor:      r.total_price.amount,
        plataforma: "Airbnb" as const,
        status:     normaliseStatus(r.status),
        pagamento:  "pendente" as const,
      };
    })
    .filter(Boolean) as object[];

  if (rows.length > 0) {
    await supabase
      .from("reservas")
      .upsert(rows, { onConflict: "airbnb_confirmation_code", ignoreDuplicates: false });
  }
}

// ─── Route handler ────────────────────────────────────────────────────────────

export async function POST() {
  const startedAt = Date.now();

  // ─── Mock mode ───────────────────────────────────────────────────────────
  if (!isAirbnbConnected()) {
    return NextResponse.json({
      source: "mock",
      syncedAt: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      reservations: {
        total: reservas.filter((r) => r.plataforma === "Airbnb").length,
        items: reservas.filter((r) => r.plataforma === "Airbnb"),
      },
      messages: {
        total: conversas.filter((c) => c.plataforma === "Airbnb").length,
        items: conversas.filter((c) => c.plataforma === "Airbnb"),
      },
    });
  }

  // ─── Real mode ──────────────────────────────────────────────────────────
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const sixtyDaysFromNow = new Date();
  sixtyDaysFromNow.setDate(sixtyDaysFromNow.getDate() + 60);

  const [listingsResult, reservationsResult, threadsResult] = await Promise.all([
    getListings(),
    getReservations({
      start_date: thirtyDaysAgo.toISOString().split("T")[0],
      end_date:   sixtyDaysFromNow.toISOString().split("T")[0],
      limit: 100,
    }),
    getThreads({ status: "reservation", limit: 50 }),
  ]);

  const errors: string[] = [];

  // ── 1. Persist listings → imoveis ────────────────────────────────────────
  await persistListings(listingsResult);
  if (!listingsResult.ok) errors.push(`Listings: ${listingsResult.error}`);

  // ── 2. Build airbnb_listing_id → internal UUID map ───────────────────────
  const { data: imoveisRows } = await supabase
    .from("imoveis")
    .select("id, airbnb_listing_id")
    .not("airbnb_listing_id", "is", null);

  const listingMap = new Map<string, string>(
    (imoveisRows ?? []).map((im: { id: string; airbnb_listing_id: string }) => [
      im.airbnb_listing_id,
      im.id,
    ])
  );

  // ── 3. Persist reservations ───────────────────────────────────────────────
  await persistReservations(reservationsResult, listingMap);
  if (!reservationsResult.ok) errors.push(`Reservas: ${reservationsResult.error}`);

  // ── 4. Normalise for response ─────────────────────────────────────────────
  const normalisedReservations = reservationsResult.ok
    ? reservationsResult.data.map((r) => ({
        id:          r.confirmation_code,
        hospede:     `${r.guest.user.first_name} ${r.guest.user.last_name}`,
        hospedeFoto: r.guest.user.picture_url,
        imovel:      listingsResult.ok
          ? (listingsResult.data.find((l) => l.listing.id === r.listing_id_str)?.listing.name ?? `Imóvel ${r.listing_id_str}`)
          : `Imóvel ${r.listing_id_str}`,
        imovelId:    r.listing_id_str,
        checkin:     r.start_date,
        checkout:    r.end_date,
        noites:      Math.round(
          (new Date(r.end_date).getTime() - new Date(r.start_date).getTime()) / 86400000
        ),
        valor:       r.total_price.amount,
        status:      normaliseStatus(r.status),
        plataforma:  "Airbnb" as const,
        hospedes:    r.number_of_guests,
      }))
    : [];

  // ── 5. Normalise threads for response ────────────────────────────────────
  const normalisedMessages = threadsResult.ok
    ? threadsResult.data.map((t) => ({
        id:             t.id,
        hospede:        `${t.other_user.first_name} ${t.other_user.last_name}`,
        avatar:         t.other_user.first_name.slice(0, 2).toUpperCase(),
        imovel:         t.listing.name,
        plataforma:     "Airbnb" as const,
        status:         "ativa" as const,
        naoLidas:       t.unread_messages_count,
        ultimaMensagem: t.messages[0]?.message ?? "",
        ultimaHora:     t.updated_at
          ? new Date(t.updated_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
          : "",
        checkin:        t.reservation?.start_date ?? "",
        checkout:       t.reservation?.end_date ?? "",
        reservaId:      t.reservation?.confirmation_code,
        mensagens:      t.messages.map((m) => ({
          id:    m.id,
          autor: m.user_role === "host" ? ("host" as const) : ("hospede" as const),
          texto: m.message,
          hora:  new Date(m.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
          lida:  true,
        })),
      }))
    : (() => {
        errors.push(`Mensagens: ${threadsResult.error}`);
        return [];
      })();

  process.env.AIRBNB_LAST_SYNC = new Date().toISOString();

  return NextResponse.json({
    source: "airbnb",
    syncedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    errors: errors.length > 0 ? errors : undefined,
    reservations: { total: normalisedReservations.length, items: normalisedReservations },
    messages:     { total: normalisedMessages.length,     items: normalisedMessages },
  });
}
