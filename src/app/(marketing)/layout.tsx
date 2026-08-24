import type { Metadata } from "next";
import { Playfair_Display, Montserrat } from "next/font/google";
import MetaPixel from "@/components/marketing/MetaPixel";
import "./marketing.css";

const playfair = Playfair_Display({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

/**
 * Peso 400 incluído: `.v-body` usa 400 e, sem ele carregado, o corpo de
 * texto era sintetizado a partir do 500 — mais pesado que o desenhado.
 */
const montserrat = Montserrat({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// O apex seuyield.com.br faz 308 para o www, então o www é a forma
// canónica. Este fallback existe porque NEXT_PUBLIC_APP_URL não está
// definida na Vercel — enquanto não estiver, é ele que alimenta o
// canonical, o og:url e o sitemap.
const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://www.seuyield.com.br";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Yield — Gestão de Temporada Premium em João Pessoa",
  description:
    "Gestão completa de imóveis de temporada em João Pessoa. Pricing dinâmico, operação impecável e relatórios transparentes. Descubra o potencial real do seu imóvel — diagnóstico gratuito.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Yield — Gestão de Temporada Premium em João Pessoa",
    description:
      "Transformamos imóveis em ativos de alta performance. Mais rentabilidade para você, mais experiência para o seu hóspede.",
    url: "/",
    siteName: "Yield",
    locale: "pt_BR",
    type: "website",
    // TODO: adicionar /public/og.jpg (1200x630). Sem imagem, o link
    // compartilhado no WhatsApp e no Facebook aparece sem thumbnail.
  },
  twitter: {
    card: "summary_large_image",
    title: "Yield — Gestão de Temporada Premium em João Pessoa",
    description:
      "Transformamos imóveis em ativos de alta performance.",
  },
};

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`${playfair.variable} ${montserrat.variable} v-sans`}>
      {children}
      <MetaPixel />
    </div>
  );
}
