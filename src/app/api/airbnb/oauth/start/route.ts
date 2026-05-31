/**
 * GET /api/airbnb/oauth/start
 * Initiates the Airbnb OAuth 2.0 authorization flow by redirecting
 * the user to Airbnb's authorization page.
 *
 * Required env vars:
 *   AIRBNB_CLIENT_ID
 *   AIRBNB_CLIENT_SECRET  (used to sign the CSRF state)
 *   NEXT_PUBLIC_APP_URL   (e.g. https://yourdomain.com)
 */

import { redirect } from "next/navigation";

const AIRBNB_AUTH_URL = "https://www.airbnb.com/oauth2/auth";

const REQUIRED_SCOPES = [
  "vr-reservations-read",
  "messages-write",
  "listings-read",
].join(" ");

// Stateless CSRF state: base64url(timestamp:random):HMAC-SHA256(payload, CLIENT_SECRET)
// Validity: 10 minutes. No session or Redis required.
async function generateOAuthState(clientSecret: string): Promise<string> {
  const payload = `${Date.now()}:${Math.random().toString(36).slice(2)}`;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw", encoder.encode(clientSecret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  const hex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `${Buffer.from(payload).toString("base64url")}:${hex}`;
}

export async function GET() {
  const clientId     = process.env.AIRBNB_CLIENT_ID;
  const clientSecret = process.env.AIRBNB_CLIENT_SECRET;
  const appUrl       = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!clientId) {
    return new Response(
      JSON.stringify({ error: "AIRBNB_CLIENT_ID não configurado." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const state = clientSecret ? await generateOAuthState(clientSecret) : "no-secret";

  const params = new URLSearchParams({
    client_id:     clientId,
    redirect_uri:  `${appUrl}/api/airbnb/oauth/callback`,
    scope:         REQUIRED_SCOPES,
    response_type: "code",
    state,
  });

  redirect(`${AIRBNB_AUTH_URL}?${params.toString()}`);
}
