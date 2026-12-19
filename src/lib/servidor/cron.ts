import "server-only";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Guarda das rotas de cron. A Vercel envia `Authorization: Bearer $CRON_SECRET`
 * em toda chamada agendada; sem o segredo configurado a rota fica desligada.
 */
export function exigirCron(req: NextRequest): NextResponse | null {
  const segredo = process.env.CRON_SECRET;
  if (!segredo) {
    return NextResponse.json({ error: "CRON_SECRET não configurado" }, { status: 503 });
  }
  if (req.headers.get("authorization") !== `Bearer ${segredo}`) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  return null;
}
