import { canalDoICal, eventosParaReservas, lerEventosICal } from "./ical-parser";
import {
  OperacaoNaoSuportada,
  type ChannelManager,
  type ImovelNoProvedor,
  type ReservaExterna,
} from "./tipos";

type Buscar = (url: string) => Promise<string>;

const buscarPadrao: Buscar = async (url) => {
  const res = await fetch(url, { headers: { "User-Agent": "Yield/1.0 (sincronizacao de calendario)" }, cache: "no-store" });
  if (!res.ok) throw new Error(`iCal respondeu HTTP ${res.status}`);
  return res.text();
};

/**
 * A fonte real de hoje: o link de exportação de calendário do Airbnb e da
 * Booking. Só lê reservas. Não traz valor, telefone nem mensagens, e uma
 * reserva cancelada simplesmente some do feed.
 */
export class ICalChannelManager implements ChannelManager {
  readonly nome = "ical" as const;
  readonly capacidades = { lerReservas: true, lerMensagens: false, enviarMensagens: false, publicarTarifas: false };

  constructor(private readonly buscar: Buscar = buscarPadrao) {}

  async listarReservas(imovel: ImovelNoProvedor): Promise<ReservaExterna[]> {
    if (!imovel.icalUrl) return [];
    const texto = await this.buscar(imovel.icalUrl);
    return eventosParaReservas(lerEventosICal(texto), canalDoICal(imovel.icalUrl));
  }

  async listarMensagens(): Promise<never> {
    throw new OperacaoNaoSuportada(this.nome, "lerMensagens");
  }

  async enviarMensagem(): Promise<never> {
    throw new OperacaoNaoSuportada(this.nome, "enviarMensagens");
  }

  async publicarTarifas(): Promise<never> {
    throw new OperacaoNaoSuportada(this.nome, "publicarTarifas");
  }
}
