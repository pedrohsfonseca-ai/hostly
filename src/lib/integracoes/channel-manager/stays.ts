/**
 * Conector da Stays (https://stays.net/external-api/), pronto para receber
 * as credenciais. Autenticação Basic com client_id:client_secret fornecidos
 * pelo suporte da Stays.
 *
 * Confirmado na documentação pública (dez/2026):
 *   GET   /external/v1/booking/reservations?from&to&dateType&listingId&skip&limit
 *   GET   /external/v1/booking/clients/{clientId}
 *   PATCH /external/v1/calendar/listing/{listingId}/prices  { from, to, prices: [{ minStay, _f_val }] }
 *
 * Não confirmado: API de mensagens de OTA. Até a Stays confirmar, o envio
 * pelo inbox do Airbnb/Booking fica marcado como não suportado e o
 * atendimento usa WhatsApp. Ao contratar, validar com o suporte antes de
 * ligar o envio real.
 */
import {
  OperacaoNaoSuportada,
  ProvedorNaoConfigurado,
  type Canal,
  type ChannelManager,
  type ImovelNoProvedor,
  type ReservaExterna,
  type TarifaDiaria,
} from "./tipos";

export interface ConfigStays {
  baseUrl: string; // ex.: https://suaconta.stays.net
  clientId: string;
  clientSecret: string;
}

type Http = (url: string, init: RequestInit) => Promise<Response>;

/** Formato mínimo que usamos da reserva da Stays. */
export interface ReservaStays {
  _id: string;
  id?: string;
  type?: string; // booked | reserved | canceled | blocked | maintenance ...
  checkInDate: string;
  checkOutDate: string;
  _idlisting?: string;
  _idclient?: string;
  price?: { _f_total?: number };
  partner?: { name?: string };
  partnerCode?: string;
  guests?: { adults?: number; children?: number };
}

export interface ClienteStays {
  name?: string;
  fName?: string;
  lName?: string;
  email?: string;
  phones?: { iso?: string; num?: string }[];
}

function canalDoParceiro(nome?: string): Canal {
  if (!nome) return "Direto";
  if (/airbnb/i.test(nome)) return "Airbnb";
  if (/booking/i.test(nome)) return "Booking";
  return "Direto";
}

export function mapearReservaStays(r: ReservaStays, cliente?: ClienteStays | null): ReservaExterna {
  const tipo = (r.type ?? "").toLowerCase();
  const bloqueio = tipo === "blocked" || tipo === "maintenance";
  const telefone = cliente?.phones?.map((p) => p.iso ?? p.num).find(Boolean) ?? null;
  const nome = cliente?.name ?? ([cliente?.fName, cliente?.lName].filter(Boolean).join(" ") || null);
  const adultos = r.guests?.adults ?? 0;
  const criancas = r.guests?.children ?? 0;
  return {
    idExterno: r._id,
    checkin: r.checkInDate.slice(0, 10),
    checkout: r.checkOutDate.slice(0, 10),
    tipo: bloqueio ? "bloqueio" : "reserva",
    status: tipo === "canceled" || tipo === "cancelled" ? "cancelada" : "confirmada",
    canal: canalDoParceiro(r.partner?.name),
    hospedeNome: bloqueio ? null : nome,
    hospedeTelefone: bloqueio ? null : telefone,
    hospedeEmail: bloqueio ? null : cliente?.email ?? null,
    valorTotal: r.price?._f_total ?? null,
    codigoConfirmacao: r.partnerCode ?? r.id ?? null,
    numHospedes: adultos + criancas || null,
  };
}

/** Agrupa datas consecutivas com mesmo preço e estadia mínima em faixas. */
export function agruparTarifasEmFaixas(tarifas: TarifaDiaria[]) {
  const ordenadas = [...tarifas].sort((a, b) => a.data.localeCompare(b.data));
  const faixas: { from: string; to: string; preco: number; minimoNoites: number }[] = [];
  for (const t of ordenadas) {
    const ultima = faixas[faixas.length - 1];
    const seguinte = ultima && diaSeguinte(ultima.to) === t.data;
    if (ultima && seguinte && ultima.preco === t.preco && ultima.minimoNoites === t.minimoNoites) {
      ultima.to = t.data;
    } else {
      faixas.push({ from: t.data, to: t.data, preco: t.preco, minimoNoites: t.minimoNoites });
    }
  }
  return faixas;
}

