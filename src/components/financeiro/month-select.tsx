"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Selector de mês.
 *
 * Existia copiado byte-a-byte entre o dashboard e o financeiro do
 * proprietário, mais duas variantes no relatório e no financeiro do admin.
 */
export function MonthSelect({
  options,
  value,
  onChange,
  align = "end",
  size = "md",
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  align?: "start" | "end";
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          "flex items-center gap-2 rounded-full border border-border bg-card font-medium first-letter:uppercase",
          "transition-colors duration-(--dur-fast) hover:bg-accent",
          size === "sm" ? "h-8 px-3 text-xs" : "h-9 px-4 text-sm"
        )}
      >
        {selected?.label}
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-muted-foreground transition-transform duration-(--dur-base)",
            open && "rotate-180"
          )}
          strokeWidth={1.5}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={cn(
            "absolute top-full z-30 mt-1.5 min-w-[190px] overflow-hidden rounded-xl border border-border bg-popover py-1 shadow-overlay",
            align === "end" ? "right-0" : "left-0"
          )}
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left text-sm first-letter:uppercase",
                  "transition-colors duration-(--dur-fast) hover:bg-accent",
                  active ? "font-semibold text-foreground" : "text-body"
                )}
              >
                {opt.label}
                {active && <Check className="h-3.5 w-3.5 text-brand-accent" strokeWidth={2} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
