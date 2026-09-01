export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
}

export function boundedString(
  value: unknown,
  options: { min?: number; max: number },
): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  if (normalized.length < (options.min ?? 1) || normalized.length > options.max) {
    return null;
  }
  return normalized;
}

/** Identificador externo seguro para interpolação em paths de APIs. */
export function isExternalId(value: unknown, max = 200): value is string {
  return typeof value === "string" &&
    value.length > 0 &&
    value.length <= max &&
    /^[a-z0-9][a-z0-9._:-]*$/i.test(value);
}
