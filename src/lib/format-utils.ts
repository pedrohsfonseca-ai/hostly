/* ─────────────────────────────────────────────────────────
   Helpers de formatação e datas partilhados pela UI.
   Datas são strings YYYY-MM-DD; o sufixo T12:00:00 ancora ao
   meio-dia local para evitar shifts de timezone/DST.
   ───────────────────────────────────────────────────────── */

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 0,
  // Sem isto o máximo cai no default (2) e valores com decimal saíam
  // "R$ 9.957,2" ao lado de "R$ 13.938" — colunas com larguras diferentes
  // e um relatório que parece descuidado.
  maximumFractionDigits: 0,
});

/** R$ 1.234 (sem casas decimais) */
export function fmt(v: number): string {
  return brl.format(v);
}

/** "05 de jun." */
export function fmtDate(d: string): string {
  return new Date(d + "T12:00:00").toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  });
}

/** "sex., 05 de jun." */
export function fmtDateLong(d: string): string {
  return new Date(d + "T12:00:00").toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  });
}

/** Dias entre duas datas YYYY-MM-DD (sem clamp — aplicar nos call sites se necessário) */
export function diffDays(a: string, b: string): number {
  return Math.round(
    (new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / 86400000
  );
}

/** "Pedro Fonseca" → "PF" */
export function initials(nome: string): string {
  return nome.split(" ").slice(0, 2).map((n) => n[0]).join("").toUpperCase();
}
