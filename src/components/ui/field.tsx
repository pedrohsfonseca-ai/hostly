"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Campo de formulário.
 *
 * O produto tinha quatro assinaturas incompatíveis de input escritas à mão
 * (raios, paddings e anéis de foco diferentes) e oito cópias do mesmo
 * `<select>` nativo estilizado com um ChevronDown posicionado em absoluto.
 * Uma única tela — o login — usava os componentes do design system.
 */

export function Field({
  label,
  hint,
  error,
  required,
  htmlFor,
  orientation = "v",
  children,
  className,
}: {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  htmlFor?: string;
  orientation?: "v" | "h";
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        orientation === "v"
          ? "flex flex-col gap-1.5"
          : "grid grid-cols-[minmax(120px,1fr)_2fr] items-center gap-3",
        className
      )}
    >
      {label && (
        <label
          htmlFor={htmlFor}
          className="text-2xs font-semibold uppercase tracking-[0.1em] text-muted-foreground"
        >
          {label}
          {required && <span className="ml-0.5 text-brand-accent">*</span>}
        </label>
      )}
      <div className="flex flex-col gap-1">
        {children}
        {error ? (
          <p role="alert" className="text-xs font-medium text-danger">
            {error}
          </p>
        ) : hint ? (
          <p className="text-xs text-muted-foreground">{hint}</p>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Select nativo com a chrome da marca. Nativo de propósito: em formulário
 * denso e em mobile o picker do sistema ganha do menu custom.
 */
export function NativeSelect({
  options,
  size = "md",
  className,
  ...props
}: Omit<React.ComponentProps<"select">, "size"> & {
  options: { value: string; label: string; disabled?: boolean }[];
  size?: "sm" | "md" | "lg";
}) {
  const h = size === "sm" ? "h-8 text-xs" : size === "lg" ? "h-11 text-base" : "h-9 text-sm";
  return (
    <div className="relative inline-flex w-full">
      <select
        className={cn(
          "w-full appearance-none rounded-lg border border-input bg-transparent pr-8 pl-3",
          "text-foreground transition-colors duration-(--dur-fast) outline-none",
          "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
          "disabled:cursor-not-allowed disabled:opacity-50",
          h,
          className
        )}
        {...props}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  );
}
