"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { OwnerSidebar } from "@/components/layout/owner-sidebar";
import { useAuth } from "@/contexts/auth-context";
import { PageLoader } from "@/components/ui/loader";

export default function ProprietarioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { currentOwner, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !currentOwner) {
      router.push("/area-do-proprietario/login");
    }
  }, [isLoading, currentOwner, router]);

  if (isLoading) {
    return (
      <div className="force-light flex min-h-screen items-center justify-center">
        <PageLoader />
      </div>
    );
  }

  if (!currentOwner) return null;

  // force-light: o painel do proprietário é uma peça de documento
  // (creme, tinta marrom). Em dark perde o que o diferencia, por isso
  // reimpõe a paleta clara mesmo se o <html> herdar .dark.
  return (
    <div className="force-light contents">
      <SidebarProvider>
        <OwnerSidebar />
        <SidebarInset className="flex h-screen flex-col overflow-hidden">
          {children}
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
