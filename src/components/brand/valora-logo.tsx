import { cn } from "@/lib/utils";

/**
 * Wordmark "VALORA" — Montserrat, letras espaçadas, "V" em bege da marca.
 * Herda a cor via currentColor (marrom no light, branco quente no dark).
 *
 * NOTA: quando o SVG oficial chegar a /public/valora-logo.svg, basta
 * substituir o interior deste componente por uma <img>/SVG inline — é o
 * único ponto de uso do logo em toda a app.
 */
export function ValoraLogo({
  className,
  size = 18,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <span
      className={cn(
        "font-heading font-medium leading-none select-none",
        className
      )}
      style={{ fontSize: size, letterSpacing: "0.22em" }}
      aria-label="Valora"
    >
      <span className="text-highlight">V</span>
      <span>ALORA</span>
    </span>
  );
}
