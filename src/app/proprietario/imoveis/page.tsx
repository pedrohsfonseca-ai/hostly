"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building2, Star, BedDouble, DollarSign, TrendingUp } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import {
  fetchProprietarios,
  fetchRepassesMensais,
  fetchImoveis,
  type ProprietarioRow,
  type RepasseRow,
  type ImoveiRow,
} from "@/lib/queries";
import { computeOwnerPropertyBreakdown } from "@/lib/owner-data";
import { cn } from "@/lib/utils";

function fmt(v: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  }).format(v);
}

const STATUS_STYLES: Record<string, { label: string; className: string }> = {
  ativo: { label: "Ativo", className: "bg-emerald-100 text-emerald-700" },
  inativo: { label: "Inativo", className: "bg-red-100 text-red-700" },
  manutencao: { label: "Manutenção", className: "bg-amber-100 text-amber-700" },
};

export default function ProprietarioImoveisPage() {
  const { currentOwner } = useAuth();

  const defaultMes = new Date().toISOString().slice(0, 7);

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

  const properties = useMemo(
    () => owner ? computeOwnerPropertyBreakdown(repasses, imoveis, owner, defaultMes) : [],
    [repasses, imoveis, owner, defaultMes]
  );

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

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        title="Meus Imóveis"
        description={`${properties.length} imóve${properties.length !== 1 ? "is" : "l"} sob gestão`}
      />

      <main className="flex-1 overflow-auto p-5">
        {properties.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
              <Building2 className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">Nenhum imóvel cadastrado</p>
            <p className="text-xs text-muted-foreground max-w-xs">
              Contacte a sua gestora para associar imóveis à sua conta.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {properties.map((prop) => {
              const statusInfo = STATUS_STYLES[prop.status] ?? {
                label: prop.status,
                className: "bg-muted text-muted-foreground",
              };
              return (
                <Link key={prop.id} href={`/proprietario/imoveis/${prop.id}`} className="group block">
                <Card className="border-border shadow-none overflow-hidden transition-shadow group-hover:shadow-md">
                  {/* Photo */}
                  <div className="relative h-40 w-full bg-muted">
                    {prop.foto ? (
                      <img
                        src={prop.foto}
                        alt={prop.nome}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Building2 className="h-8 w-8 text-muted-foreground/40" />
                      </div>
                    )}
                    {/* Status badge */}
                    <div className="absolute top-2 left-2">
                      <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", statusInfo.className)}>
                        {statusInfo.label}
                      </span>
                    </div>
                    {/* Platform badge */}
                    {prop.plataforma && (
                      <div className="absolute top-2 right-2">
                        <Badge variant="secondary" className="text-[10px] bg-background/90">
                          {prop.plataforma}
                        </Badge>
                      </div>
                    )}
                  </div>

                  <CardContent className="p-4 space-y-3">
                    {/* Name + location */}
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground leading-tight">{prop.nome}</p>
                        {prop.avaliacao && (
                          <div className="flex items-center gap-1 shrink-0">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            <span className="text-xs font-semibold text-foreground">{prop.avaliacao}</span>
                          </div>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {prop.bairro}{prop.cidade ? ` · ${prop.cidade}` : ""}
                      </p>
                    </div>

                    {/* Metrics */}
                    <div className="grid grid-cols-3 gap-2 pt-1 border-t border-border">
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 mb-0.5">
                          <DollarSign className="h-3 w-3 text-muted-foreground" />
                          <span className="text-[10px] text-muted-foreground">Receita</span>
                        </div>
                        <p className="text-xs font-semibold text-foreground">
                          {prop.receitaBruta > 0 ? fmt(prop.receitaBruta) : "—"}
                        </p>
                      </div>
                      <div className="text-center border-x border-border">
                        <div className="flex items-center justify-center gap-1 mb-0.5">
                          <BedDouble className="h-3 w-3 text-muted-foreground" />
                          <span className="text-[10px] text-muted-foreground">Ocupação</span>
                        </div>
                        <p className={cn(
                          "text-xs font-semibold",
                          prop.ocupacao >= 75 ? "text-emerald-600"
                          : prop.ocupacao >= 55 ? "text-amber-600"
                          : prop.ocupacao > 0 ? "text-red-500"
                          : "text-muted-foreground"
                        )}>
                          {prop.ocupacao > 0 ? `${prop.ocupacao}%` : "—"}
                        </p>
                      </div>
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 mb-0.5">
                          <TrendingUp className="h-3 w-3 text-muted-foreground" />
                          <span className="text-[10px] text-muted-foreground">Repasse</span>
                        </div>
                        <p className="text-xs font-semibold text-emerald-600">
                          {prop.repasse > 0 ? fmt(prop.repasse) : "—"}
                        </p>
                      </div>
                    </div>

                    {/* ADR */}
                    {prop.adr > 0 && (
                      <p className="text-[11px] text-muted-foreground text-center">
                        Diária média: <span className="font-medium text-foreground">{fmt(prop.adr)}</span>
                        {prop.noitesOcupadas > 0 && (
                          <> · <span className="font-medium text-foreground">{prop.noitesOcupadas} noite{prop.noitesOcupadas > 1 ? "s" : ""}</span></>
                        )}
                      </p>
                    )}
                  </CardContent>
                </Card>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
