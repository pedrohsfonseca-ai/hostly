import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Estado vazio.
 *
 * Havia seis dialetos: parágrafo solto, caixa border-dashed, ícone em
 * círculo, card com CTA, e — em dois sítios — nenhum (a tabela ficava só
 * com o cabeçalho de colunas). Um vazio bem desenhado é onde o produto
 * demonstra que o vazio era esperado, não que algo partiu.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  size = "md",
  bordered = true,
  className,
}: {
  icon?: LucideIcon;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  size?: "sm" | "md";
  bordered?: boolean;
  className?: string;
}) {
  const sm = size === "sm";
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 text-center",
        sm ? "px-4 py-8" : "px-6 py-14",
        bordered && "rounded-xl border border-dashed border-border",
        className
      )}
    >
      {Icon && (
        <Icon
          className={cn("text-brand-accent/40", sm ? "h-6 w-6" : "h-8 w-8")}
          strokeWidth={1.5}
        />
      )}
      <p className={cn("font-semibold text-foreground", sm ? "text-sm" : "text-base")}>
        {title}
      </p>
      {description && (
        <p className={cn("max-w-[38ch] text-muted-foreground", sm ? "text-xs" : "text-sm")}>
          {description}
        </p>
      )}
      {action && <div className={sm ? "mt-1" : "mt-2"}>{action}</div>}
    </div>
  );
}
