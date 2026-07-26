import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Money, Pct, Num } from "@/components/ui/money";
import { Delta } from "@/components/ui/delta";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Info } from "lucide-react";

/**
 * Stat — o número com contexto.
 *
 * Substitui os quatro `KpiCard` que existiam em paralelo (dashboard do
 * gestor, financeiro, proprietários, print view) e as seis fileiras de
 * KPI espalhadas pelo produto.
 *
 * `StatGrid dividers` é o ponto principal: quatro números separados por
 * filete, em vez de quatro caixas iguais a flutuar. A fileira de caixinhas
 * com ícone dentro de um quadrado colorido é o padrão que lê como gerado —
 * por isso o ícone aqui é opcional, pequeno e SOLTO, nunca numa caixa.
 */

type Emphasis = "default" | "quiet" | "inverted";
type Size = "sm" | "md" | "lg";

export function Stat({
  label,
  value,
  format = "raw",
  suffix,
  delta,
  deltaLabel,
  hint,
  icon: Icon,
  emphasis = "default",
  size = "md",
  sparkline,
  footer,
  className,
}: {
  label: React.ReactNode;
  value: number | string;
  format?: "currency" | "percent" | "number" | "raw";
  suffix?: string;
  delta?: number | null;
  deltaLabel?: string;
  /** Vira um Tooltip discreto no label. */
  hint?: string;
  icon?: LucideIcon;
  emphasis?: Emphasis;
  size?: Size;
  sparkline?: number[];
  footer?: React.ReactNode;
  className?: string;
}) {
  const inverted = emphasis === "inverted";

  const valueSize = size === "lg" ? "hero" : size === "sm" ? "lg" : "xl";
  const tone = inverted ? "invertido" : emphasis === "quiet" ? "muted" : "default";

  const rendered =
    typeof value === "string" ? (
      <span
        className={cn(
          "nums whitespace-nowrap",
          size === "lg"
            ? "text-4xl font-bold tracking-[-0.03em] leading-none"
            : size === "sm"
              ? "text-xl font-semibold"
              : "text-2xl font-bold tracking-[-0.02em]",
          inverted ? "text-highlight" : emphasis === "quiet" ? "text-muted-foreground" : "text-foreground"
        )}
      >
        {value}
      </span>
    ) : format === "currency" ? (
      <Money value={value} size={valueSize} tone={tone} />
    ) : format === "percent" ? (
      <Pct value={value} size={valueSize} tone={tone} />
    ) : (
      <Num value={value} suffix={suffix} size={valueSize} tone={tone} />
    );

  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1.5",
        inverted && "rounded-xl bg-primary px-6 py-5",
        className
      )}
    >
      <div className="flex items-center gap-1.5">
        {Icon && (
          <Icon
            className={cn(
              "h-4 w-4 shrink-0",
              inverted ? "text-highlight/70" : "text-brand-accent"
            )}
            strokeWidth={1.5}
          />
        )}
        <span
          className={cn(
            // sem truncate: "Repasse Líquido" virava "Repasse Líq…" numa
            // fileira de quatro. Melhor quebrar em duas linhas.
            "text-balance text-2xs font-semibold uppercase tracking-[0.1em]",
            inverted ? "text-highlight/70" : "text-muted-foreground"
          )}
        >
          {label}
        </span>
        {hint && (
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-label={`Sobre ${typeof label === "string" ? label : "esta métrica"}`}
                  className="shrink-0 opacity-40 transition-opacity hover:opacity-100"
                />
              }
            >
              <Info className="h-3 w-3" />
            </TooltipTrigger>
            <TooltipContent className="max-w-[240px]">{hint}</TooltipContent>
          </Tooltip>
        )}
      </div>

      <div className="flex items-end gap-2.5">
        {rendered}
        {sparkline && sparkline.length > 1 && (
          <Sparkline data={sparkline} inverted={inverted} />
        )}
      </div>

      {(delta != null || deltaLabel || footer) && (
        <div className="flex items-center gap-2">
          {delta != null && <Delta value={delta} label={deltaLabel} size="xs" />}
          {footer}
        </div>
      )}
    </div>
  );
}

/**
 * Sparkline em SVG puro — sem recharts. Só a forma da série, sem eixo,
 * sem grid, sem tooltip: é textura de apoio ao número, não um gráfico.
 */
function Sparkline({ data, inverted }: { data: number[]; inverted?: boolean }) {
  const w = 56;
  const h = 18;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const step = w / (data.length - 1);
  // 1px de folga em cima e em baixo para o traço não ser cortado
  const pad = 1;
  const pts = data
    .map(
      (v, i) =>
        `${(i * step).toFixed(1)},${(h - pad - ((v - min) / span) * (h - pad * 2)).toFixed(1)}`
    )
    .join(" ");

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      fill="none"
      aria-hidden
      // sem overflow-visible: a curva escapava da célula e cruzava o
      // filete que separa os stats vizinhos
      className="mb-1.5 shrink-0"
      preserveAspectRatio="none"
    >
      <polyline
        points={pts}
        stroke={inverted ? "var(--highlight)" : "var(--brand-accent)"}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.75}
      />
    </svg>
  );
}

/**
 * Fileira de stats.
 *
 * `dividers` (default) separa por filete em vez de por caixa — é o
 * dispositivo de "Métricas" da landing e o antídoto contra a fileira de
 * quatro cards idênticos.
 */
export function StatGrid({
  cols = 4,
  dividers = true,
  children,
  className,
}: {
  cols?: 2 | 3 | 4 | 5 | 6;
  dividers?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const colClass = {
    2: "sm:grid-cols-2",
    3: "sm:grid-cols-2 lg:grid-cols-3",
    4: "sm:grid-cols-2 lg:grid-cols-4",
    5: "sm:grid-cols-3 lg:grid-cols-5",
    6: "sm:grid-cols-3 lg:grid-cols-6",
  }[cols];

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-y-6",
        colClass,
        dividers
          ? "sm:gap-y-0 sm:[&>*]:px-6 sm:[&>*:first-child]:pl-0 sm:[&>*+*]:border-l sm:[&>*+*]:border-border"
          : "gap-4",
        className
      )}
    >
      {children}
    </div>
  );
}
