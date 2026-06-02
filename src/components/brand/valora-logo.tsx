import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Logo Valora — usa PNG por modo:
 *   light → /public/valora-logo-light.png (versão marrom)
 *   dark  → /public/valora-logo-dark.png  (versão bege)
 *
 * O height é controlado pela prop `size` (default 22px).
 * A largura é automática (aspect ratio preservado).
 */
export function ValoraLogo({
  className,
  size = 22,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <span className={cn("select-none inline-flex items-center", className)} aria-label="Valora">
      {/* Light mode */}
      <Image
        src="/valora-logo-light.png"
        alt="Valora"
        height={size}
        width={0}
        sizes="200px"
        className="dark:hidden h-auto"
        style={{ height: size, width: "auto" }}
        priority
      />
      {/* Dark mode */}
      <Image
        src="/valora-logo-dark.png"
        alt="Valora"
        height={size}
        width={0}
        sizes="200px"
        className="hidden dark:inline"
        style={{ height: size, width: "auto" }}
        priority
      />
    </span>
  );
}
