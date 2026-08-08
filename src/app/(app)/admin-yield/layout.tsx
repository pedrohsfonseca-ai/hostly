"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { useAdminAuth } from "@/contexts/admin-auth-context";
import { PageLoader } from "@/components/ui/loader";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { isAdminLogged, isLoading } = useAdminAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isLoginPage = pathname === "/admin-yield/login";

  useEffect(() => {
    if (!isLoginPage && !isLoading && !isAdminLogged) {
      router.push("/admin-yield/login");
    }
  }, [isLoginPage, isLoading, isAdminLogged, router]);

  // Login page: render without guard or sidebar
  if (isLoginPage) {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <PageLoader />
      </div>
    );
  }

  if (!isAdminLogged) return null;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex h-screen flex-col overflow-hidden">
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
