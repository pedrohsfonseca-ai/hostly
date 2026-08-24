/**
 * Utilitários de rastreamento usados no browser.
 *
 * Tudo aqui tolera ausência: se o Pixel foi bloqueado ou os cookies não
 * existem, as funções devolvem vazio em vez de quebrar o formulário.
 */

type Fbq = (...args: unknown[]) => void;

declare global {
  interface Window {
    fbq?: Fbq;
  }
}

/** Id compartilhado entre o evento do browser e o da CAPI, para deduplicar. */
export function novoEventId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function trackPixel(
  evento: string,
  params?: Record<string, unknown>,
  eventId?: string
): void {
  if (typeof window === "undefined" || !window.fbq) return;
  window.fbq("track", evento, params ?? {}, eventId ? { eventID: eventId } : undefined);
}

export function trackPixelCustom(
  evento: string,
  params?: Record<string, unknown>
): void {
  if (typeof window === "undefined" || !window.fbq) return;
  window.fbq("trackCustom", evento, params ?? {});
}

function lerCookie(nome: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const achado = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${nome}=`));
  return achado?.split("=").slice(1).join("=") || undefined;
}

/**
 * Parâmetros de atribuição que acompanham o lead.
 *
 * `_fbp` e `_fbc` são cookies que o próprio Pixel grava e elevam bastante a
 * taxa de correspondência da CAPI. O `_fbc` só existe se a pessoa chegou por
 * um anúncio; quando não existe mas há `fbclid` na URL, montamos no formato
 * que o Meta espera.
 */
export function coletarAtribuicao(): Record<string, string> {
  if (typeof window === "undefined") return {};

  const url = new URL(window.location.href);
  const q = url.searchParams;
  const dados: Record<string, string> = {};

  for (const chave of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
    const v = q.get(chave);
    if (v) dados[chave] = v;
  }

  const fbclid = q.get("fbclid");
  if (fbclid) dados.fbclid = fbclid;

  const fbp = lerCookie("_fbp");
  if (fbp) dados.fbp = fbp;

  const fbc = lerCookie("_fbc");
  if (fbc) {
    dados.fbc = fbc;
  } else if (fbclid) {
    dados.fbc = `fb.1.${Date.now()}.${fbclid}`;
  }

  dados.sourceUrl = window.location.href;
  return dados;
}
