/**
 * POST /api/webhooks/airbnb
 * Receives push events from Airbnb and persists changes to Supabase.
 * Register this URL in the Airbnb Developer Console.
 *
 * Supported events:
 *   - reservations.new        → upsert reservation in DB
 *   - reservations.cancelled  → update status to "cancelada"
 *   - reservations.modified   → update dates/valor in DB
 *   - messages.received       → log (real-time via polling on client)
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature, getReservation } from "@/lib/airbnb-api";
import { supabase } from "@/lib/supabase";

interface AirbnbWebhookEvent {
  type: string;
  created_at: string;
  data: Record<string, unknown>;
}

function normaliseStatus(
  status: string
): "confirmada" | "em_andamento" | "pendente" | "cancelada" | "concluida" {
  switch (status) {
    case "accept":   return "confirmada";
    case "pending":  return "pendente";
    case "cancelled":
    case "timedout": return "cancelada";
    default:         return "confirmada";
  }
}

async function upsertReservation(confirmationCode: string) {
  const result = await getReservation(confirmationCode);
  if (!result.ok) {
    console.error("[Webhook] Failed to fetch reservation:", result.error);
    return;
  }

  const r = result.data;

  // Find the internal imovel UUID from airbnb_listing_id
  const { data: imovelRows } = await supabase
    .from("imoveis")
    .select("id")
    .eq("airbnb_listing_id", r.listing_id_str)
    .limit(1);

  const imovelId = imovelRows?.[0]?.id;
  if (!imovelId) {
    console.warn("[Webhook] No imovel found for listing:", r.listing_id_str);
    return;
  }

  await supabase.from("reservas").upsert(
    {
      airbnb_confirmation_code: r.confirmation_code,
      imovel_id:  imovelId,
      hospede:    `${r.guest.user.first_name} ${r.guest.user.last_name}`,
      checkin:    r.start_date,
      checkout:   r.end_date,
      valor:      r.total_price.amount,
      plataforma: "Airbnb",
      status:     normaliseStatus(r.status),
      pagamento:  "pendente",
    },
    { onConflict: "airbnb_confirmation_code", ignoreDuplicates: false }
  );
}

export async function POST(req: NextRequest) {
  const signature = req.headers.get("x-airbnb-signature");
  const body = await req.text();

  // ─── Signature verification ────────────────────────────────────────────────
  const webhookSecret = process.env.AIRBNB_WEBHOOK_SECRET;
  if (webhookSecret) {
    const valid = await verifyWebhookSignature(body, signature);
    if (!valid) {
      console.warn("[Webhook] Invalid signature");
      return new Response("Unauthorized", { status: 401 });
    }
  } else {
    console.warn("[Webhook] AIRBNB_WEBHOOK_SECRET not set — skipping verification");
  }

  let event: AirbnbWebhookEvent;
  try {
    event = JSON.parse(body) as AirbnbWebhookEvent;
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  console.log(`[Webhook] Event: ${event.type} at ${event.created_at}`);

  // ─── Event handlers ────────────────────────────────────────────────────────
  switch (event.type) {
    case "reservations.new": {
      const code = event.data.confirmation_code as string | undefined;
      if (code) await upsertReservation(code);
      break;
    }

    case "reservations.modified": {
      const code = event.data.confirmation_code as string | undefined;
      if (code) await upsertReservation(code);
      break;
    }

    case "reservations.cancelled": {
      const code = event.data.confirmation_code as string | undefined;
      if (code) {
        await supabase
          .from("reservas")
          .update({ status: "cancelada" })
          .eq("airbnb_confirmation_code", code);
      }
      break;
    }

    case "messages.received": {
      // Client polls /api/airbnb/threads — no DB write needed for messages
      console.log("[Webhook] New message in thread:", event.data.thread_id);
      break;
    }

    default:
      console.log(`[Webhook] Unhandled event: ${event.type}`);
  }

  // Airbnb expects 200 within 5 seconds
  return new Response("OK", { status: 200 });
}
