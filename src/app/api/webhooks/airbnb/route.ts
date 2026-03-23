/**
 * POST /api/webhooks/airbnb
 * Receives push events from Airbnb.
 * Register this URL in the Airbnb Developer Console:
 *   https://www.airbnb.com/partner/developers
 *
 * Supported events:
 *   - reservations.new
 *   - reservations.cancelled
 *   - reservations.modified
 *   - messages.received
 *
 * Required env var: AIRBNB_WEBHOOK_SECRET
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/airbnb-api";

interface AirbnbWebhookEvent {
  type: string;
  created_at: string;
  data: Record<string, unknown>;
}

export async function POST(req: NextRequest) {
  const signature = req.headers.get("x-airbnb-signature");
  const body = await req.text();

  // ─── Signature verification ────────────────────────────────────────────────
  const webhookSecret = process.env.AIRBNB_WEBHOOK_SECRET;

  if (webhookSecret) {
    // Only verify if webhook secret is configured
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

  console.log(`[Webhook] Received event: ${event.type} at ${event.created_at}`);

  // ─── Event handlers ────────────────────────────────────────────────────────
  switch (event.type) {
    case "reservations.new": {
      // New reservation created — trigger a sync
      console.log("[Webhook] New reservation:", event.data);
      // In production: revalidate cache, push notification, etc.
      // await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/airbnb/sync`, { method: "POST" });
      break;
    }

    case "reservations.cancelled": {
      console.log("[Webhook] Reservation cancelled:", event.data);
      // In production: update status in DB, notify host, etc.
      break;
    }

    case "reservations.modified": {
      console.log("[Webhook] Reservation modified:", event.data);
      // In production: update dates/price in DB
      break;
    }

    case "messages.received": {
      const messageData = event.data as {
        thread_id?: string;
        message?: string;
        user?: { first_name?: string };
      };
      console.log(
        `[Webhook] New message in thread ${messageData.thread_id ?? "?"}:`,
        messageData.message?.slice(0, 50)
      );
      // In production: push via WebSocket/SSE to update the Mensagens inbox
      // real-time without page reload
      break;
    }

    default:
      console.log(`[Webhook] Unhandled event type: ${event.type}`);
  }

  // Airbnb expects a 200 OK within 5 seconds
  return new Response("OK", { status: 200 });
}
