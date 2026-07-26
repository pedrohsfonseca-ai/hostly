import { SidebarTrigger } from "@/components/ui/sidebar";
import { Eyebrow, Rule } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

/**
 * Cabeçalho de página — duas gramáticas, uma marca.
 *
 *   variant="admin"  ferramenta de trabalho: barra compacta, sans, borda
 *                    inferior, densidade de 8h/dia.
 *   variant="owner"  documento: sem borda, respiro grande, serif, régua
 *                    bege abaixo do título (a goldline da landing).
 *
 * Este ficheiro aparece em 18 telas — é a maior razão impacto/linha do
 * redesign.
 */
interface PageHeaderProps {
  title: string;
  description?: string;
  /** Sobrescreve o eyebrow. No admin, o antigo "breadcrumb". */
  breadcrumb?: string;
  actions?: React.ReactNode;
  variant?: "admin" | "owner";
  className?: string;
}

export function PageHeader({
  title,
  description,
  breadcrumb,
  actions,
  variant = "admin",
  className,
}: PageHeaderProps) {
  if (variant === "owner") {
    return (
      <header className={cn("shrink-0 bg-background px-6 pt-10 pb-8 lg:px-12", className)}>
        <div className="mx-auto flex max-w-[1120px] flex-col gap-4">
          <div className="flex items-start justify-between gap-6">
            <div className="flex min-w-0 items-start gap-3">
              <SidebarTrigger className="mt-1 shrink-0 text-muted-foreground hover:text-foreground lg:hidden" />
              <div className="flex min-w-0 flex-col gap-2.5">
                {breadcrumb && <Eyebrow>{breadcrumb}</Eyebrow>}
                <h1 className="font-display text-3xl font-medium tracking-tight text-foreground">
                  {title}
                </h1>
              </div>
            </div>
            {actions && (
              <div className="flex shrink-0 items-center gap-2.5">{actions}</div>
            )}
          </div>

          <Rule />

          {description && (
            <p className="max-w-[62ch] text-base leading-relaxed text-body">
              {description}
            </p>
          )}
        </div>
      </header>
    );
  }

  return (
    <header
      className={cn(
        "flex shrink-0 items-start justify-between gap-4 border-b border-border bg-background px-6 py-4",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <SidebarTrigger className="mt-1 text-muted-foreground hover:text-foreground" />
        <div className="flex flex-col gap-0.5">
          {breadcrumb && <Eyebrow>{breadcrumb}</Eyebrow>}
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2 pt-0.5">{actions}</div>}
    </header>
  );
}
