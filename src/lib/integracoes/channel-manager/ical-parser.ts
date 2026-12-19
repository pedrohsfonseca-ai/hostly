/**
 * Parser de iCal (RFC 5545) para o que os calendários do Airbnb e da
 * Booking exportam. Sem dependências: só VEVENT com UID, DTSTART, DTEND,
 * SUMMARY e DESCRIPTION.
 */
import type { Canal, ReservaExterna } from "./tipos";

export interface EventoICal {
  uid: string;
  inicio: string; // AAAA-MM-DD
  fim: string; // AAAA-MM-DD
  resumo: string;
  descricao: string;
}

function desdobrar(texto: string): string {
  // Linhas longas são dobradas com quebra + espaço (RFC 5545 §3.1).
  return texto.replace(/\r?\n[ \t]/g, "");
}

function paraData(valor: string): string {
  const s = valor.trim().slice(0, 8);
  return /^\d{8}$/.test(s) ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : valor.trim();
}

export function lerEventosICal(texto: string): EventoICal[] {
  const blocos = desdobrar(texto).split("BEGIN:VEVENT").slice(1);
  const eventos: EventoICal[] = [];
  for (const bruto of blocos) {
    const bloco = bruto.split("END:VEVENT")[0];
    const campo = (chave: string) => {
      const m = bloco.match(new RegExp(`^${chave}(?:;[^:\\r\\n]*)?:(.*)$`, "m"));
      return m ? m[1].trim().replace(/\\n/g, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";") : "";
    };
    const uid = campo("UID");
    const inicio = campo("DTSTART");
    const fim = campo("DTEND");
    if (!uid || !inicio || !fim) continue;
    eventos.push({ uid, inicio: paraData(inicio), fim: paraData(fim), resumo: campo("SUMMARY"), descricao: campo("DESCRIPTION") });
  }
  return eventos;
}

const BLOQUEIO = /not available|indispon[íi]vel|bloquead|blocked|closed/i;
const GENERICO = /^(reserved|reservado|reserva|airbnb \(not available\))$/i;

export function canalDoICal(url: string | null | undefined): Canal {
  if (!url) return "Direto";
  if (/airbnb\./i.test(url)) return "Airbnb";
  if (/booking\.com/i.test(url)) return "Booking";
  return "Direto";
}

/** Converte eventos do iCal em reservas. Eventos com fim <= início são descartados. */
export function eventosParaReservas(eventos: EventoICal[], canal: Canal): ReservaExterna[] {
  return eventos
    .filter((e) => e.fim > e.inicio)
    .map((e) => {
      const bloqueio = BLOQUEIO.test(e.resumo);
      const codigo = e.descricao.match(/\bHM[A-Z0-9]{6,10}\b/i)?.[0]?.toUpperCase() ?? null;
      const nome = bloqueio || !e.resumo || GENERICO.test(e.resumo.trim()) ? null : e.resumo.trim();
      return {
        idExterno: e.uid,
        checkin: e.inicio,
        checkout: e.fim,
        tipo: bloqueio ? ("bloqueio" as const) : ("reserva" as const),
        status: "confirmada" as const,
        canal,
        hospedeNome: nome,
        codigoConfirmacao: codigo,
      };
    });
}
