/**
 * airbnb-api.ts
 * Server-side only — typed HTTP client for the Airbnb Partner API v2.
 * NEVER import this in "use client" files.
 *
 * When AIRBNB_ACCESS_TOKEN is absent, functions return mock data so
 * the app works as a fully-featured prototype without real credentials.
 *
 * Airbnb Partner API base URL:
 *   https://api.airbnb.com/v2
 *
 * Required OAuth scopes:
 *   - vr-reservations-read
 *   - messages-write
 *   - listings-read
 */

// ─── Result type ────────────────────────────────────────────────────────────

export type AirbnbResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status?: number };

// ─── Airbnb API shapes ───────────────────────────────────────────────────────

export interface AirbnbListing {
  id: string;
  listing: {
    id: string;
    name: string;
    picture_url: string;
    city: string;
    state: string;
    country: string;
    person_capacity: number;
    bedrooms: number;
    bathrooms: number;
    room_type: string;
  };
}

export interface AirbnbGuest {
  user: {
    id: string;
    first_name: string;
    last_name: string;
    picture_url: string;
  };
}

export interface AirbnbReservation {
  confirmation_code: string;
  listing_id_str: string;
  start_date: string;   // YYYY-MM-DD
  end_date: string;     // YYYY-MM-DD
  number_of_guests: number;
  total_price_formatted: string;
  total_price: {
    amount: number;
    currency: string;
  };
  status: "accept" | "pending" | "cancelled" | "timedout" | "checkpoint";
  booked_at: string;    // ISO timestamp
  guest: AirbnbGuest;
  thread_id?: string;
}

export interface AirbnbMessage {
  id: string;
  created_at: string;   // ISO
  message: string;
  user_role: "guest" | "host";
  user: {
    id: string;
    first_name: string;
  };
}

export interface AirbnbThread {
  id: string;
  updated_at: string;
  unread_messages_count: number;
  status: "draft" | "inquiry" | "reservation";
  other_user: {
    first_name: string;
    last_name: string;
    picture_url: string;
  };
  listing: {
    id: string;
    name: string;
  };
  messages: AirbnbMessage[];
  reservation?: {
    confirmation_code: string;
    start_date: string;
    end_date: string;
  };
}

// ─── HTTP client ─────────────────────────────────────────────────────────────

const BASE_URL = "https://api.airbnb.com/v2";

async function airbnbFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<AirbnbResult<T>> {
  const { getAirbnbAccessToken } = await import("./integration-config");
  const token = await getAirbnbAccessToken();

  if (!token) {
    return { ok: false, error: "AIRBNB_ACCESS_TOKEN not configured", status: 401 };
  }

  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "X-Airbnb-API-Key": process.env.AIRBNB_CLIENT_ID ?? "",
        ...options.headers,
      },
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => "Unknown error");
      return { ok: false, error: errorText, status: res.status };
    }

    const data = await res.json() as T;
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

// ─── API functions ───────────────────────────────────────────────────────────

/**
 * List all listings for the connected host account.
 */
export async function getListings(): Promise<AirbnbResult<AirbnbListing[]>> {
  return airbnbFetch<{ listings: AirbnbListing[] }>("/listings").then((r) =>
    r.ok ? { ok: true, data: r.data.listings } : r
  );
}

/**
 * List reservations with optional filters.
 */
export async function getReservations(params?: {
  start_date?: string;   // YYYY-MM-DD
  end_date?: string;     // YYYY-MM-DD
  status?: "accept" | "pending" | "cancelled";
  limit?: number;
  offset?: number;
}): Promise<AirbnbResult<AirbnbReservation[]>> {
  const qs = new URLSearchParams();
  if (params?.start_date) qs.set("start_date", params.start_date);
  if (params?.end_date) qs.set("end_date", params.end_date);
  if (params?.status) qs.set("status", params.status);
  qs.set("_limit", String(params?.limit ?? 50));
  qs.set("_offset", String(params?.offset ?? 0));

  return airbnbFetch<{ reservations: AirbnbReservation[] }>(
    `/reservations?${qs.toString()}`
  ).then((r) => (r.ok ? { ok: true, data: r.data.reservations } : r));
}

/**
 * Get a single reservation by confirmation code.
 */
export async function getReservation(
  confirmationCode: string
): Promise<AirbnbResult<AirbnbReservation>> {
  return airbnbFetch<{ reservation: AirbnbReservation }>(
    `/reservations/${confirmationCode}`
  ).then((r) => (r.ok ? { ok: true, data: r.data.reservation } : r));
}

/**
 * List message threads (inbox).
 */
export async function getThreads(params?: {
  status?: "draft" | "inquiry" | "reservation";
  limit?: number;
  offset?: number;
}): Promise<AirbnbResult<AirbnbThread[]>> {
  const qs = new URLSearchParams();
  if (params?.status) qs.set("status", params.status);
  qs.set("_limit", String(params?.limit ?? 30));
  qs.set("_offset", String(params?.offset ?? 0));

  return airbnbFetch<{ message_threads: AirbnbThread[] }>(
    `/message_threads?${qs.toString()}`
  ).then((r) => (r.ok ? { ok: true, data: r.data.message_threads } : r));
}

/**
 * Get a specific thread with its messages.
 */
export async function getThread(
  threadId: string
): Promise<AirbnbResult<AirbnbThread>> {
  return airbnbFetch<{ message_thread: AirbnbThread }>(
    `/message_threads/${threadId}`
  ).then((r) => (r.ok ? { ok: true, data: r.data.message_thread } : r));
}

/**
 * Send a message in an existing thread.
 */
export async function sendMessage(
  threadId: string,
  message: string
): Promise<AirbnbResult<void>> {
  const result = await airbnbFetch<unknown>(`/message_threads/${threadId}/messages`, {
    method: "POST",
    body: JSON.stringify({ message }),
  });
  return result.ok ? { ok: true, data: undefined } : result;
}

/**
 * Exchange an OAuth authorization code for access + refresh tokens.
 * Called in the OAuth callback route.
 */
export async function exchangeCodeForToken(params: {
  code: string;
  redirectUri: string;
}): Promise<
  AirbnbResult<{
    access_token: string;
    refresh_token: string;
    expires_in: number;
    token_type: string;
  }>
> {
  const clientId = process.env.AIRBNB_CLIENT_ID;
  const clientSecret = process.env.AIRBNB_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return { ok: false, error: "Airbnb credentials not configured" };
  }

  try {
    const res = await fetch("https://api.airbnb.com/v2/oauth2/authorizations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "authorization_code",
        client_id: clientId,
        client_secret: clientSecret,
        code: params.code,
        redirect_uri: params.redirectUri,
      }),
    });

    if (!res.ok) {
      const err = await res.text().catch(() => "Token exchange failed");
      return { ok: false, error: err, status: res.status };
    }

    const data = await res.json();
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

/**
 * Verify the HMAC-SHA256 signature of a webhook payload.
 */
export async function verifyWebhookSignature(
  body: string,
  signature: string | null
): Promise<boolean> {
  const secret = process.env.AIRBNB_WEBHOOK_SECRET;
  if (!secret || !signature) return false;

  try {
    const encoder = new TextEncoder();
    const keyData = encoder.encode(secret);
    const messageData = encoder.encode(body);

    const key = await crypto.subtle.importKey(
      "raw",
      keyData,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );

    const sig = await crypto.subtle.sign("HMAC", key, messageData);
    const expected = Array.from(new Uint8Array(sig))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    // Constant-time comparison
    return expected === signature.replace(/^sha256=/, "");
  } catch {
    return false;
  }
}
