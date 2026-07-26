"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "@/components/ui/typography";

/**
 * Painel lateral de detalhe.
 *
 * Existiam cinco cópias deste componente escritas à mão sobre `div fixed`
 * (imóveis, reservas, proprietários, operacional, imóvel do proprietário),
 * com larguras divergentes e nenhuma com tratamento de foco ou de Escape.
 */
export function DetailDrawer({
  open,
  onOpenChange,
  eyebrow,
  title,
  subtitle,
  actions,
  width = "md",
  children,
  footer,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  width?: "sm" | "md" | "lg" | "full";
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    document.addEventListener("keydown", onKey);
    // trava o scroll do fundo enquanto o painel está aberto
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  const w = {
    sm: "w-full sm:w-[420px]",
    md: "w-full sm:w-[520px]",
    lg: "w-full sm:w-[680px]",
    full: "w-full",
  }[width];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Fechar"
        onClick={() => onOpenChange(false)}
        className="absolute inset-0 bg-foreground/20 backdrop-blur-[2px] animate-in fade-in-0 duration-(--dur-base)"
      />

      <aside
        role="dialog"
        aria-modal="true"
        className={cn(
          "relative flex flex-col border-l border-border bg-card shadow-overlay",
          "animate-in slide-in-from-right duration-(--dur-slow) ease-(--ease-out-quart)",
          w,
          className
        )}
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-6 py-4">
          <div className="flex min-w-0 flex-col gap-1">
            {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
            <h2 className="truncate text-lg font-semibold tracking-tight text-foreground">
              {title}
            </h2>
            {subtitle && (
              <p className="truncate text-sm text-muted-foreground">{subtitle}</p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {actions}
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Fechar painel"
              className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors duration-(--dur-fast) hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <footer className="shrink-0 border-t border-border bg-muted/40 px-6 py-3.5">
            {footer}
          </footer>
        )}
      </aside>
    </div>
  );
}
