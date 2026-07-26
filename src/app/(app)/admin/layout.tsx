"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { useAdminAuth } from "@/contexts/admin-auth-context";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { isAdminLogged, isLoading } = useAdminAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isLoginPage = pathname === "/admin/login";

  useEffect(() => {
    if (!isLoginPage && !isLoading && !isAdminLogged) {
      router.push("/admin/login");
    }
  }, [isLoginPage, isLoading, isAdminLogged, router]);

  // Login page: render without guard or sidebar
  if (isLoginPage) {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
      </div>
    );
  }

  if (!isAdminLogged) return null;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex flex-col min-h-screen overflow-hidden">
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
