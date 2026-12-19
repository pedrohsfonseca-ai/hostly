/**
 * POST /api/airbnb/messages
 * Sends a message via the Airbnb API.
 * In mock mode (no token), returns { ok: true, source: "mock" }.
 *
 * Body: { threadId: string; message: string; platform: string }
 */

import { NextRequest, NextResponse } from "next/server";
import { exigirUtilizador } from "@/lib/supabase-server";
import { isAirbnbConnected } from "@/lib/integration-config";
import { sendMessage } from "@/lib/airbnb-api";

export async function POST(req: NextRequest) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;

  let body: { threadId?: string; message?: string; platform?: string };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const { threadId, message, platform } = body;

  if (!threadId || !message) {
    return NextResponse.json(
      { ok: false, error: "threadId and message are required" },
      { status: 400 }
    );
  }

  // Only forward Airbnb messages to the real API (Booking has its own route)
  if (platform !== "Airbnb" || !isAirbnbConnected()) {
    // Mock mode or non-Airbnb platform — optimistic UI handles it on the client
    return NextResponse.json({
      ok: true,
      source: "mock",
      threadId,
      sentAt: new Date().toISOString(),
    });
  }

  // Real mode
  const result = await sendMessage(threadId, message);

  if (!result.ok) {
    console.error("[Messages API] Send failed:", result.error);
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: result.status ?? 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    source: "airbnb",
    threadId,
    sentAt: new Date().toISOString(),
  });
}
