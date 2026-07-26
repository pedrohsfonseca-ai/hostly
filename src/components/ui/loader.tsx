import { cn } from "@/lib/utils";

/**
 * Um só dialeto de carregamento.
 *
 * Havia cinco: "Carregando...", "A carregar…", "Carregando imóveis...",
 * RefreshCw a girar, e o spinner de borda copiado em sete ficheiros.
 * Cada tela parecer feita por uma pessoa diferente começa aqui.
 */

export function Spinner({
  size = "md",
  className,
}: {
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <span
      role="status"
      aria-label="A carregar"
      className={cn(
        "inline-block animate-spin rounded-full border-brand-accent border-t-transparent",
        size === "sm" ? "h-4 w-4 border-[1.5px]" : "h-6 w-6 border-2",
        className
      )}
    />
  );
}

/** Estado de carregamento de página inteira. */
export function PageLoader({ label }: { label?: string }) {
  return (
    <div className="flex flex-1 items-center justify-center py-24">
      <div className="flex flex-col items-center gap-3">
        <Spinner />
        {label && <p className="text-xs text-muted-foreground">{label}</p>}
      </div>
    </div>
  );
}

/**
 * Skeleton de tabela — mostra a ESTRUTURA do que vem a seguir, em vez de
 * um círculo a girar sobre tela vazia. O produto não tinha nenhum.
 */
export function TableSkeleton({
  rows = 6,
  cols = 4,
  className,
}: {
  rows?: number;
  cols?: number;
  className?: string;
}) {
  return (
    <div className={cn("w-full", className)} aria-hidden>
      <div className="flex gap-3 border-b border-border px-3 py-2.5">
        {Array.from({ length: cols }, (_, i) => (
          <div
            key={i}
            className="h-2 animate-pulse rounded-full bg-muted"
            style={{ flex: i === 0 ? 2 : 1 }}
          />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex gap-3 border-b border-border px-3 py-3.5">
          {Array.from({ length: cols }, (_, i) => (
            <div
              key={i}
              className="h-3 animate-pulse rounded-full bg-muted/70"
              style={{ flex: i === 0 ? 2 : 1, animationDelay: `${r * 60}ms` }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
