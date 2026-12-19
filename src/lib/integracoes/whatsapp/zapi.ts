/**
 * Z-API (https://developer.z-api.io). API não oficial: risco de bloqueio do
 * número, migrar para a API oficial da Meta quando o volume crescer.
 *
 * Envio:   POST https://api.z-api.io/instances/{instancia}/token/{token}/send-text
 *          header Client-Token: {token de segurança da conta}
 *          body { phone, message }  →  { zaapId, messageId, id }
 * Webhook "ao receber": { type: "ReceivedCallback", phone, fromMe, isGroup,
 *          messageId, momment (ms), senderName, text: { message } }
 */
import { ProvedorNaoConfiguradoWhatsApp } from "./erros";
import type { MensagemRecebida, ProvedorWhatsApp } from "./tipos";

export interface ConfigZApi {
  instancia: string;
  token: string;
  clientToken: string;
}

export function configZApiDoAmbiente(env: Record<string, string | undefined> = process.env): ConfigZApi {
  const faltando = ["ZAPI_INSTANCIA", "ZAPI_TOKEN", "ZAPI_CLIENT_TOKEN"].filter((k) => !env[k]);
  if (faltando.length) throw new ProvedorNaoConfiguradoWhatsApp(faltando);
  return { instancia: env.ZAPI_INSTANCIA!, token: env.ZAPI_TOKEN!, clientToken: env.ZAPI_CLIENT_TOKEN! };
}

export class ZApi implements ProvedorWhatsApp {
  readonly nome = "zapi" as const;
  readonly real = true;
  constructor(private readonly config: ConfigZApi, private readonly http: typeof fetch = fetch) {}

  async enviarTexto(telefone: string, texto: string) {
    const url = `https://api.z-api.io/instances/${this.config.instancia}/token/${this.config.token}/send-text`;
    const res = await this.http(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Client-Token": this.config.clientToken },
      body: JSON.stringify({ phone: telefone.replace(/\D/g, ""), message: texto }),
    });
    if (!res.ok) throw new Error(`Z-API respondeu HTTP ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
    const corpo = (await res.json()) as { messageId?: string; id?: string; zaapId?: string };
    return { idExterno: corpo.messageId ?? corpo.id ?? corpo.zaapId ?? "" };
  }
}

/** Lê o payload do webhook da Z-API. Devolve null para o que não é texto recebido de pessoa. */
export function lerWebhookZApi(payload: unknown): MensagemRecebida | null {
  if (!payload || typeof payload !== "object") return null;
  const p = payload as Record<string, unknown>;
  if (p.type !== "ReceivedCallback" || p.fromMe === true || p.isGroup === true || p.isNewsletter === true || p.broadcast === true) return null;
  const texto = (p.text as { message?: unknown } | undefined)?.message;
  if (typeof texto !== "string" || !texto.trim()) return null;
  const telefone = String(p.phone ?? "").replace(/\D/g, "");
  if (!telefone || typeof p.messageId !== "string") return null;
  const momento = typeof p.momment === "number" ? p.momment : Date.now();
  return {
    idExterno: p.messageId,
    telefone,
    nome: typeof p.senderName === "string" ? p.senderName : typeof p.chatName === "string" ? p.chatName : null,
    texto: texto.trim(),
    recebidaEm: new Date(momento).toISOString(),
  };
}
