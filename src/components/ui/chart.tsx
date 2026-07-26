"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { fmt } from "@/lib/format-utils";
import { Eyebrow } from "@/components/ui/typography";

/**
 * Tema partilhado de gráficos.
 *
 * Havia cinco tooltips diferentes e a cor de eixo escrita à mão em oito
 * ficheiros — dois deles com `hsl(var(--border))` sobre tokens que são
 * HEX, o que é CSS inválido e fazia o Recharts cair no cinza default.
 * Centralizar aqui fecha essa porta estruturalmente.
 *
 * Nota: `var(--token)` funciona em atributos SVG de fill/stroke e em
 * `contentStyle`, mas NÃO em props que o Recharts lê como valor JS
 * (ex.: cálculo de gradiente). Para esses casos há `useChartColors()`.
 */

export const chartTheme = {
  grid: "var(--border)",
  axis: "var(--muted-foreground)",
  series: [
    "var(--chart-1)",
    "var(--chart-2)",
    "var(--chart-3)",
    "var(--chart-4)",
    "var(--chart-5)",
  ],
  /** Props prontas para <XAxis>/<YAxis>. */
  axisProps: {
    axisLine: false,
    tickLine: false,
    tick: { fontSize: 11, fill: "var(--muted-foreground)" },
  },
  /** Props prontas para <CartesianGrid>. */
  gridProps: {
    strokeDasharray: "3 3",
    stroke: "var(--border)",
    vertical: false,
  },
} as const;

/**
 * Resolve os tokens para hex reais. Necessário quando o Recharts precisa
 * do valor computado (e para reagir à troca de tema no painel do gestor).
 */
export function useChartColors() {
  const [colors, setColors] = React.useState<string[]>(() => [...chartTheme.series]);

  React.useEffect(() => {
    const read = () => {
      const cs = getComputedStyle(document.documentElement);
      setColors([1, 2, 3, 4, 5].map((i) => cs.getPropertyValue(`--chart-${i}`).trim()));
    };
    read();
    const obs = new MutationObserver(read);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  return colors;
}

type TooltipRow = { name?: string; value?: number; color?: string; dataKey?: string };

/** Tooltip único. Substitui os cinco dialetos que existiam. */
export function ChartTooltip({
  active,
  payload,
  label,
  format = "currency",
}: {
  active?: boolean;
  payload?: TooltipRow[];
  label?: string;
  format?: "currency" | "percent" | "number";
}) {
  if (!active || !payload?.length) return null;

  const render = (v: number | undefined) => {
    if (v == null) return "—";
    if (format === "currency") return fmt(v);
    if (format === "percent") return `${v}%`;
    return new Intl.NumberFormat("pt-BR").format(v);
  };

  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-overlay">
      {label && (
        <p className="mb-1.5 text-2xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          {label}
        </p>
      )}
      <div className="flex flex-col gap-1">
        {payload.map((row, i) => (
          <div key={i} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-xs text-body">
              {row.color && (
                <span
                  aria-hidden
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ background: row.color }}
                />
              )}
              {row.name ?? row.dataKey}
            </span>
            <span className="nums text-sm font-semibold text-foreground">{render(row.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Moldura de gráfico: eyebrow + título + legenda própria.
 * Existe porque nenhum gráfico do produto tinha legenda — três séries e
 * a única forma de saber qual era qual era passar o rato por cima.
 */
export function ChartFrame({
  eyebrow,
  title,
  action,
  legend,
  height = 240,
  children,
  className,
}: {
  eyebrow?: React.ReactNode;
  title?: React.ReactNode;
  action?: React.ReactNode;
  legend?: { label: string; color: string; dashed?: boolean }[];
  height?: number;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {(title || eyebrow || action || legend) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
            {title && (
              <h3 className="text-sm font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                {title}
              </h3>
            )}
          </div>
          <div className="flex items-center gap-4">
            {legend?.map((l) => (
              <span key={l.label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span
                  aria-hidden
                  className={cn("h-0.5 w-4 shrink-0 rounded-full", l.dashed && "opacity-50")}
                  style={{ background: l.color }}
                />
                {l.label}
              </span>
            ))}
            {action}
          </div>
        </div>
      )}
      <div style={{ height }}>{children}</div>
    </div>
  );
}
