import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { OwnerSidebar } from "@/components/layout/owner-sidebar";

export default function ProprietarioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <OwnerSidebar />
      <SidebarInset className="flex flex-col min-h-screen overflow-hidden">
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
