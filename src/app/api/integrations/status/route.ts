/**
 * GET /api/integrations/status
 * Returns the current connection status for all platforms.
 * Client components fetch this to know what's connected without
 * ever reading process.env directly.
 */

import { NextResponse } from "next/server";
import type { PlatformIntegration } from "@/lib/integration-config";
import {
  isAirbnbConnected,
  isBookingConnected,
} from "@/lib/integration-config";

// Mock sync log entries for the prototype
const mockSyncLogs = [
  {
    id: "sl1",
    platform: "airbnb" as const,
    timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    type: "reservations" as const,
    result: "success" as const,
    count: 3,
    message: "3 reservas sincronizadas",
  },
  {
    id: "sl2",
    platform: "airbnb" as const,
    timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    type: "messages" as const,
    result: "success" as const,
    count: 7,
    message: "7 mensagens sincronizadas",
  },
  {
    id: "sl3",
    platform: "booking" as const,
    timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    type: "reservations" as const,
    result: "success" as const,
    count: 1,
    message: "1 reserva sincronizada",
  },
  {
    id: "sl4",
    platform: "airbnb" as const,
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    type: "full" as const,
    result: "success" as const,
    count: 12,
    message: "Sincronização completa",
  },
  {
    id: "sl5",
    platform: "booking" as const,
    timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    type: "messages" as const,
    result: "partial" as const,
    count: 2,
    message: "2 mensagens — 1 erro de rate limit",
  },
];

export async function GET() {
  const airbnbConnected = isAirbnbConnected();
  const bookingConnected = isBookingConnected();

  const platforms: PlatformIntegration[] = [
    {
      id: "airbnb",
      name: "Airbnb",
      logoColor: "var(--highlight)",
      logoColorSecondary: "var(--highlight)",
      status: airbnbConnected ? "connected" : "disconnected",
      lastSync: airbnbConnected
        ? new Date(Date.now() - 5 * 60 * 1000).toISOString()
        : null,
      listingCount: airbnbConnected ? 3 : null,
      reservationCount: airbnbConnected ? 18 : null,
      scopes: airbnbConnected
        ? ["vr-reservations-read", "messages-write", "listings-read"]
        : [],
      description:
        "Sincronize reservas, mensagens e disponibilidade do Airbnb em tempo real.",
    },
    {
      id: "booking",
      name: "Booking.com",
      logoColor: "var(--info)",
      logoColorSecondary: "var(--info)",
      status: bookingConnected ? "connected" : "disconnected",
      lastSync: bookingConnected
        ? new Date(Date.now() - 25 * 60 * 1000).toISOString()
        : null,
      listingCount: bookingConnected ? 2 : null,
      reservationCount: bookingConnected ? 7 : null,
      scopes: bookingConnected
        ? ["reservations.read", "messages.read_write", "properties.read"]
        : [],
      description:
        "Conecte sua conta Booking.com para sincronizar reservas e mensagens.",
    },
    {
      id: "direto",
      name: "Reserva Direta",
      logoColor: "var(--primary)",
      status: "connected", // Always "connected" — built-in channel
      lastSync: new Date().toISOString(),
      listingCount: 5,
      reservationCount: 4,
      scopes: ["all"],
      description:
        "Canal próprio — reservas e mensagens geridas diretamente no Valora.",
    },
  ];

  return NextResponse.json({ platforms, syncLogs: mockSyncLogs });
}