function diaSeguinte(data: string): string {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function somarDias(base: Date, dias: number) {
  const d = new Date(base);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function configStaysDoAmbiente(env: Record<string, string | undefined> = process.env): ConfigStays {
  const faltando = ["STAYS_BASE_URL", "STAYS_CLIENT_ID", "STAYS_CLIENT_SECRET"].filter((k) => !env[k]);
  if (faltando.length) throw new ProvedorNaoConfigurado("stays", faltando);
  return { baseUrl: env.STAYS_BASE_URL!.replace(/\/$/, ""), clientId: env.STAYS_CLIENT_ID!, clientSecret: env.STAYS_CLIENT_SECRET! };
}

export class StaysChannelManager implements ChannelManager {
  readonly nome = "stays" as const;
  readonly capacidades = { lerReservas: true, lerMensagens: false, enviarMensagens: false, publicarTarifas: true };

  constructor(
    private readonly config: ConfigStays,
    private readonly http: Http = fetch,
    private readonly agora: () => Date = () => new Date(),
  ) {}

  private async chamar<T>(caminho: string, init: RequestInit = {}): Promise<T> {
    const auth = Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString("base64");
    const res = await this.http(`${this.config.baseUrl}/external/v1${caminho}`, {
      ...init,
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
    });
    if (!res.ok) {
      const corpo = await res.text().catch(() => "");
      throw new Error(`Stays ${init.method ?? "GET"} ${caminho} respondeu HTTP ${res.status}: ${corpo.slice(0, 200)}`);
    }
    return (await res.json()) as T;
  }

  async listarReservas(imovel: ImovelNoProvedor): Promise<ReservaExterna[]> {
    if (!imovel.idNoProvedor) return [];
    const hoje = this.agora();
    const params = new URLSearchParams({
      from: somarDias(hoje, -30),
      to: somarDias(hoje, 365),
      dateType: "arrival",
      listingId: imovel.idNoProvedor,
      limit: "20",
    });
    const todas: ReservaStays[] = [];
    for (let skip = 0; skip < 2000; skip += 20) {
      params.set("skip", String(skip));
      const pagina = await this.chamar<ReservaStays[]>(`/booking/reservations?${params}`);
      todas.push(...pagina);
      if (pagina.length < 20) break;
    }
    const clientes = new Map<string, ClienteStays | null>();
    for (const r of todas) {
      if (r._idclient && !clientes.has(r._idclient)) {
        clientes.set(r._idclient, await this.chamar<ClienteStays>(`/booking/clients/${r._idclient}`).catch(() => null));
      }
    }
    return todas.map((r) => mapearReservaStays(r, r._idclient ? clientes.get(r._idclient) : null));
  }

  async listarMensagens(): Promise<never> {
    throw new OperacaoNaoSuportada(this.nome, "lerMensagens");
  }

  async enviarMensagem(): Promise<never> {
    throw new OperacaoNaoSuportada(this.nome, "enviarMensagens");
  }

  async publicarTarifas(imovel: ImovelNoProvedor, tarifas: TarifaDiaria[]) {
    if (!imovel.idNoProvedor) throw new Error(`Imóvel ${imovel.imovelId} sem channel_manager_id.`);
    for (const f of agruparTarifasEmFaixas(tarifas)) {
      await this.chamar(`/calendar/listing/${imovel.idNoProvedor}/prices`, {
        method: "PATCH",
        body: JSON.stringify({ from: f.from, to: f.to, prices: [{ minStay: f.minimoNoites, _f_val: f.preco }] }),
      });
    }
    return { publicadas: tarifas.length };
  }
}
