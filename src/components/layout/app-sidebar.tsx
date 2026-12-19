"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  LayoutDashboard,
  CalendarDays,
  Users,
  Wrench,
  ChartBar,
  Settings,
  LogOut,
  ChevronRight,
  Settings2,
  Inbox,
  ClipboardCheck,
  BookOpen,
  TrendingUp,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggleItems } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import { YieldLogo } from "@/components/brand/yield-logo";
import { useAdminAuth } from "@/contexts/admin-auth-context";

const navOperacao = [
  { label: "Dashboard", href: "/admin-yield", icon: LayoutDashboard },
  { label: "Reservas", href: "/admin-yield/reservas", icon: CalendarDays },
  { label: "Cockpit", href: "/admin-yield/cockpit", icon: Inbox },
  { label: "Limpezas", href: "/admin-yield/limpezas", icon: ClipboardCheck },
  { label: "Operacional", href: "/admin-yield/operacional", icon: Wrench },
];

const navGestao = [
  { label: "Imóveis", href: "/admin-yield/imoveis", icon: Building2 },
  { label: "Manuais", href: "/admin-yield/manuais", icon: BookOpen },
  { label: "Preços", href: "/admin-yield/precos", icon: TrendingUp },
  { label: "Proprietários", href: "/admin-yield/proprietarios", icon: Users },
  { label: "Financeiro", href: "/admin-yield/financeiro", icon: ChartBar },
];

const navSystem = [
  { label: "Configurações", href: "/admin-yield/configuracoes", icon: Settings },
];

function NavItem({
  item,
  isActive,
}: {
  item: { label: string; href: string; icon: React.ElementType; badge?: number; comingSoon?: boolean };
  isActive: boolean;
}) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        render={<Link href={item.comingSoon ? "#" : item.href} />}
        isActive={isActive}
        className={cn(
          "group relative flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors duration-(--dur-fast)",
          item.comingSoon
            ? "cursor-default opacity-50 pointer-events-none"
            : isActive
              ? // barra terracota: o ativo era só `bg-accent`, indistinguível
                // do hover `bg-accent/60`
                "bg-accent font-semibold text-foreground before:absolute before:inset-y-1.5 before:-left-0.5 before:w-[3px] before:rounded-full before:bg-brand-accent"
              : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
        )}
      >
        <item.icon
          className={cn(
            "h-4 w-4 shrink-0 transition-colors",
            isActive && !item.comingSoon
              ? "text-brand-accent"
              : "text-muted-foreground/70 group-hover:text-foreground"
          )}
          strokeWidth={1.5}
        />
        <span className="flex-1">{item.label}</span>
        {item.comingSoon && (
          <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground leading-none">
            Em breve
          </span>
        )}
        {!item.comingSoon && item.badge != null && item.badge > 0 && (
          <span className="flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white leading-none">
            {item.badge}
          </span>
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function getInitials(name: string) {
  const parts = name.trim().split(" ");
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function AppSidebar() {
  const pathname = usePathname();
  const { adminLogout, currentAdmin } = useAdminAuth();
  const adminName = currentAdmin?.nome ?? "Gestora";
  const adminEmail = currentAdmin?.email ?? "";

  function isActive(href: string) {
    if (href === "/admin-yield") return pathname === "/admin-yield";
    return pathname.startsWith(href);
  }

  return (
    <Sidebar className="border-r border-sidebar-border bg-sidebar">
      {/* Logo */}
      <SidebarHeader className="px-4 py-[20px] border-b border-sidebar-border">
        <YieldLogo size={20} />
      </SidebarHeader>

      <SidebarContent className="px-2 py-3 flex flex-col gap-0">
        {/* Operação */}
        <SidebarGroup className="p-0">
          <SidebarGroupLabel className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/50">
            Operação
          </SidebarGroupLabel>
          <SidebarMenu>
            {navOperacao.map((item) => (
              <NavItem key={item.href} item={item} isActive={isActive(item.href)} />
            ))}
          </SidebarMenu>
        </SidebarGroup>

        {/* Gestão */}
        <SidebarGroup className="p-0 mt-4">
          <SidebarGroupLabel className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/50">
            Gestão
          </SidebarGroupLabel>
          <SidebarMenu>
            {navGestao.map((item) => (
              <NavItem key={item.href} item={item} isActive={isActive(item.href)} />
            ))}
          </SidebarMenu>
        </SidebarGroup>

        {/* Sistema */}
        <SidebarGroup className="p-0 mt-4">
          <SidebarGroupLabel className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/50">
            Sistema
          </SidebarGroupLabel>
          <SidebarMenu>
            {navSystem.map((item) => (
              <NavItem key={item.href} item={item} isActive={isActive(item.href)} />
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      {/* User footer */}
      <SidebarFooter className="px-3 py-3 border-t border-sidebar-border">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-sm transition-colors hover:bg-accent outline-none cursor-pointer" />
            }
          >
            <Avatar className="h-7 w-7 shrink-0">
              <AvatarFallback className="bg-foreground text-background text-[11px] font-semibold">
                {getInitials(adminName)}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-1 flex-col items-start min-w-0">
              <span className="truncate text-[13px] font-medium text-foreground">
                {adminName}
              </span>
              <span className="truncate text-[11px] text-muted-foreground">{adminEmail}</span>
            </div>
            <Settings2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top" className="w-48">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/60">
                Tema
              </DropdownMenuLabel>
              <ThemeToggleItems />
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="gap-2 text-destructive focus:text-destructive"
              onClick={adminLogout}
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
