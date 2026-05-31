/**
 * Estilos de plataforma neutralizados para a paleta Valora.
 * Sem cores de marca externa (#FF5A5F / #003580) — diferenciação por
 * tom da marca (bege/slate/neutro) + rótulo.
 */

/** Classe de chip/badge (outline suave) por plataforma. */
export function plataformaChip(plataforma: string): string {
  switch (plataforma) {
    case "Airbnb":
      return "bg-highlight-soft text-foreground border-highlight/40";
    case "Booking":
      return "bg-info-soft text-foreground border-info/40";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

/** Cor (CSS var) para pontos/realces por plataforma. */
export const PLATAFORMA_COR: Record<string, string> = {
  Airbnb: "var(--highlight)",
  Booking: "var(--info)",
  Direto: "var(--muted-foreground)",
};
