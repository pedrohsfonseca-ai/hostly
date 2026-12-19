import { ICalChannelManager } from "./ical";
import { ChannelManagerSimulado } from "./simulado";
import { StaysChannelManager, configStaysDoAmbiente } from "./stays";
import type { ChannelManager, NomeProvedor } from "./tipos";

export * from "./tipos";

/**
 * Escolhe o conector pela variável CHANNEL_MANAGER (ical | simulado | stays).
 * Padrão: ical, a fonte real de hoje. Trocar para a Stays exige só
 * CHANNEL_MANAGER=stays e as três credenciais STAYS_*.
 */
export function criarChannelManager(env: Record<string, string | undefined> = process.env): ChannelManager {
  const nome = (env.CHANNEL_MANAGER ?? "ical") as NomeProvedor;
  switch (nome) {
    case "ical":
      return new ICalChannelManager();
    case "simulado":
      return new ChannelManagerSimulado();
    case "stays":
      return new StaysChannelManager(configStaysDoAmbiente(env));
    default:
      throw new Error(`CHANNEL_MANAGER desconhecido: ${nome}. Use ical, simulado ou stays.`);
  }
}
