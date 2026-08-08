"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  LayoutDashboard,
  ChartBar,
  FileText,
  FileBarChart,
  UserCog,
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
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { YieldLogo } from "@/components/brand/yield-logo";
import { useAuth } from "@/contexts/auth-context";

/** Mês corrente no formato YYYY-MM, para o link do relatório. */
function mesCorrente() {
  return new Date().toISOString().slice(0, 7);
}

const navOwner = [
  { label: "Visão Geral",     href: "/area-do-proprietario",            icon: LayoutDashboard },
  { label: "Meus Imóveis",    href: "/area-do-proprietario/imoveis",    icon: Building2 },
  { label: "Financeiro",      href: "/area-do-proprietario/financeiro", icon: ChartBar },
  // O relatório mensal já existia, já era auth-gated pelo proprietário
  // certo — e não havia link nenhum para ele em todo o painel.
  { label: "Relatório Mensal", href: `/area-do-proprietario/relatorio/${mesCorrente()}`, icon: FileBarChart },
  { label: "Documentos",      href: "/area-do-proprietario/documentos", icon: FileText },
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
          <YieldLogo size={19} />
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
              const isActive =
                item.href === "/area-do-proprietario"
                  ? pathname === item.href
                  : item.href.startsWith("/area-do-proprietario/relatorio")
                    ? pathname.startsWith("/area-do-proprietario/relatorio")
                    : pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <SidebarMenuItem key={item.label}>
                  <SidebarMenuButton
                    render={<Link href={item.href} />}
                    isActive={isActive}
                    className={cn(
                      "relative gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors duration-(--dur-fast)",
                      isActive
                        ? // barra terracota à esquerda: o estado ativo era só
                          // uma mudança de fundo, com quase zero contraste
                          // contra o hover
                          "bg-accent font-semibold text-foreground before:absolute before:inset-y-1.5 before:-left-0.5 before:w-[3px] before:rounded-full before:bg-brand-accent"
                        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                    )}
                  >
                    <item.icon
                      className={cn("h-4 w-4 shrink-0", isActive && "text-brand-accent")}
                      strokeWidth={1.5}
                    />
                    <span className="flex-1">{item.label}</span>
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
          {/* Sem selector de tema: o painel do proprietário é light-only
              por decisão de produto (ver .force-light em globals.css). */}
          <DropdownMenuContent align="end" side="top" className="w-52">
            <DropdownMenuItem
              className="gap-2"
              render={<Link href="/area-do-proprietario/conta" />}
            >
              <UserCog className="h-3.5 w-3.5" />
              Minha conta
            </DropdownMenuItem>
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
