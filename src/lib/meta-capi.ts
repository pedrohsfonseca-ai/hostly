import "server-only";

import { createHash } from "node:crypto";

/**
 * Envio server-side de eventos para a Conversions API do Meta.
 *
 * Por que existe: o Pixel do browser é bloqueado por extensões de anúncio e
 * pelas restrições de rastreamento do iOS, o que costuma custar 20-30% das
 * conversões. O envio pelo servidor não passa por esses filtros.
 *
 * O mesmo evento sai pelos dois caminhos com o MESMO `event_id`; o Meta usa
 * esse id para deduplicar e contar uma conversão só.
 */

const API_VERSION = "v21.0";

/** O Meta exige SHA-256 sobre o valor normalizado. */
function hash(value: string): string {
  return createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

/** Só dígitos, com código do país — é o formato que o Meta consegue casar. */
function normalizePhone(telefone: string): string {
  const digits = telefone.replace(/\D/g, "");
  if (!digits) return "";
  // números brasileiros digitados sem o 55 na frente
  return digits.length <= 11 ? `55${digits}` : digits;
}

export type CapiUserData = {
  email?: string;
  telefone?: string;
  nome?: string;
  clientIp?: string;
  userAgent?: string;
  /** cookies do Pixel: melhoram muito a taxa de correspondência */
  fbp?: string;
  fbc?: string;
};

/**
 * Não lança: falha de rastreamento nunca pode derrubar a captura do lead.
 * Retorna se deu certo para quem chamou decidir se loga.
 */
export async function sendCapiEvent(params: {
  eventName: string;
  eventId: string;
  eventSourceUrl?: string;
  user: CapiUserData;
  customData?: Record<string, unknown>;
}): Promise<{ ok: boolean; error?: string }> {
  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID;
  const token = process.env.META_CAPI_TOKEN;

  if (!pixelId || !token) {
    return { ok: false, error: "Pixel ID ou token da CAPI não configurados" };
  }

  const { user } = params;
  const userData: Record<string, unknown> = {};

  if (user.email) userData.em = [hash(user.email)];
  if (user.telefone) {
    const phone = normalizePhone(user.telefone);
    if (phone) userData.ph = [hash(phone)];
  }
  if (user.nome) {
    // o Meta espera primeiro e último nome em campos separados
    const partes = user.nome.trim().split(/\s+/);
    if (partes[0]) userData.fn = [hash(partes[0])];
    if (partes.length > 1) userData.ln = [hash(partes[partes.length - 1])];
  }
  if (user.clientIp) userData.client_ip_address = user.clientIp;
  if (user.userAgent) userData.client_user_agent = user.userAgent;
  if (user.fbp) userData.fbp = user.fbp;
  if (user.fbc) userData.fbc = user.fbc;

  const payload = {
    data: [
      {
        event_name: params.eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: params.eventId,
        event_source_url: params.eventSourceUrl,
        action_source: "website",
        user_data: userData,
        custom_data: params.customData,
      },
    ],
  };

  try {
    const res = await fetch(
      `https://graph.facebook.com/${API_VERSION}/${pixelId}/events?access_token=${encodeURIComponent(token)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        // o lead já está salvo; não vale segurar a resposta por causa disto
        signal: AbortSignal.timeout(4000),
      }
    );

    if (!res.ok) {
      const detalhe = await res.text().catch(() => "");
      return { ok: false, error: `Meta respondeu ${res.status}: ${detalhe.slice(0, 200)}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Falha na CAPI" };
  }
}
