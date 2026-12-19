import { WhatsAppSimulado } from "./simulado";
import type { ProvedorWhatsApp } from "./tipos";
import { ZApi, configZApiDoAmbiente } from "./zapi";

export * from "./tipos";

/**
 * Envio real só com WHATSAPP_ENVIO_REAL=true E credenciais da Z-API.
 * Sem isso, toda mensagem aprovada é registrada como "envio simulado":
 * o fluxo inteiro roda, nada chega ao hóspede.
 */
export function criarWhatsApp(env: Record<string, string | undefined> = process.env): ProvedorWhatsApp {
  if (env.WHATSAPP_ENVIO_REAL !== "true") return new WhatsAppSimulado();
  return new ZApi(configZApiDoAmbiente(env));
}
