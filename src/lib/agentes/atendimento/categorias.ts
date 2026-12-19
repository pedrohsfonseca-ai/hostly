/** Categorias do atendimento. Espelham a tabela regua_autonomia (migração 01). */
export const CATEGORIAS_INFORMATIVAS = [
  "atendimento.wifi",
  "atendimento.acesso",
  "atendimento.checkin_checkout",
  "atendimento.regras",
  "atendimento.aparelhos",
  "atendimento.local",
  "atendimento.geral",
] as const;

export const CATEGORIAS_SEMPRE_HUMANO = [
  "atendimento.reclamacao",
  "atendimento.emergencia",
  "atendimento.financeiro",
  "atendimento.dano",
] as const;

export const CATEGORIAS_ATENDIMENTO = [...CATEGORIAS_INFORMATIVAS, ...CATEGORIAS_SEMPRE_HUMANO] as const;

export type CategoriaAtendimento = (typeof CATEGORIAS_ATENDIMENTO)[number];
export type Risco = "baixo" | "medio" | "alto";

export function exigeHumano(c: CategoriaAtendimento): boolean {
  return (CATEGORIAS_SEMPRE_HUMANO as readonly string[]).includes(c);
}

const ORDEM: Record<Risco, number> = { baixo: 0, medio: 1, alto: 2 };
export function maiorRisco(a: Risco, b: Risco): Risco {
  return ORDEM[a] >= ORDEM[b] ? a : b;
}
