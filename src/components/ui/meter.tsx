import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Barra de proporção.
 *
 * Havia doze barras de progresso espalhadas pelo produto com quatro
 * alturas (h-1, h-1.5, h-2, h-[3px]) e cinco cores atribuídas por índice
 * de array — ou seja, sem significado. Aqui a cor é semântica e as
 * alturas são três.
 */

type Tone = "beige" | "brown" | "accent" | "success" | "warning" | "danger";

const toneClass: Record<Tone, string> = {
  beige: "bg-highlight",
  brown: "bg-primary",
  accent: "bg-brand-accent",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

export function Meter({
  value,
  max = 100,
  tone = "beige",
  size = "sm",
  label,
  showValue,
  className,
}: {
  value: number;
  max?: number;
  tone?: Tone;
  size?: "xs" | "sm" | "md";
  label?: React.ReactNode;
  showValue?: boolean;
  className?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const h = size === "xs" ? "h-[3px]" : size === "md" ? "h-2" : "h-[5px]";

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {(label || showValue) && (
        <div className="flex items-baseline justify-between gap-2">
          {label && <span className="truncate text-xs text-muted-foreground">{label}</span>}
          {showValue && (
            <span className="nums shrink-0 text-xs font-medium text-foreground">
              {Math.round(pct)}%
            </span>
          )}
        </div>
      )}
      <div
        role="meter"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn("w-full overflow-hidden rounded-full bg-muted", h)}
      >
        <div
          className={cn("h-full rounded-full transition-[width] duration-(--dur-slow)", toneClass[tone])}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
