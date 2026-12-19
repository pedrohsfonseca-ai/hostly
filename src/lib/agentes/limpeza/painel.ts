/** Situação de cada limpeza no painel do dia. */
export type SituacaoPainel = "limpo" | "em_qa" | "em_andamento" | "atrasado" | "com_problema" | "sem_diarista" | "agendado" | "cancelado";

export function situacaoNoPainel(l: { status: string; janelaInicio: string; janelaFim: string }, agora: Date): SituacaoPainel {
  const t = agora.getTime();
  if (l.status === "cancelada") return "cancelado";
  if (l.status === "aprovada") return "limpo";
  if (l.status === "correcao") return "com_problema";
  if (l.status === "em_qa") return "em_qa";
  if (t > Date.parse(l.janelaFim)) return "atrasado";
  if (l.status === "em_andamento") return "em_andamento";
  if (l.status === "a_escalar" || l.status === "convidada") {
    // Faltando menos de 3h para começar e ninguém confirmado: problema.
    return Date.parse(l.janelaInicio) - t < 3 * 3600_000 ? "sem_diarista" : "agendado";
  }
  // Confirmada e já passou 1h do início sem começar.
  if (t > Date.parse(l.janelaInicio) + 3600_000) return "atrasado";
  return "agendado";
}
