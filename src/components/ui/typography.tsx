import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Tipografia editorial — portada da landing, que tinha estes dispositivos
 * e o app não tinha nenhum.
 *
 * Duas gramáticas, uma marca:
 *   variant="compact"    painel do gestor — sans, micro-label, sem régua
 *   variant="editorial"  painel do proprietário — serif, régua bege, filete
 */

/** 11px / 700 / 0.16em / uppercase / terracota. */
export function Eyebrow({
  children,
  className,
  as: Tag = "span",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "span" | "p" | "div";
}) {
  return <Tag className={cn("eyebrow", className)}>{children}</Tag>;
}

/** Régua: vertical (antes do título) ou horizontal (a goldline da landing). */
export function Rule({
  orientation = "h",
  tone = "beige",
  className,
}: {
  orientation?: "h" | "v";
  tone?: "beige" | "accent" | "border";
  className?: string;
}) {
  const bg =
    tone === "beige"
      ? "bg-highlight"
      : tone === "accent"
        ? "bg-brand-accent"
        : "bg-border";
  return (
    <span
      aria-hidden
      className={cn(
        "block shrink-0 rounded-full",
        bg,
        orientation === "v" ? "h-5 w-[3px]" : "h-px w-11",
        className
      )}
    />
  );
}

/**
 * Cabeçalho de seção. Substitui o par CardHeader+CardTitle+CardDescription
 * que abria toda seção do app com o mesmo peso (text-sm font-semibold),
 * e o SectionTitle local do relatorio-print-view.
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  variant = "compact",
  rule,
  filete,
  as: Tag = "h2",
  className,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  variant?: "compact" | "editorial";
  /** Régua vertical bege antes do título. Default: só no editorial. */
  rule?: boolean;
  /** Filete que preenche até a borda direita. Default: só no editorial. */
  filete?: boolean;
  as?: "h2" | "h3";
  className?: string;
}) {
  const editorial = variant === "editorial";
  const showRule = rule ?? editorial;
  const showFilete = filete ?? editorial;

  return (
    <div className={cn("flex flex-col gap-1.5", editorial && "gap-2", className)}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}

      <div className="flex items-center gap-3">
        {showRule && <Rule orientation="v" />}

        <Tag
          className={cn(
            editorial
              ? "font-display text-2xl font-medium tracking-tight text-foreground text-balance"
              : "text-sm font-semibold uppercase tracking-[0.1em] text-muted-foreground"
          )}
        >
          {title}
        </Tag>

        {showFilete && <span aria-hidden className="h-px flex-1 bg-border" />}
        {action && <div className={cn("shrink-0", !showFilete && "ml-auto")}>{action}</div>}
      </div>

      {description && (
        <p
          className={cn(
            "text-body",
            editorial ? "max-w-[62ch] text-base leading-relaxed" : "text-sm",
            showRule && "pl-6"
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}

/** Corpo de texto longo — 15px/1.7 no nível de texto do meio (--body). */
export function Prose({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "max-w-[62ch] text-base leading-[1.7] text-body [&_p+p]:mt-3",
        "[&_strong]:font-semibold [&_strong]:text-foreground",
        "[&_em]:font-display [&_em]:not-italic [&_em]:text-brand-accent",
        className
      )}
    >
      {children}
    </div>
  );
}
