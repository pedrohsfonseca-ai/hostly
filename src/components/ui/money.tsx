import * as React from "react";
import { cn } from "@/lib/utils";
import { fmt } from "@/lib/format-utils";

/**
 * Apresentação de número.
 *
 * `fmt()` de format-utils formata o VALOR; estes primitivos formatam a
 * APRESENTAÇÃO — numerais tabulares (para a coluna alinhar), convenção de
 * sinal e escala. Num produto de prestação de contas isto é infraestrutura,
 * não polimento: sem `tabular-nums` os dígitos têm larguras diferentes e
 * uma coluna de valores nunca alinha.
 */

type Tone = "default" | "muted" | "credito" | "debito" | "invertido";
type Size = "sm" | "base" | "lg" | "xl" | "hero";

const toneClass: Record<Tone, string> = {
  default: "text-foreground",
  muted: "text-muted-foreground",
  credito: "text-success",
  debito: "text-danger",
  invertido: "text-highlight",
};

/**
 * Número grande é SANS BOLD, nunca serif — mesmo no painel editorial.
 * A landing documenta o porquê no próprio CSS: a Playfair é de alto
 * contraste e perde os traços finos nesta escala. A serif fica para
 * headlines de seção; o número fica em sans com tracking negativo.
 */
const sizeClass: Record<Size, string> = {
  sm: "text-sm font-medium",
  base: "text-base font-semibold",
  lg: "text-xl font-semibold",
  xl: "text-2xl font-bold tracking-[-0.02em]",
  hero: "text-4xl font-bold tracking-[-0.03em] leading-none",
};

export function Money({
  value,
  sign = "auto",
  tone = "default",
  size = "base",
  className,
}: {
  value: number;
  /**
   * auto        — negativo mostra o menos, positivo não mostra nada
   * never       — sempre o módulo (a coluna já diz se é débito)
   * accounting  — negativo com sinal de menos tipográfico (−, U+2212)
   * explicit    — positivo ganha "+", para variações
   */
  sign?: "auto" | "never" | "accounting" | "explicit";
  tone?: Tone;
  size?: Size;
  className?: string;
}) {
  const abs = Math.abs(value);
  const neg = value < 0;

  let text = fmt(abs);
  if (sign === "auto" && neg) text = `-${text}`;
  // U+2212 alinha com os dígitos; o hífen do teclado não alinha
  if (sign === "accounting" && neg) text = `− ${text}`;
  if (sign === "explicit") text = neg ? `− ${text}` : `+ ${text}`;

  return (
    <span className={cn("nums whitespace-nowrap", sizeClass[size], toneClass[tone], className)}>
      {text}
    </span>
  );
}

export function Pct({
  value,
  decimals = 0,
  tone = "default",
  size = "base",
  className,
}: {
  value: number;
  decimals?: 0 | 1;
  tone?: Tone;
  size?: Size;
  className?: string;
}) {
  return (
    <span className={cn("nums whitespace-nowrap", sizeClass[size], toneClass[tone], className)}>
      {value.toFixed(decimals).replace(".", ",")}%
    </span>
  );
}

export function Num({
  value,
  suffix,
  tone = "default",
  size = "base",
  className,
}: {
  value: number;
  suffix?: string;
  tone?: Tone;
  size?: Size;
  className?: string;
}) {
  return (
    <span className={cn("nums whitespace-nowrap", sizeClass[size], toneClass[tone], className)}>
      {new Intl.NumberFormat("pt-BR").format(value)}
      {suffix && <span className="ml-1 text-[0.7em] font-normal text-muted-foreground">{suffix}</span>}
    </span>
  );
}
