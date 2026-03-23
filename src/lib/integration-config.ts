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
