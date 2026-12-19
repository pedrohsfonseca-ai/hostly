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
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { exigirUtilizador } from "@/lib/supabase-server";

// Integração sem sessão de browser: grava com service_role (ignora RLS).
const db = () => createSupabaseAdminClient();

async function verifyOAuthState(state: string, clientSecret: string): Promise<boolean> {
  const parts = state.split(":");
  if (parts.length !== 2) return false;
  const [payloadB64, receivedHex] = parts;
  let payload: string;
  try { payload = Buffer.from(payloadB64, "base64url").toString(); } catch { return false; }

  const [timestampStr] = payload.split(":");
  if (Date.now() - parseInt(timestampStr, 10) > 10 * 60 * 1000) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw", encoder.encode(clientSecret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  const expectedHex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return expectedHex === receivedHex;
}

export async function GET(req: NextRequest) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;

  const { searchParams } = req.nextUrl;
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  if (error) {
    return NextResponse.redirect(
      new URL(`/admin-yield/mensagens?error=${encodeURIComponent(error)}`, req.url)
    );
  }

  if (!code) {
    return NextResponse.redirect(
      new URL("/admin-yield/mensagens?error=missing_code", req.url)
    );
  }

  // Verify CSRF state (skip only when CLIENT_SECRET is absent — dev without config)
  const clientSecret = process.env.AIRBNB_CLIENT_SECRET;
  const state = searchParams.get("state");
  if (clientSecret && state && state !== "no-secret") {
    const valid = await verifyOAuthState(state, clientSecret);
    if (!valid) {
      console.warn("[Airbnb OAuth] Invalid or expired state — possible CSRF attempt");
      return NextResponse.redirect(
        new URL("/admin-yield/mensagens?error=invalid_state", req.url)
      );
    }
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const redirectUri = `${appUrl}/api/airbnb/oauth/callback`;

  const result = await exchangeCodeForToken({ code, redirectUri });

  if (!result.ok) {
    console.error("[Airbnb OAuth] Token exchange failed:", result.error);
    return NextResponse.redirect(
      new URL(
        `/admin-yield/mensagens?error=${encodeURIComponent(result.error)}`,
        req.url
      )
    );
  }

  const { access_token, refresh_token } = result.data;
  const expiresAt = (result.data as { expires_in?: number }).expires_in
    ? new Date(Date.now() + ((result.data as { expires_in: number }).expires_in) * 1000).toISOString()
    : null;

  const { error: dbError } = await db()
    .from("integrations")
    .upsert(
      {
        plataforma:    "airbnb",
        access_token,
        refresh_token: refresh_token ?? null,
        expires_at:    expiresAt,
        updated_at:    new Date().toISOString(),
      },
      { onConflict: "plataforma" }
    );

  if (dbError) {
    console.error("[Airbnb OAuth] Failed to persist tokens:", dbError.message);
    return NextResponse.redirect(
      new URL("/admin-yield/mensagens?error=db_error", req.url)
    );
  }

  console.log("[Airbnb OAuth] Tokens persisted to database");

  return NextResponse.redirect(
    new URL("/admin-yield/mensagens?connected=airbnb", req.url)
  );
}
