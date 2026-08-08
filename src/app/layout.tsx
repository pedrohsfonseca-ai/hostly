import type { Metadata } from "next";

/**
 * Layout raiz enxuto de propósito: providers, Tailwind e as fontes do
 * app vivem em (app)/layout.tsx. A landing em (marketing) é destino de
 * tráfego pago e não deve pagar por nada disso no caminho crítico.
 */

export const metadata: Metadata = {
  title: "Yield — Gestão de Patrimônio Imobiliário",
  description:
    "Plataforma de gestão de ativos imobiliários com operação de temporada",
  // Ativos do brand pack. O .ico não vem declarado aqui de propósito: o
  // Next detecta /public/favicon.ico sozinho e emite o link: declarar de
  // novo só duplicaria a tag. O SVG cobre navegadores modernos e escala
  // em qualquer densidade.
  icons: {
    icon: { url: "/favicon.svg", type: "image/svg+xml" },
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning style={{ height: "100%" }}>
      <body
        style={{
          minHeight: "100%",
          margin: 0,
          WebkitFontSmoothing: "antialiased",
          MozOsxFontSmoothing: "grayscale",
        }}
      >
        {children}
      </body>
    </html>
  );
}
