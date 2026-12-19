/** Datas de calendário (AAAA-MM-DD) sem fuso: tudo ao meio-dia UTC. */

export function hojeEmJoaoPessoa(agora: Date = new Date()): string {
  // João Pessoa é UTC-3 o ano todo (sem horário de verão).
  return new Date(agora.getTime() - 3 * 3600_000).toISOString().slice(0, 10);
}

export function somarDias(data: string, dias: number): string {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function diferencaEmDias(de: string, ate: string): number {
  return Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 86_400_000);
}

export function intervaloDeDatas(de: string, diasQuantidade: number): string[] {
  return Array.from({ length: diasQuantidade }, (_, i) => somarDias(de, i));
}

/** Hora local de João Pessoa (UTC-3) como instante ISO. */
export function instanteLocal(data: string, hora: string): string {
  return new Date(`${data}T${hora}:00-03:00`).toISOString();
}
