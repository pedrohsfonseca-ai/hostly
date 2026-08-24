"use client";

import { ArrowRight, MessageSquareText } from "lucide-react";

import { useLeadModal } from "./LeadModal";

/**
 * Todos os CTAs da landing abrem o popup de captura — nenhum sai da página.
 * Ficam isolados neste arquivo (client) para que as primitivas visuais de
 * ui.tsx sigam sendo server components e não entrem no bundle do browser.
 *
 * `origem` viaja com o lead até o Supabase e até o Meta, e é o que permite
 * saber qual dobra converteu.
 */

type Variant = "primary" | "link" | "light" | "lg";

function classesDe(variant: Variant): string {
  switch (variant) {
    case "link":
      return "v-cta-link";
    case "light":
      return "v-btn v-btn--light";
    case "lg":
      return "v-btn v-btn--primary v-btn--lg";
    default:
      return "v-btn v-btn--primary";
  }
}

/** Botão avulso — usado no header, hero, FAQ e CTA final. */
export function CtaButton({
  children,
  origem,
  variant = "primary",
  comSeta = true,
}: {
  children: React.ReactNode;
  origem: string;
  variant?: Variant;
  comSeta?: boolean;
}) {
  const abrir = useLeadModal();
  return (
    <button type="button" className={classesDe(variant)} onClick={() => abrir(origem)}>
      {children}
      {comSeta && <ArrowRight size={14} strokeWidth={1.5} />}
    </button>
  );
}

/**
 * CTA de seção. O peso visual varia para a repetição não virar ruído:
 * `primary` nos momentos de maior intenção, `light` sobre fundo escuro.
 */
export function SectionCTA({
  children,
  origem,
  variant = "primary",
  align = "left",
}: {
  children: React.ReactNode;
  origem: string;
  variant?: Variant;
  align?: "left" | "center";
}) {
  const abrir = useLeadModal();
  return (
    <div className={`v-cta-row${align === "center" ? " v-cta-row--center" : ""}`}>
      <button
        type="button"
        className={classesDe(variant)}
        onClick={() => abrir(origem)}
      >
        {children}
        <ArrowRight size={variant === "link" ? 15 : 14} strokeWidth={1.5} />
      </button>
    </div>
  );
}

/** Botão de contato do rodapé — mesma lógica de origem dos demais. */
export function FooterCta() {
  const abrir = useLeadModal();
  return (
    <button
      type="button"
      className="v-btn v-btn--secondary v-footer-cta"
      onClick={() => abrir("rodape")}
    >
      Solicitar diagnóstico
      <ArrowRight size={14} strokeWidth={1.5} />
    </button>
  );
}

/**
 * Botão flutuante do mobile. Ícone de conversa, não do WhatsApp: ele abre um
 * formulário, e prometer WhatsApp seria quebra de expectativa.
 */
export function FloatingCta() {
  const abrir = useLeadModal();
  return (
    <button
      type="button"
      className="v-wpp-fab"
      onClick={() => abrir("fab_mobile")}
      aria-label="Solicitar diagnóstico gratuito"
    >
      <MessageSquareText size={22} strokeWidth={1.5} />
    </button>
  );
}
