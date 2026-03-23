/**
 * GET /api/airbnb/oauth/callback?code=xxx
 * Handles the OAuth callback from Airbnb.
 * Exchanges the authorization code for access + refresh tokens.
 *
 * Tokens are injected into process.env for the current session.
 * For production: store tokens encrypted in a database (e.g. Vercel KV or Postgres).
 *
 * Required env vars:
 *   AIRBNB_CLIENT_ID
 *   AIRBNB_CLIENT_SECRET
 *   NEXT_PUBLIC_APP_URL
 */

import { NextRequest, NextResponse } from "next/server";
import { exchangeCodeForToken } from "@/lib/airbnb-api";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  if (error) {
    return NextResponse.redirect(
      new URL(`/admin/integracoes?error=${encodeURIComponent(error)}`, req.url)
    );
  }

  if (!code) {
    return NextResponse.redirect(
      new URL("/admin/integracoes?error=missing_code", req.url)
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const redirectUri = `${appUrl}/api/airbnb/oauth/callback`;

  const result = await exchangeCodeForToken({ code, redirectUri });

  if (!result.ok) {
    console.error("[Airbnb OAuth] Token exchange failed:", result.error);
    return NextResponse.redirect(
      new URL(
        `/admin/integracoes?error=${encodeURIComponent(result.error)}`,
        req.url
      )
    );
  }

  const { access_token, refresh_token } = result.data;

  // Inject into process.env for the current serverless instance.
  // Note: on Vercel, add AIRBNB_ACCESS_TOKEN via the Vercel dashboard
  // for tokens to persist across instances and deployments.
  process.env.AIRBNB_ACCESS_TOKEN = access_token;
  if (refresh_token) process.env.AIRBNB_REFRESH_TOKEN = refresh_token;
  process.env.AIRBNB_LAST_SYNC = new Date().toISOString();

  console.log("[Airbnb OAuth] Token received and injected into session env");

  return NextResponse.redirect(
    new URL("/admin/integracoes?connected=airbnb", req.url)
  );
}
