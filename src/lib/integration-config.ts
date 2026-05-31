/**
 * integration-config.ts
 * Types and server-side helpers for platform integrations.
 * Client components NEVER import process.env directly — they call
 * /api/integrations/status instead.
 */

export type IntegrationStatus =
  | "connected"
  | "disconnected"
  | "error"
  | "syncing";

export type PlatformId = "airbnb" | "booking" | "direto";

export interface PlatformIntegration {
  id: PlatformId;
  name: string;
  logoColor: string;
  logoColorSecondary?: string;
  status: IntegrationStatus;
  lastSync: string | null;      // ISO timestamp or null
  listingCount: number | null;
  reservationCount: number | null;
  scopes: string[];
  description: string;
}

export interface SyncLog {
  id: string;
  platform: PlatformId;
  timestamp: string;            // ISO
  type: "reservations" | "messages" | "listings" | "full";
  result: "success" | "error" | "partial";
  count: number;                // items synced
  message: string;
}

// ─── Server-side helpers (NEVER import in "use client" files) ───────────────

export function isAirbnbConfigured(): boolean {
  return Boolean(
    process.env.AIRBNB_CLIENT_ID && process.env.AIRBNB_CLIENT_SECRET
  );
}

export function isAirbnbConnected(): boolean {
  return Boolean(process.env.AIRBNB_ACCESS_TOKEN);
}

export function isBookingConfigured(): boolean {
  return Boolean(
    process.env.BOOKING_CLIENT_ID && process.env.BOOKING_CLIENT_SECRET
  );
}

export function isBookingConnected(): boolean {
  return Boolean(process.env.BOOKING_ACCESS_TOKEN);
}

// ─── Async token helpers (lêem da BD, com fallback para env vars) ────────────

export async function getAirbnbAccessToken(): Promise<string | null> {
  // Lazy import to avoid loading supabase in non-server contexts
  const { supabase } = await import("./supabase");

  const { data } = await supabase
    .from("integrations")
    .select("access_token, expires_at")
    .eq("plataforma", "airbnb")
    .single();

  if (data?.access_token) {
    // Token válido se não tiver expirado (com margem de 5 minutos)
    const notExpired =
      !data.expires_at ||
      new Date(data.expires_at as string) > new Date(Date.now() + 5 * 60 * 1000);
    if (notExpired) return data.access_token as string;
  }

  // Fallback para env var (desenvolvimento / configuração inicial)
  return process.env.AIRBNB_ACCESS_TOKEN ?? null;
}

export async function isAirbnbConnectedAsync(): Promise<boolean> {
  return Boolean(await getAirbnbAccessToken());
}
