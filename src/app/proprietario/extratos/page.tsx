"use client";

import { useState, useMemo, useEffect } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  ChevronDown,
  Clock,
  CheckCircle2,
  AlertCircle,
  Building2,
  DollarSign,
} from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { getMesOptions, mesLabel, proximoMesLabel } from "@/lib/owner-data";
import {
  fetchProprietarios,
  fetchRepassesMensais,
  fetchImoveis,
  type ProprietarioRow,
  type RepasseRow,
  type ImoveiRow,
} from "@/lib/queries";
import { cn } from "@/lib/utils";

function fmt(v: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  }).format(v);
}

const STATUS_CONFIG = {
  pago: {
    label: "Pago",
    icon: CheckCircle2,
    className: "bg-emerald-100 text-emerald-700",
  },
  pendente: {
    label: "Pendente",
    icon: Clock,
    className: "bg-amber-100 text-amber-700",
  },
  atrasado: {
    label: "Atrasado",
    icon: AlertCircle,
    className: "bg-red-100 text-red-700",
  },
};

export default function ProprietarioExtratosPage() {
  const { currentOwner } = useAuth();

  const [proprietarios, setProprietarios] = useState<ProprietarioRow[]>([]);
  const [repasses, setRepasses] = useState<RepasseRow[]>([]);
  const [imoveis, setImoveis] = useState<ImoveiRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchProprietarios(), fetchRepassesMensais(), fetchImoveis()])
      .then(([props, reps, ims]) => {
        setProprietarios(props);
        setRepasses(reps);
        setImoveis(ims);
      })
      .catch(() => setError("Erro ao carregar dados"))
      .finally(() => setLoading(false));
  }, []);

  const owner = useMemo<ProprietarioRow | null>(
    () => (proprietarios.length > 0
      ? (proprietarios.find((p) => p.id === currentOwner?.id) ?? currentOwner)
      : currentOwner),
    [proprietarios, currentOwner]
  );

  const mesOptions = getMesOptions();

  // Build monthly statements from repasses
  const statements = useMemo(() => {
    if (!owner) return [];

    return mesOptions.map((opt) => {
      const monthRepasses = repasses.filter(
        (r) => owner.imoveisIds.includes(r.imovelId) && r.mes === opt.value
      );

      const receitaTotal = monthRepasses.reduce((s, r) => s + r.receitaBruta, 0);
      const repasseTotal = monthRepasses.reduce((s, r) => s + r.repasse, 0);
      const despesasTotal = monthRepasses.reduce((s, r) => s + r.despesasImovel + r.despesasFixas, 0);
      const taxaGestoraTotal = monthRepasses.reduce((s, r) => s + r.taxaGestora, 0);

      // Determine dominant status
      const statusCounts = { pago: 0, pendente: 0, atrasado: 0 };
      for (const r of monthRepasses) {
        statusCounts[r.repasseStatus] = (statusCounts[r.repasseStatus] ?? 0) + 1;
      }
      const status: "pago" | "pendente" | "atrasado" =
        statusCounts.atrasado > 0 ? "atrasado"
        : monthRepasses.length > 0 && statusCounts.pago === monthRepasses.length ? "pago"
        : "pendente";

      // Per-imovel breakdown
      const imovelBreakdown = monthRepasses.map((r) => {
        const im = imoveis.find((i) => i.id === r.imovelId);
        return {
          id: r.imovelId,
          nome: im?.nome ?? r.imovel,
          receitaBruta: r.receitaBruta,
          despesasImovel: r.despesasImovel,
          despesasFixas: r.despesasFixas,
          taxaGestora: r.taxaGestora,
          repasse: r.repasse,
          noitesOcupadas: r.noitesOcupadas,
          ocupacao: r.ocupacao,
          adr: r.adr,
        };
      });

      return {
        mesKey: opt.value,
        mesLabel: opt.label,
        dataDeposito: `10 de ${proximoMesLabel(opt.value)}`,
        receitaTotal,
        repasseTotal,
        despesasTotal,
        taxaGestoraTotal,
        status,
        hasData: monthRepasses.length > 0,
        imovelBreakdown,
      };
    });
  }, [repasses, imoveis, owner, mesOptions]);

  // First month with data expanded by default
  const firstWithData = statements.find((s) => s.hasData)?.mesKey ?? null;
  const [expandedMes, setExpandedMes] = useState<string | null>(null);

  // Set default after data loads
  useEffect(() => {
    if (!loading && firstWithData && expandedMes === null) {
      setExpandedMes(firstWithData);
    }
  }, [loading, firstWithData, expandedMes]);

  if (loading) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center">
        <p className="text-sm text-destructive">{error}</p>
      </div>
    );
  }

  if (!owner) return null;

  const statementsWithData = statements.filter((s) => s.hasData);

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        title="Extratos"
        description="Histórico de repasses mensais"
      />

      <main className="flex-1 overflow-auto p-5">
        {statementsWithData.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
              <DollarSign className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">Sem extratos disponíveis</p>
            <p className="text-xs text-muted-foreground max-w-xs">
              Os extratos aparecem aqui após o fecho mensal de cada imóvel.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {statementsWithData.map((stmt) => {
              const statusInfo = STATUS_CONFIG[stmt.status];
              const StatusIcon = statusInfo.icon;
              const isExpanded = expandedMes === stmt.mesKey;

              return (
                <Card key={stmt.mesKey} className="border-border shadow-none overflow-hidden">
                  {/* Header row */}
                  <button
                    className="w-full text-left"
                    onClick={() => setExpandedMes(isExpanded ? null : stmt.mesKey)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center gap-4">
                        {/* Month */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-foreground capitalize">
                              {mesLabel(stmt.mesKey)}
                            </p>
                            <span className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                              statusInfo.className
                            )}>
                              <StatusIcon className="h-3 w-3" />
                              {statusInfo.label}
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            Depósito previsto: {stmt.dataDeposito}
                          </p>
                        </div>

                        {/* Summary numbers */}
                        <div className="hidden sm:flex items-center gap-6 text-xs shrink-0">
                          <div className="text-center">
                            <p className="text-muted-foreground">Receita</p>
                            <p className="font-semibold text-foreground">{fmt(stmt.receitaTotal)}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-muted-foreground">Repasse</p>
                            <p className="font-semibold text-emerald-600">{fmt(stmt.repasseTotal)}</p>
                          </div>
                        </div>

                        {/* Mobile summary */}
                        <div className="sm:hidden text-right shrink-0">
                          <p className="text-sm font-semibold text-emerald-600">{fmt(stmt.repasseTotal)}</p>
                          <p className="text-[11px] text-muted-foreground">repasse</p>
                        </div>

                        <ChevronDown className={cn(
                          "h-4 w-4 text-muted-foreground shrink-0 transition-transform",
                          isExpanded && "rotate-180"
                        )} />
                      </div>
                    </CardContent>
                  </button>

                  {/* Expanded details */}
                  {isExpanded && (
                    <div className="border-t border-border">
                      <div className="p-4 space-y-4">
                        {/* Summary row */}
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                          {[
                            { label: "Receita Bruta", value: fmt(stmt.receitaTotal), color: "text-foreground" },
                            { label: "Despesas", value: fmt(stmt.despesasTotal + stmt.taxaGestoraTotal), color: "text-muted-foreground" },
                            { label: "Taxa Gestora", value: fmt(stmt.taxaGestoraTotal), color: "text-muted-foreground" },
                            { label: "Repasse", value: fmt(stmt.repasseTotal), color: "text-emerald-600 font-bold" },
                          ].map(({ label, value, color }) => (
                            <div key={label} className="rounded-lg bg-muted/50 p-3 text-center">
                              <p className="text-[10px] text-muted-foreground">{label}</p>
                              <p className={cn("text-sm font-semibold mt-0.5", color)}>{value}</p>
                            </div>
                          ))}
                        </div>

                        {/* Per-property breakdown */}
                        {stmt.imovelBreakdown.length > 1 && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                              Por Imóvel
                            </p>
                            <div className="divide-y divide-border rounded-lg border border-border overflow-hidden">
                              {stmt.imovelBreakdown.map((prop) => (
                                <div key={prop.id} className="flex items-center gap-3 px-3 py-2.5 bg-background">
                                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-muted shrink-0">
                                    <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-xs font-medium text-foreground truncate">{prop.nome}</p>
                                    <p className="text-[10px] text-muted-foreground">
                                      {prop.noitesOcupadas} noites · {prop.ocupacao}% ocupação · ADR {fmt(prop.adr)}
                                    </p>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <p className="text-xs font-semibold text-foreground">{fmt(prop.receitaBruta)}</p>
                                    <p className="text-[10px] text-emerald-600 font-medium">{fmt(prop.repasse)} repasse</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* DRE summary */}
                        <div className="space-y-1">
                          <Separator />
                          {[
                            { label: "Receita Bruta", valor: stmt.receitaTotal, tipo: "receita" as const },
                            { label: "(-) Despesas do Imóvel", valor: -(stmt.despesasTotal), tipo: "despesa" as const },
                            { label: `(-) Taxa Gestora`, valor: -(stmt.taxaGestoraTotal), tipo: "despesa" as const },
                            { label: "(=) Repasse ao Proprietário", valor: stmt.repasseTotal, tipo: "repasse" as const },
                          ].map((linha, idx) => (
                            <div key={idx} className={cn(
                              "flex justify-between px-3 py-1.5 rounded-md text-xs",
                              linha.tipo === "repasse" && "bg-emerald-500/6 border border-emerald-500/15 font-semibold text-emerald-700"
                            )}>
                              <span className={cn(
                                linha.tipo === "receita" && "font-medium text-foreground",
                                linha.tipo === "despesa" && "text-muted-foreground",
                              )}>
                                {linha.label}
                              </span>
                              <span className={cn(
                                "font-semibold tabular-nums",
                                linha.valor > 0 ? "text-foreground" : "text-muted-foreground",
                                linha.tipo === "repasse" && "text-emerald-700",
                              )}>
                                {fmt(Math.abs(linha.valor))}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
