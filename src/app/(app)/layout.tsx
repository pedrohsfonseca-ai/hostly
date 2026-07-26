import { Inter, Geist_Mono, Playfair_Display } from "next/font/google";
import "../globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/contexts/auth-context";
import { AdminAuthProvider } from "@/contexts/admin-auth-context";

/**
 * Layout do produto (admin, proprietário, login, relatórios).
 * Concentra Tailwind, providers e fontes do app — nada disso chega à
 * landing de marketing, que é destino de anúncios.
 */

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

// só o app usa mono; preload desligado para não disputar banda
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

/**
 * Serif editorial, partilhada com a landing. É opt-in via `font-display`:
 * só o painel do proprietário e o relatório a usam. O admin é 100% sans —
 * serif numa barra de ferramentas usada 8h/dia lê como enfeite.
 */
const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div
      // font-sans TEM de estar aqui, não no <html>: as variáveis de fonte
      // do next/font são declaradas nestas classes, logo `var(--font-inter)`
      // só resolve a partir deste nó para baixo. Aplicá-la no <html> (como
      // estava) deixava a var por resolver e o app inteiro caía no serif
      // default do browser — Times.
      className={`${inter.variable} ${geistMono.variable} ${playfair.variable} font-sans antialiased min-h-full flex flex-col`}
    >
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
        <AdminAuthProvider>
          <AuthProvider>
            <TooltipProvider>{children}</TooltipProvider>
          </AuthProvider>
        </AdminAuthProvider>
      </ThemeProvider>
    </div>
  );
}
