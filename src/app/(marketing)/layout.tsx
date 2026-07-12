import type { Metadata } from "next";
import { Cormorant_Garamond } from "next/font/google";
import "./marketing.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Valora — Gestão de Temporada Premium em João Pessoa",
  description:
    "Gestão completa de imóveis de temporada em João Pessoa. Pricing dinâmico, operação impecável e relatórios transparentes. Descubra o potencial real do seu imóvel — diagnóstico gratuito.",
  openGraph: {
    title: "Valora — Gestão de Temporada Premium em João Pessoa",
    description:
      "Transformamos imóveis em ativos de alta performance. Mais rentabilidade para você, mais experiência para o seu hóspede.",
    locale: "pt_BR",
    type: "website",
  },
};

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className={`${cormorant.variable} v-sans`}>{children}</div>;
}
