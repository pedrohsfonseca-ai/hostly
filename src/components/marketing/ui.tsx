/* Primitivas visuais partilhadas da landing Yield.
   Server components de propósito — nada aqui precisa de interatividade.
   Os CTAs vivem em cta.tsx, que é client. */

export { CtaButton, SectionCTA, FloatingCta } from "./cta";

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <span className="v-eyebrow">{children}</span>;
}

export function GoldLine() {
  return <div className="v-goldline" />;
}

export function SectionHeading({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <h2 className="v-serif v-h2" style={style}>
      {children}
    </h2>
  );
}
