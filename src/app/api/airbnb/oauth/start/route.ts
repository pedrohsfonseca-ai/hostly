/**
 * GET /api/airbnb/oauth/start
 * Initiates the Airbnb OAuth 2.0 authorization flow by redirecting
 * the user to Airbnb's authorization page.
 *
 * Required env vars:
 *   AIRBNB_CLIENT_ID
 *   NEXT_PUBLIC_APP_URL  (e.g. https://yourdomain.com)
 */

import { redirect } from "next/navigation";

const AIRBNB_AUTH_URL = "https://www.airbnb.com/oauth2/auth";

const REQUIRED_SCOPES = [
  "vr-reservations-read",
  "messages-write",
  "listings-read",
].join(" ");

export async function GET() {
  const clientId = process.env.AIRBNB_CLIENT_ID;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!clientId) {
    return new Response(
      JSON.stringify({
        error: "AIRBNB_CLIENT_ID não configurado. Adicione ao ficheiro .env.local.",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${appUrl}/api/airbnb/oauth/callback`,
    scope: REQUIRED_SCOPES,
    response_type: "code",
    // state: generate a CSRF token in production
  });

  redirect(`${AIRBNB_AUTH_URL}?${params.toString()}`);
}
