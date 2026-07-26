"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * Tabela Valora.
 *
 * O produto é uma prestação de contas: a tabela é o componente mais
 * importante e estava 100% no default do shadcn (p-2, sem uppercase,
 * sem numerais tabulares, sem alinhamento à direita). Aqui ela ganha:
 *
 *  - cabeçalho em micro-label (10px/700/uppercase/tracking)
 *  - `align="right"` + `numeric` para colunas de valor
 *  - `variant="report"` com zebra, para o painel do proprietário
 *  - `density` separando a ferramenta densa do documento arejado
 */

type Density = "compact" | "comfortable"
type Variant = "default" | "report"

const TableCtx = React.createContext<{ density: Density; variant: Variant }>({
  density: "compact",
  variant: "default",
})

function Table({
  className,
  density = "compact",
  variant = "default",
  ...props
}: React.ComponentProps<"table"> & { density?: Density; variant?: Variant }) {
  return (
    <TableCtx.Provider value={{ density, variant }}>
      <div data-slot="table-container" className="relative w-full overflow-x-auto">
        <table
          data-slot="table"
          data-density={density}
          data-variant={variant}
          className={cn("w-full caption-bottom text-sm", className)}
          {...props}
        />
      </div>
    </TableCtx.Provider>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b [&_tr]:border-border", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  const { variant } = React.useContext(TableCtx)
  return (
    <tbody
      data-slot="table-body"
      className={cn(
        "[&_tr:last-child]:border-0",
        // zebra: só no modo relatório, e discreta (a linha não deve
        // competir com o valor que está dentro dela)
        variant === "report" && "[&_tr:nth-child(even)]:bg-surface-2/50",
        className
      )}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t border-border bg-muted/50 font-semibold [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b border-border transition-colors duration-(--dur-fast)",
        "hover:bg-muted/40 data-[state=selected]:bg-muted",
        className
      )}
      {...props}
    />
  )
}

const alignClass = {
  left: "text-left",
  right: "text-right",
  center: "text-center",
} as const

function TableHead({
  className,
  align = "left",
  ...props
}: Omit<React.ComponentProps<"th">, "align"> & {
  align?: keyof typeof alignClass
}) {
  const { density } = React.useContext(TableCtx)
  return (
    <th
      data-slot="table-head"
      data-align={align}
      className={cn(
        "align-middle whitespace-nowrap font-semibold uppercase",
        "text-2xs tracking-[0.1em] text-muted-foreground",
        density === "compact" ? "h-9 px-3" : "h-11 px-4",
        alignClass[align],
        "[&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

function TableCell({
  className,
  align = "left",
  numeric,
  ...props
}: Omit<React.ComponentProps<"td">, "align"> & {
  align?: keyof typeof alignClass
  /** Numerais tabulares — obrigatório em qualquer coluna de valor. */
  numeric?: boolean
}) {
  const { density } = React.useContext(TableCtx)
  return (
    <td
      data-slot="table-cell"
      data-align={align}
      className={cn(
        "align-middle whitespace-nowrap",
        density === "compact" ? "px-3 py-2.5" : "px-4 py-3.5",
        alignClass[align],
        // right implica número: poupa ter de passar as duas props
        (numeric || align === "right") && "nums",
        "[&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-xs text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}
