/**
 * Camada de integração com o channel manager.
 *
 * "Construir o cérebro, alugar só a conexão": reservas, mensagens, preços e
 * decisões vivem no Supabase. O channel manager é a única peça alugada e fica
 * atrás desta interface. Trocar de fornecedor é escrever outro conector.
 */

export type Canal = "Airbnb" | "Booking" | "Direto";

export interface ReservaExterna {
  /** Identificador estável no provedor (UID do iCal, _id da Stays...). */
  idExterno: string;
  checkin: string; // AAAA-MM-DD
  checkout: string; // AAAA-MM-DD
  tipo: "reserva" | "bloqueio";
  status: "confirmada" | "cancelada";
  canal: Canal;
  hospedeNome: string | null;
  hospedeTelefone?: string | null;
  hospedeEmail?: string | null;
  valorTotal?: number | null;
  codigoConfirmacao?: string | null;
  numHospedes?: number | null;
}

export interface MensagemExterna {
  idExterno: string;
  reservaIdExterno: string;
  direcao: "entrada" | "saida";
  texto: string;
  enviadaEm: string; // ISO
  canal: Canal;
}

export interface TarifaDiaria {
  data: string; // AAAA-MM-DD
  preco: number;
  minimoNoites: number;
}

/** O que o conector precisa saber do imóvel para falar com o provedor. */
export interface ImovelNoProvedor {
  imovelId: string;
  idNoProvedor?: string | null;
  icalUrl?: string | null;
}

export interface Capacidades {
  lerReservas: boolean;
  lerMensagens: boolean;
  enviarMensagens: boolean;
  publicarTarifas: boolean;
}

export type NomeProvedor = "ical" | "simulado" | "stays";

export interface ChannelManager {
  readonly nome: NomeProvedor;
  readonly capacidades: Capacidades;
  listarReservas(imovel: ImovelNoProvedor): Promise<ReservaExterna[]>;
  listarMensagens(imovel: ImovelNoProvedor, desde: string): Promise<MensagemExterna[]>;
  enviarMensagem(imovel: ImovelNoProvedor, reservaIdExterno: string, texto: string): Promise<{ idExterno: string }>;
  publicarTarifas(imovel: ImovelNoProvedor, tarifas: TarifaDiaria[]): Promise<{ publicadas: number }>;
}

export class OperacaoNaoSuportada extends Error {
  constructor(provedor: NomeProvedor, operacao: keyof Capacidades) {
    super(`O provedor "${provedor}" não suporta a operação "${operacao}".`);
    this.name = "OperacaoNaoSuportada";
  }
}

export class ProvedorNaoConfigurado extends Error {
  constructor(provedor: NomeProvedor, faltando: string[]) {
    super(`Provedor "${provedor}" sem credenciais: defina ${faltando.join(", ")}.`);
    this.name = "ProvedorNaoConfigurado";
  }
}
