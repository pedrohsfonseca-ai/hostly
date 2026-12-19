import type {
  ChannelManager,
  ImovelNoProvedor,
  MensagemExterna,
  ReservaExterna,
  TarifaDiaria,
} from "./tipos";

/**
 * Channel manager em memória, para testes e para rodar o QG sem nenhuma
 * credencial. Guarda o que foi "enviado" e "publicado" para inspeção.
 */
export class ChannelManagerSimulado implements ChannelManager {
  readonly nome = "simulado" as const;
  readonly capacidades = { lerReservas: true, lerMensagens: true, enviarMensagens: true, publicarTarifas: true };

  readonly reservas = new Map<string, ReservaExterna[]>();
  readonly mensagens = new Map<string, MensagemExterna[]>();
  readonly enviadas: { imovelId: string; reservaIdExterno: string; texto: string }[] = [];
  readonly tarifasPublicadas = new Map<string, TarifaDiaria[]>();
  private seq = 0;

  definirReservas(imovelId: string, reservas: ReservaExterna[]) {
    this.reservas.set(imovelId, reservas);
  }

  async listarReservas(imovel: ImovelNoProvedor) {
    return [...(this.reservas.get(imovel.imovelId) ?? [])];
  }

  async listarMensagens(imovel: ImovelNoProvedor, desde: string) {
    return (this.mensagens.get(imovel.imovelId) ?? []).filter((m) => m.enviadaEm >= desde);
  }

  async enviarMensagem(imovel: ImovelNoProvedor, reservaIdExterno: string, texto: string) {
    this.enviadas.push({ imovelId: imovel.imovelId, reservaIdExterno, texto });
    return { idExterno: `sim-${++this.seq}` };
  }

  async publicarTarifas(imovel: ImovelNoProvedor, tarifas: TarifaDiaria[]) {
    const atuais = new Map((this.tarifasPublicadas.get(imovel.imovelId) ?? []).map((t) => [t.data, t]));
    for (const t of tarifas) atuais.set(t.data, t);
    this.tarifasPublicadas.set(imovel.imovelId, [...atuais.values()].sort((a, b) => a.data.localeCompare(b.data)));
    return { publicadas: tarifas.length };
  }
}
