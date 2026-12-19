/** Campos do manual que o atendimento mais usa. Base da completude exibida no QG. */
export const CAMPOS_ESSENCIAIS = [
  "endereco", "wifi_rede", "wifi_senha", "acesso_instrucoes", "checkin_hora", "checkout_hora", "regras_casa", "emergencia",
] as const;

export function completudeManual(manual: Record<string, unknown> | null): { percentual: number; faltando: string[] } {
  const faltando = CAMPOS_ESSENCIAIS.filter((c) => {
    const v = manual?.[c];
    return typeof v !== "string" || !v.trim();
  });
  return { percentual: Math.round(((CAMPOS_ESSENCIAIS.length - faltando.length) / CAMPOS_ESSENCIAIS.length) * 100), faltando: [...faltando] };
}
