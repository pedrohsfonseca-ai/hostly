import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Logo Valora.
 *
 *   /public/valora-logo-light.png → tinta marrom, para fundo claro
 *   /public/valora-logo-dark.png  → tinta bege,   para fundo escuro
 *
 * `on` diz em que SUPERFÍCIE o logo assenta, que é a pergunta certa — não
 * qual é o tema. Numa página light com um painel marrom (o login, a capa
 * do relatório) o tema é claro e o logo tem de ser o de tinta bege.
 *
 *   on="auto"  (default) segue o tema — para chrome que acompanha o tema
 *   on="light" fundo claro  → tinta marrom
 *   on="dark"  fundo escuro → tinta bege
 */
export function ValoraLogo({
  className,
  size = 22,
  on = "auto",
}: {
  className?: string;
  size?: number;
  on?: "auto" | "light" | "dark";
}) {
  const dims = { height: size, width: "auto" as const };

  if (on !== "auto") {
    return (
      <span className={cn("inline-flex select-none items-center", className)}>
        <Image
          src={on === "dark" ? "/valora-logo-dark.png" : "/valora-logo-light.png"}
          alt="Valora"
          height={size}
          width={0}
          sizes="200px"
          className="h-auto"
          style={dims}
          priority
        />
      </span>
    );
  }

  return (
    <span className={cn("inline-flex select-none items-center", className)}>
      <Image
        src="/valora-logo-light.png"
        alt="Valora"
        height={size}
        width={0}
        sizes="200px"
        className="h-auto dark:hidden"
        style={dims}
        priority
      />
      <Image
        src="/valora-logo-dark.png"
        alt=""
        aria-hidden
        height={size}
        width={0}
        sizes="200px"
        className="hidden h-auto dark:inline"
        style={dims}
        priority
      />
    </span>
  );
}
