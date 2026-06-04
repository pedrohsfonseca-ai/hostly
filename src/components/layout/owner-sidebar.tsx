"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  LayoutDashboard,
  ChartBar,
  FileText,
  Lightbulb,
  LogOut,
  ChevronDown,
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
  SidebarSeparator,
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
import { ValoraLogo } from "@/components/brand/valora-logo";
import { useAuth } from "@/contexts/auth-context";

const navOwner = [
  { label: "Visão Geral",   href: "/proprietario",            icon: LayoutDashboard, comingSoon: false },
  { label: "Meus Imóveis", href: "/proprietario/imoveis",    icon: Building2,       comingSoon: false },
  { label: "Financeiro",   href: "/proprietario/financeiro", icon: ChartBar,        comingSoon: false },
  { label: "Documentos",   href: "/proprietario/documentos", icon: FileText,        comingSoon: false },
  { label: "Oportunidades", href: "#",                       icon: Lightbulb,       comingSoon: true  },
];

export function OwnerSidebar() {
  const pathname = usePathname();
  const { currentOwner, logout } = useAuth();

  const ownerName = currentOwner?.nome ?? "Proprietário";
  const ownerInitials = currentOwner?.avatar ?? "??";

  return (
    <Sidebar>
      <SidebarHeader className="px-4 py-4">
        <div className="flex flex-col gap-1">
          <ValoraLogo size={19} className="text-sidebar-foreground" />
          <span className="text-[10px] text-muted-foreground tracking-wide pl-[2px]">
            Área do Proprietário
          </span>
        </div>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent className="px-2 py-2">
        <SidebarGroup>
          <SidebarGroupLabel className="px-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">
            Painel
          </SidebarGroupLabel>
          <SidebarMenu>
            {navOwner.map((item) => {
              // "Visão Geral" aponta para a raiz (/proprietario) — só fica ativo
              // com match exato, senão casaria com todas as sub-rotas.
              const isActive = !item.comingSoon &&
                (item.href === "/proprietario"
                  ? pathname === item.href
                  : pathname === item.href || pathname.startsWith(item.href + "/"));
              return (
                <SidebarMenuItem key={item.label}>
                  <SidebarMenuButton
                    render={<Link href={item.comingSoon ? "#" : item.href} />}
                    isActive={isActive}
                    className={cn(
                      "gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors",
                      item.comingSoon
                        ? "cursor-default opacity-50 pointer-events-none text-muted-foreground"
                        : isActive
                        ? "bg-primary/8 text-primary font-semibold"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent"
                    )}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    <span className="flex-1">{item.label}</span>
                    {item.comingSoon && (
                      <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground leading-none">
                        Em breve
                      </span>
                    )}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="px-3 py-3">
        <SidebarSeparator className="mb-3" />
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-sm transition-colors hover:bg-accent" />
            }
          >
            <Avatar className="h-7 w-7">
              <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                {ownerInitials}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-1 flex-col items-start min-w-0">
              <span className="truncate text-xs font-medium text-foreground">{ownerName}</span>
              <span className="truncate text-[10px] text-muted-foreground">Proprietário</span>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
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
              onClick={logout}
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
