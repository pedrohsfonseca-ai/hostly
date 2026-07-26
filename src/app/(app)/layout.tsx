import { Inter, Geist_Mono } from "next/font/google";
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

export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div
      className={`${inter.variable} ${geistMono.variable} antialiased min-h-full flex flex-col`}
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
