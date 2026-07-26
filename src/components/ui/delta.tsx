import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Variação percentual.
 *
 * Um único ficheiro controla a política de cor das variações — antes eram
 * blocos inline em cinco páginas, cada um com o seu verde. O verde de
 * dashboard é a assinatura visual nº1 de template de SaaS; aqui ele é
 * dessaturado (--success é oliva contábil) e o zero perde a cor por
 * completo, em vez de virar um badge "0%" sem significado.
 */
export function Delta({
  value,
  label,
  size = "sm",
  className,
}: {
  value: number | null | undefined;
  /** Ex.: "vs mês anterior". */
  label?: string;
  size?: "xs" | "sm";
  className?: string;
}) {
  if (value == null) return null;

  const zero = Math.abs(value) < 0.05;
  const up = value > 0;
  const Icon = zero ? Minus : up ? ArrowUpRight : ArrowDownRight;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-medium",
        size === "xs" ? "text-2xs" : "text-xs",
        zero ? "text-muted-foreground" : up ? "text-success" : "text-danger",
        className
      )}
    >
      <Icon className={cn("shrink-0", size === "xs" ? "h-3 w-3" : "h-3.5 w-3.5")} strokeWidth={2} />
      <span className="nums">
        {zero ? "estável" : `${up ? "+" : "−"}${Math.abs(value).toFixed(0)}%`}
      </span>
      {label && <span className="font-normal text-muted-foreground">{label}</span>}
    </span>
  );
}
