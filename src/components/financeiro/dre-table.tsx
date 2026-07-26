import { cn } from "@/lib/utils";
import { Money } from "@/components/ui/money";

/**
 * Demonstrativo do mês.
 *
 * Existiam CINCO implementações deste mesmo dado, com cinco aparências
 * (dashboard do proprietário, financeiro do proprietário, documentos,
 * relatório, print view). Esta é a única.
 *
 * `variant="report"` traz o gesto mais forte do repositório, que estava
 * preso ao print view que só o gestor via: a linha de repasse invertida
 * em marrom com o valor em bege. É o clímax do documento — o momento em
 * que o proprietário vê o que efectivamente entra na conta.
 */

export type DRELine = {
  item: string;
  valor: number;
  tipo: "receita" | "despesa" | "resultado" | "repasse";
};

export function DRETable({
  lines,
  variant = "compact",
  showPercent,
  className,
}: {
  lines: DRELine[];
  variant?: "compact" | "report";
  /** % sobre a receita bruta. */
  showPercent?: boolean;
  className?: string;
}) {
  const report = variant === "report";
  const receitaBruta = lines.find((l) => l.tipo === "receita")?.valor ?? 0;

  return (
    <div className={cn("overflow-hidden rounded-xl border border-border", className)}>
      <table className="w-full">
        <tbody>
          {lines.map((l, i) => {
            const isRepasse = l.tipo === "repasse";
            const isResultado = l.tipo === "resultado";
            const pct =
              showPercent && receitaBruta > 0
                ? Math.round((Math.abs(l.valor) / receitaBruta) * 100)
                : null;

            return (
              <tr
                key={l.item}
                className={cn(
                  "border-b border-border last:border-b-0",
                  isRepasse && "border-transparent bg-primary",
                  !isRepasse && isResultado && "bg-muted/60",
                  // zebra discreta só no modo relatório
                  !isRepasse && !isResultado && report && i % 2 === 1 && "bg-surface-2/40"
                )}
              >
                <td
                  className={cn(
                    report ? "px-5 py-3.5" : "px-4 py-2.5",
                    isRepasse
                      ? "text-sm font-semibold text-primary-foreground"
                      : isResultado
                        ? "text-sm font-semibold text-foreground"
                        : "text-sm text-body"
                  )}
                >
                  {l.item}
                </td>

                {showPercent && (
                  <td
                    className={cn(
                      "nums w-16 text-right text-xs",
                      report ? "px-2 py-3.5" : "px-2 py-2.5",
                      isRepasse ? "text-highlight/70" : "text-muted-foreground"
                    )}
                  >
                    {pct != null ? `${pct}%` : ""}
                  </td>
                )}

                <td className={cn("text-right", report ? "px-5 py-3.5" : "px-4 py-2.5")}>
                  <Money
                    value={l.valor}
                    sign="accounting"
                    size={isRepasse ? (report ? "lg" : "base") : "sm"}
                    tone={
                      isRepasse
                        ? "invertido"
                        : isResultado
                          ? "default"
                          : l.valor < 0
                            ? "debito"
                            : "default"
                    }
                    className={cn(!isRepasse && !isResultado && "font-medium")}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
