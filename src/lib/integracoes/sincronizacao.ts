/**
 * Sincronização de reservas: provedor (channel manager) para a base única.
 *
 * O plano é puro e testado; a execução recebe um repositório, para que a
 * mesma lógica rode contra o Supabase em produção e contra memória nos testes.
 */
import type { NovoEvento } from "@/lib/dominio/eventos";
import type { ChannelManager, ImovelNoProvedor, NomeProvedor, ReservaExterna } from "./channel-manager/tipos";

export type OrigemReserva = "ical" | "channel_manager" | "simulado";

export interface ReservaLocal {
  id: string;
  idExterno: string;
  checkin: string;
  checkout: string;
  status: string;
  tipo: "reserva" | "bloqueio";
  hospede: string;
  valor: number;
}

export interface MudancaReserva {
  id: string;
  mudancas: Partial<Pick<ReservaLocal, "checkin" | "checkout" | "status" | "tipo" | "hospede" | "valor">>;
  externa: ReservaExterna;
}

export interface PlanoSincronizacao {
  criar: ReservaExterna[];
  atualizar: MudancaReserva[];
  cancelar: ReservaLocal[];
}

export function origemDoProvedor(nome: NomeProvedor): OrigemReserva {
  return nome === "ical" ? "ical" : nome === "simulado" ? "simulado" : "channel_manager";
}

export function nomeExibicao(r: ReservaExterna): string {
  if (r.tipo === "bloqueio") return "Indisponível (bloqueado)";
  return r.hospedeNome ?? `Hóspede ${r.canal}`;
}

/**
 * @param sumicoCancela no iCal, uma reserva cancelada some do feed. Quando
 *   true, reservas futuras que sumiram são canceladas. Reservas que já
 *   terminaram nunca são tocadas (o feed só mostra o futuro).
 */
export function planejarSincronizacao(args: {
  externas: ReservaExterna[];
  existentes: ReservaLocal[];
  hoje: string;
  sumicoCancela: boolean;
}): PlanoSincronizacao {
  const { externas, existentes, hoje, sumicoCancela } = args;
  const porId = new Map(existentes.map((r) => [r.idExterno, r]));
  const vistos = new Set<string>();
  const plano: PlanoSincronizacao = { criar: [], atualizar: [], cancelar: [] };

  for (const ext of externas) {
    if (vistos.has(ext.idExterno)) continue;
    vistos.add(ext.idExterno);
    const local = porId.get(ext.idExterno);
    if (!local) {
      if (ext.status !== "cancelada") plano.criar.push(ext);
      continue;
    }
    const mudancas: MudancaReserva["mudancas"] = {};
    if (local.checkin !== ext.checkin) mudancas.checkin = ext.checkin;
    if (local.checkout !== ext.checkout) mudancas.checkout = ext.checkout;
    if (local.tipo !== ext.tipo) mudancas.tipo = ext.tipo;
    if (ext.status === "cancelada" && local.status !== "cancelada") mudancas.status = "cancelada";
    if (ext.status === "confirmada" && local.status === "cancelada") mudancas.status = "confirmada";
    // Só sobrescreve nome e valor quando o provedor de fato os informa.
    if (ext.hospedeNome && local.hospede !== ext.hospedeNome) mudancas.hospede = ext.hospedeNome;
    if (ext.valorTotal != null && Number(local.valor) !== ext.valorTotal) mudancas.valor = ext.valorTotal;
    if (Object.keys(mudancas).length) plano.atualizar.push({ id: local.id, mudancas, externa: ext });
  }

  if (sumicoCancela) {
    for (const local of existentes) {
      if (!vistos.has(local.idExterno) && local.status !== "cancelada" && local.checkout >= hoje) {
        plano.cancelar.push(local);
      }
    }
  }
  return plano;
}

export interface RepositorioSincronizacao {
  reservasDoImovel(imovelId: string, origem: OrigemReserva): Promise<ReservaLocal[]>;
  criarReserva(imovelId: string, origem: OrigemReserva, r: ReservaExterna): Promise<string>;
  atualizarReserva(id: string, mudancas: MudancaReserva["mudancas"], r: ReservaExterna): Promise<void>;
  cancelarReserva(id: string): Promise<void>;
  registrarEvento(e: NovoEvento): Promise<void>;
}

export interface ResultadoSincronizacao {
  imovelId: string;
  provedor: NomeProvedor;
  criadas: string[];
  atualizadas: string[];
  canceladas: string[];
}

export async function sincronizarImovel(args: {
  imovel: ImovelNoProvedor;
  provedor: ChannelManager;
  repo: RepositorioSincronizacao;
  hoje: string;
}): Promise<ResultadoSincronizacao> {
  const { imovel, provedor, repo, hoje } = args;
  const origem = origemDoProvedor(provedor.nome);
  const [externas, existentes] = await Promise.all([
    provedor.listarReservas(imovel),
    repo.reservasDoImovel(imovel.imovelId, origem),
  ]);
  const plano = planejarSincronizacao({ externas, existentes, hoje, sumicoCancela: provedor.nome === "ical" });
  const resultado: ResultadoSincronizacao = { imovelId: imovel.imovelId, provedor: provedor.nome, criadas: [], atualizadas: [], canceladas: [] };

  for (const r of plano.criar) {
    const id = await repo.criarReserva(imovel.imovelId, origem, r);
    resultado.criadas.push(id);
    await repo.registrarEvento({
      entidade: "reserva", entidadeId: id, tipo: "reserva.criada", autorTipo: "sistema",
      autor: provedor.nome, fonte: `${provedor.nome}:${r.idExterno}`,
      dados: { checkin: r.checkin, checkout: r.checkout, canal: r.canal, tipo: r.tipo },
    });
  }
  for (const m of plano.atualizar) {
    await repo.atualizarReserva(m.id, m.mudancas, m.externa);
    resultado.atualizadas.push(m.id);
    await repo.registrarEvento({
      entidade: "reserva", entidadeId: m.id,
      tipo: m.mudancas.status === "cancelada" ? "reserva.cancelada" : "reserva.alterada",
      autorTipo: "sistema", autor: provedor.nome, fonte: `${provedor.nome}:${m.externa.idExterno}`,
      dados: { mudancas: m.mudancas },
    });
  }
  for (const c of plano.cancelar) {
    await repo.cancelarReserva(c.id);
    resultado.canceladas.push(c.id);
    await repo.registrarEvento({
      entidade: "reserva", entidadeId: c.id, tipo: "reserva.cancelada", autorTipo: "sistema",
      autor: provedor.nome, motivo: "Sumiu do calendário do provedor", fonte: `${provedor.nome}:${c.idExterno}`,
    });
  }
  return resultado;
}
