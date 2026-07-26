"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { OwnerSidebar } from "@/components/layout/owner-sidebar";
import { useAuth } from "@/contexts/auth-context";

export default function ProprietarioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { currentOwner, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !currentOwner) {
      router.push("/login");
    }
  }, [isLoading, currentOwner, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!currentOwner) return null;

  return (
    <SidebarProvider>
      <OwnerSidebar />
      <SidebarInset className="flex flex-col min-h-screen overflow-hidden">
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
