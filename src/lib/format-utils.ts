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

/**
 * Noites de uma estadia que caem dentro de um mês (YYYY-MM).
 *
 * Base do regime de COMPETÊNCIA: uma reserva de 18/06 a 21/07 não pertence
 * a junho nem a julho — pertence aos dois, na proporção das noites. Contar
 * tudo no mês do check-in fazia a receita saltar de um mês para o outro e
 * produzia quedas fantasma (um caso real deu "-96% face ao mês anterior"
 * sem que nada tivesse piorado).
 *
 * A noite pertence à data de entrada: uma estadia 30/06→01/07 tem 1 noite,
 * e ela é de junho. Por isso o intervalo é [checkin, checkout).
 */
export function noitesNoMes(checkin: string, checkout: string, mes: string): number {
  const [ano, m] = mes.split("-").map(Number);
  const inicioMes = `${mes}-01`;
  const fimMes = `${ano}-${String(m).padStart(2, "0")}-${String(new Date(ano, m, 0).getDate()).padStart(2, "0")}`;

  // sobreposição de [checkin, checkout) com [inicioMes, fimMes]
  const de = checkin > inicioMes ? checkin : inicioMes;
  const ate = checkout <= fimMes ? checkout : addUmDia(fimMes);
  return Math.max(0, diffDays(de, ate));
}

function addUmDia(d: string): string {
  const dt = new Date(d + "T12:00:00");
  dt.setDate(dt.getDate() + 1);
  return dt.toISOString().slice(0, 10);
}

/** Todos os meses (YYYY-MM) que uma estadia atravessa. */
export function mesesDaEstadia(checkin: string, checkout: string): string[] {
  if (!checkin || !checkout || checkout <= checkin) {
    return checkin ? [checkin.slice(0, 7)] : [];
  }
  const meses: string[] = [];
  const cur = new Date(checkin + "T12:00:00");
  // a última noite é a véspera do checkout
  const ultimaNoite = new Date(checkout + "T12:00:00");
  ultimaNoite.setDate(ultimaNoite.getDate() - 1);

  cur.setDate(1);
  while (cur <= ultimaNoite) {
    meses.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}`);
    cur.setMonth(cur.getMonth() + 1);
  }
  return meses;
}

/** "Pedro Fonseca" → "PF" */
export function initials(nome: string): string {
  return nome.split(" ").slice(0, 2).map((n) => n[0]).join("").toUpperCase();
}
