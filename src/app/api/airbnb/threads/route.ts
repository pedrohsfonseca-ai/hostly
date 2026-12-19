/**
 * GET /api/airbnb/threads
 * Returns message threads from Airbnb API (real) or mock data (prototype).
 * Used by the /admin/mensagens page.
 */

import { NextResponse } from "next/server";
import { exigirUtilizador } from "@/lib/supabase-server";
import { isAirbnbConnected } from "@/lib/integration-config";
import { getThreads } from "@/lib/airbnb-api";
import { conversas } from "@/lib/mock-data";

export async function GET() {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;

  if (!isAirbnbConnected()) {
    return NextResponse.json({ source: "mock", threads: conversas });
  }

  const result = await getThreads({ status: "reservation", limit: 50 });

  if (!result.ok) {
    console.error("[Threads] Airbnb API error:", result.error);
    return NextResponse.json({ source: "mock", threads: conversas });
  }

  const threads = result.data.map((t) => ({
    id:             t.id,
    hospede:        `${t.other_user.first_name} ${t.other_user.last_name}`,
    avatar:         t.other_user.first_name.slice(0, 2).toUpperCase(),
    imovel:         t.listing.name,
    plataforma:     "Airbnb" as const,
    status:         "ativa" as const,
    naoLidas:       t.unread_messages_count,
    ultimaMensagem: t.messages[0]?.message ?? "",
    ultimaHora:     t.updated_at
      ? new Date(t.updated_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
      : "",
    checkin:        t.reservation?.start_date ?? "",
    checkout:       t.reservation?.end_date ?? "",
    reservaId:      t.reservation?.confirmation_code,
    mensagens:      t.messages.map((m) => ({
      id:    m.id,
      autor: m.user_role === "host" ? ("host" as const) : ("hospede" as const),
      texto: m.message,
      hora:  new Date(m.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      lida:  true,
    })),
  }));

  return NextResponse.json({ source: "airbnb", threads });
}
