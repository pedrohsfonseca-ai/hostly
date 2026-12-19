/**
 * Limpeza nasce da reserva: cada saída de hóspede gera uma limpeza com a
 * janela entre o check-out e o próximo check-in. Reserva alterada atualiza a
 * janela; reserva cancelada cancela a limpeza que ainda não começou.
 */
import { instanteLocal, somarDias } from "@/lib/dominio/datas";

export interface ReservaParaLimpeza {
  id: string;
  checkin: string;
  checkout: string;
  status: string;
  tipo: "reserva" | "bloqueio";
}

export interface LimpezaPlanejada {
  reservaSaidaId: string;
  reservaEntradaId: string | null;
  data: string;
  janelaInicio: string; // ISO
  janelaFim: string; // ISO
  /** Janela menor que 5 horas: precisa de diarista confirmada cedo. */
  apertada: boolean;
}

export interface LimpezaExistente {
  id: string;
  reservaSaidaId: string | null;
  data: string;
  janelaInicio: string;
  janelaFim: string;
  status: string;
  reservaEntradaId: string | null;
}

const HORAS_APERTADA = 5;
const ESTADOS_INTOCAVEIS = new Set(["em_andamento", "em_qa", "aprovada", "cancelada"]);

export function planejarLimpezas(args: {
  reservas: ReservaParaLimpeza[];
  checkinHora: string;
  checkoutHora: string;
  hoje: string;
}): LimpezaPlanejada[] {
  const ativas = args.reservas
    .filter((r) => r.tipo === "reserva" && r.status !== "cancelada")
    .sort((a, b) => a.checkin.localeCompare(b.checkin));
  const planejadas: LimpezaPlanejada[] = [];
  for (const r of ativas) {
    if (r.checkout < args.hoje) continue;
    const proxima = ativas.find((p) => p.id !== r.id && p.checkin >= r.checkout) ?? null;
    const inicio = instanteLocal(r.checkout, args.checkoutHora);
    // Sem próxima reserva: janela vai até o fim da tarde do dia seguinte.
    const fim = proxima ? instanteLocal(proxima.checkin, args.checkinHora) : instanteLocal(somarDias(r.checkout, 1), "18:00");
    const fimValido = fim > inicio ? fim : new Date(Date.parse(inicio) + 3600_000).toISOString();
    planejadas.push({
      reservaSaidaId: r.id,
      reservaEntradaId: proxima?.id ?? null,
      data: r.checkout,
      janelaInicio: inicio,
      janelaFim: fimValido,
      apertada: Date.parse(fimValido) - Date.parse(inicio) < HORAS_APERTADA * 3600_000,
    });
  }
  return planejadas;
}

export interface PlanoLimpezas {
  criar: LimpezaPlanejada[];
  atualizar: { id: string; planejada: LimpezaPlanejada }[];
  cancelar: LimpezaExistente[];
}

export function reconciliarLimpezas(planejadas: LimpezaPlanejada[], existentes: LimpezaExistente[]): PlanoLimpezas {
  const porSaida = new Map(existentes.filter((e) => e.reservaSaidaId).map((e) => [e.reservaSaidaId!, e]));
  const plano: PlanoLimpezas = { criar: [], atualizar: [], cancelar: [] };
  const vistas = new Set<string>();
  for (const p of planejadas) {
    vistas.add(p.reservaSaidaId);
    const e = porSaida.get(p.reservaSaidaId);
    if (!e) {
      plano.criar.push(p);
      continue;
    }
    if (ESTADOS_INTOCAVEIS.has(e.status)) continue;
    const mudou = e.data !== p.data || e.janelaInicio !== p.janelaInicio || e.janelaFim !== p.janelaFim || e.reservaEntradaId !== p.reservaEntradaId;
    if (mudou) plano.atualizar.push({ id: e.id, planejada: p });
  }
  for (const e of existentes) {
    if (e.reservaSaidaId && !vistas.has(e.reservaSaidaId) && !ESTADOS_INTOCAVEIS.has(e.status)) plano.cancelar.push(e);
  }
  return plano;
}
