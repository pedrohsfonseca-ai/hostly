/**
 * POST /api/airbnb/sync
 * Pulls the latest reservations and message threads from Airbnb.
 * Returns mock data when AIRBNB_ACCESS_TOKEN is not configured.
 *
 * The response shape mirrors the existing mock-data interfaces so
 * client pages can consume it without modification.
 */

import { NextResponse } from "next/server";
import { isAirbnbConnected } from "@/lib/integration-config";
import { getReservations, getThreads } from "@/lib/airbnb-api";
import { reservas, conversas } from "@/lib/mock-data";

// ─── Normalisers ──────────────────────────────────────────────────────────────
// Map Airbnb API shapes → existing mock-data interfaces.

function normaliseStatus(
  status: string
): "Em Andamento" | "Confirmada" | "Pendente" | "Concluída" | "Cancelada" {
  switch (status) {
    case "accept":
      return "Confirmada";
    case "pending":
      return "Pendente";
    case "cancelled":
    case "timedout":
      return "Cancelada";
    default:
      return "Confirmada";
  }
}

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

  const [reservationsResult, threadsResult] = await Promise.all([
    getReservations({
      start_date: thirtyDaysAgo.toISOString().split("T")[0],
      end_date: sixtyDaysFromNow.toISOString().split("T")[0],
      limit: 100,
    }),
    getThreads({ status: "reservation", limit: 30 }),
  ]);

  const errors: string[] = [];

  // Normalise reservations
  const normalisedReservations = reservationsResult.ok
    ? reservationsResult.data.map((r) => ({
        id: r.confirmation_code,
        hospede: `${r.guest.user.first_name} ${r.guest.user.last_name}`,
        hospedeFoto: r.guest.user.picture_url,
        imovel: `Imóvel ${r.listing_id_str}`, // enriched by listing call in production
        imovelId: r.listing_id_str,
        checkin: r.start_date,
        checkout: r.end_date,
        noites: Math.round(
          (new Date(r.end_date).getTime() - new Date(r.start_date).getTime()) /
            86400000
        ),
        valor: r.total_price.amount,
        status: normaliseStatus(r.status),
        plataforma: "Airbnb" as const,
        hospedes: r.number_of_guests,
      }))
    : (() => {
        errors.push(`Reservas: ${reservationsResult.error}`);
        return [];
      })();

  // Normalise message threads
  const normalisedMessages = threadsResult.ok
    ? threadsResult.data.map((t) => ({
        id: t.id,
        hospede: `${t.other_user.first_name} ${t.other_user.last_name}`,
        avatar: t.other_user.first_name.slice(0, 2).toUpperCase(),
        imovel: t.listing.name,
        plataforma: "Airbnb" as const,
        status: "ativa" as const,
        naoLidas: t.unread_messages_count,
        ultimaMensagem: t.messages[0]?.message ?? "",
        ultimaHora: t.updated_at
          ? new Date(t.updated_at).toLocaleTimeString("pt-BR", {
              hour: "2-digit",
              minute: "2-digit",
            })
          : "",
        checkin: t.reservation?.start_date ?? "",
        checkout: t.reservation?.end_date ?? "",
        reservaId: t.reservation?.confirmation_code,
        mensagens: t.messages.map((m) => ({
          id: m.id,
          autor: m.user_role === "host" ? ("host" as const) : ("hospede" as const),
          texto: m.message,
          hora: new Date(m.created_at).toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          lida: true,
        })),
      }))
    : (() => {
        errors.push(`Mensagens: ${threadsResult.error}`);
        return [];
      })();

  // Update last sync timestamp
  process.env.AIRBNB_LAST_SYNC = new Date().toISOString();

  return NextResponse.json({
    source: "airbnb",
    syncedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    errors: errors.length > 0 ? errors : undefined,
    reservations: {
      total: normalisedReservations.length,
      items: normalisedReservations,
    },
    messages: {
      total: normalisedMessages.length,
      items: normalisedMessages,
    },
  });
}
