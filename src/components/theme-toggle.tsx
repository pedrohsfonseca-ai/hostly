"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Sun, Moon, Monitor, Check } from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "light", label: "Claro", Icon: Sun },
  { value: "dark", label: "Escuro", Icon: Moon },
  { value: "system", label: "Sistema", Icon: Monitor },
] as const;

/**
 * Itens de seleção de tema para usar dentro de um DropdownMenu.
 * onSelect com preventDefault mantém o menu aberto ao trocar de tema.
 */
export function ThemeToggleItems() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <>
      {OPTIONS.map(({ value, label, Icon }) => (
        <DropdownMenuItem
          key={value}
          className="gap-2 text-[13px]"
          onSelect={(e) => {
            e.preventDefault();
            setTheme(value);
          }}
        >
          <Icon className="h-3.5 w-3.5" />
          <span className="flex-1">{label}</span>
          {mounted && theme === value && (
            <Check className={cn("h-3.5 w-3.5 text-highlight")} />
          )}
        </DropdownMenuItem>
      ))}
    </>
  );
}
