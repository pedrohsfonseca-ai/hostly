import { cn } from "@/lib/utils";

/**
 * Logo Yield — lockup horizontal do brand pack oficial.
 *
 *   /public/brand/yield-logo.svg         → símbolo escuro + wordmark, para fundo claro
 *   /public/brand/yield-logo-reverse.svg → símbolo branco  + wordmark, para fundo escuro
 *
 * O dourado (#C58A5C) é o mesmo nas duas versões, por instrução do pack:
 * em fundo escuro converte-se o escuro para branco e preserva-se a peça
 * dourada. Os SVG trazem o wordmark em paths, então não dependem de fonte
 * instalada nem do carregamento de webfont.
 *
 * <img> e não next/image: o optimizer recusa SVG enquanto
 * `dangerouslyAllowSVG` estiver desligado, e um SVG de 1 KB não tem o que
 * otimizar. width/height explícitos reservam o espaço e evitam CLS.
 *
 * `on` diz em que SUPERFÍCIE o logo assenta, que é a pergunta certa — não
 * qual é o tema. Numa página light com um painel marrom (o login, a capa
 * do relatório) o tema é claro e o logo tem de ser o reverse.
 *
 *   on="auto"  (default) segue o tema — para chrome que acompanha o tema
 *   on="light" fundo claro  → lockup escuro
 *   on="dark"  fundo escuro → lockup reverse
 */

// Lockup é 643×125 no viewBox; a proporção fixa dispensa passar width
// em cada call site.
const RATIO = 643 / 125;

export function YieldLogo({
  className,
  size = 22,
  on = "auto",
}: {
  className?: string;
  size?: number;
  on?: "auto" | "light" | "dark";
}) {
  const width = Math.round(size * RATIO);

  if (on !== "auto") {
    return (
      <span className={cn("inline-flex select-none items-center", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={on === "dark" ? "/brand/yield-logo-reverse.svg" : "/brand/yield-logo.svg"}
          alt="Yield"
          height={size}
          width={width}
        />
      </span>
    );
  }

  return (
    <span className={cn("inline-flex select-none items-center", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/yield-logo.svg"
        alt="Yield"
        height={size}
        width={width}
        className="dark:hidden"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/yield-logo-reverse.svg"
        alt=""
        aria-hidden
        height={size}
        width={width}
        className="hidden dark:inline"
      />
    </span>
  );
}
