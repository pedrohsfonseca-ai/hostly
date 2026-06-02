"use client";

import { useState, useMemo, useEffect } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  DollarSign,
  TrendingUp,
  BedDouble,
  Hotel,
  ChevronDown,
} from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import {
  getMesOptions,
  mesLabel,
  computeOwnerKPIs,
  computeOwnerHistory,
  computeOwnerDRE,
} from "@/lib/owner-data";
import {
  fetchProprietarios,
  fetchRepassesMensais,
  fetchImoveis,
  fetchDespesasByImoveis,
  type ProprietarioRow,
  type RepasseRow,
  type ImoveiRow,
  type DespesaOwnerRow,
} from "@/lib/queries";
import { cn } from "@/lib/utils";

function fmt(v: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  }).format(v);
}

function Dropdown({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value) ?? options[0];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((p) => !p)}
        className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent transition-colors"
      >
        {selected?.label}
        <ChevronDown className={cn("h-3 w-3 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-20 mt-1 min-w-[180px] rounded-lg border border-border bg-popover shadow-lg py-1">
            {options.map((opt) => (
              <button
                key={opt.value}
                onClick={() => { onChange(opt.value); setOpen(false); }}
                className={cn(
                  "w-full px-3 py-1.5 text-left text-xs transition-colors hover:bg-accent",
                  opt.value === value && "bg-accent/60 font-medium"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-popover p-3 shadow-md text-xs">
      <p className="font-semibold text-foreground mb-1.5">{label}</p>
      {payload.map((entry: any) => (
        <div key={entry.dataKey} className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full" style={{ background: entry.color }} />
          <span className="text-muted-foreground">{entry.name}:</span>
          <span className="font-medium text-foreground">{fmt(entry.value)}</span>
        </div>
      ))}
    </div>
  );
};

export default function ProprietarioFinanceiroPage() {
  const { currentOwner } = useAuth();

  const defaultMes = new Date().toISOString().slice(0, 7);
  const [selectedMes, setSelectedMes] = useState(defaultMes);

  const [proprietarios, setProprietarios] = useState<ProprietarioRow[]>([]);
  const [repasses, setRepasses] = useState<RepasseRow[]>([]);
  const [imoveis, setImoveis] = useState<ImoveiRow[]>([]);
  const [despesas, setDespesas] = useState<DespesaOwnerRow[]>([]);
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

  // Fetch despesas whenever owner imoveis or selected month changes
  const ownerImovelIds = useMemo(
    () => imoveis.filter((im) => owner?.imoveisIds?.includes(im.id)).map((im) => im.id),
    [imoveis, owner]
  );
  useEffect(() => {
    if (ownerImovelIds.length === 0) return;
    fetchDespesasByImoveis(ownerImovelIds, selectedMes)
      .then(setDespesas)
      .catch(() => {});
  }, [ownerImovelIds.join(","), selectedMes]);

  const mesOptions = getMesOptions();
  const currentMesLabel = mesOptions.find((m) => m.value === selectedMes)?.label ?? mesLabel(selectedMes);

  const kpis = useMemo(
    () => owner ? computeOwnerKPIs(repasses, owner, selectedMes) : null,
    [repasses, owner, selectedMes]
  );
  const history = useMemo(
    () => owner ? computeOwnerHistory(repasses, owner) : [],
    [repasses, owner]
  );
  const dre = useMemo(
    () => owner ? computeOwnerDRE(repasses, owner, selectedMes) : [],
    [repasses, owner, selectedMes]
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

  if (!owner || !kpis) return null;

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        title="Financeiro"
        description="Receitas, despesas e repasses detalhados"
        actions={
          <Dropdown options={mesOptions} value={selectedMes} onChange={setSelectedMes} />
        }
      />

      <main className="flex-1 overflow-auto p-5 space-y-5">
        {/* KPIs */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              label: "Receita Bruta",
              value: fmt(kpis.receitaBruta),
              icon: DollarSign,
              iconBg: "bg-primary/8",
              iconColor: "text-primary",
            },
            {
              label: "Repasse Total",
              value: fmt(kpis.repasse),
              icon: TrendingUp,
              iconBg: "bg-success/8",
              iconColor: "text-success",
            },
            {
              label: "Ocupação Média",
              value: `${kpis.avgOccupancy}%`,
              icon: BedDouble,
              iconBg: "bg-info/8",
              iconColor: "text-info",
            },
            {
              label: "ADR Médio",
              value: fmt(kpis.avgADR),
              icon: Hotel,
              iconBg: "bg-warning/8",
              iconColor: "text-warning",
            },
          ].map(({ label, value, icon: Icon, iconBg, iconColor }) => (
            <Card key={label} className="border-border shadow-none">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] text-muted-foreground font-medium">{label}</p>
                    <p className="mt-1.5 text-xl font-semibold text-foreground">{value}</p>
                  </div>
                  <div className={cn("flex h-8 w-8 items-center justify-center rounded-md", iconBg)}>
                    <Icon className={cn("h-4 w-4", iconColor)} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* History Chart */}
        <Card className="border-border shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Evolução — Últimos 6 Meses</CardTitle>
            <CardDescription className="text-xs">Receita bruta vs repasse ao proprietário</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={history} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="finGradBruto" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-chart-1)" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="finGradRepasse" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-chart-2)" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="var(--color-chart-2)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis
                  dataKey="mes"
                  tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v / 1000}k`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="bruto"
                  name="Receita Bruta"
                  stroke="var(--color-chart-1)"
                  strokeWidth={2}
                  fill="url(#finGradBruto)"
                />
                <Area
                  type="monotone"
                  dataKey="repasse"
                  name="Repasse"
                  stroke="var(--color-chart-2)"
                  strokeWidth={2}
                  fill="url(#finGradRepasse)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* DRE */}
        <Card className="border-border shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">DRE — {currentMesLabel}</CardTitle>
            <CardDescription className="text-xs">Demonstrativo de resultado do exercício</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-1">
              {dre.map((linha, idx) => (
                <div key={idx}>
                  {linha.tipo === "resultado" && <Separator className="my-2" />}
                  {linha.tipo === "repasse" && <Separator className="my-2" />}
                  <div
                    className={cn(
                      "flex items-center justify-between rounded-md px-3 py-2.5",
                      linha.tipo === "resultado" && "bg-primary/4",
                      linha.tipo === "repasse" && "bg-success/6 border border-success/15",
                    )}
                  >
                    <span
                      className={cn(
                        "text-sm",
                        linha.tipo === "receita" && "font-medium text-foreground",
                        linha.tipo === "despesa" && "text-muted-foreground",
                        linha.tipo === "resultado" && "font-semibold text-primary text-xs",
                        linha.tipo === "repasse" && "font-semibold text-success",
                      )}
                    >
                      {linha.item}
                    </span>
                    <span
                      className={cn(
                        "font-semibold tabular-nums",
                        linha.valor > 0 ? "text-sm text-foreground" : "text-sm text-muted-foreground",
                        linha.tipo === "resultado" && "text-primary text-xs",
                        linha.tipo === "repasse" && "text-success text-base",
                      )}
                    >
                      {fmt(Math.abs(linha.valor))}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {dre.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                Sem dados financeiros para {currentMesLabel}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Despesas itemizadas */}
        <Card className="border-border shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Despesas — {currentMesLabel}</CardTitle>
            <CardDescription className="text-xs">Lançamentos detalhados do imóvel no período</CardDescription>
          </CardHeader>
          <CardContent className="pt-0 px-0">
            {despesas.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Nenhuma despesa registada para {currentMesLabel}
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-5 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60">
                      Data / Descrição
                    </th>
                    <th className="px-5 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60">
                      Valor
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {despesas.map((d) => (
                    <tr key={d.id}>
                      <td className="px-5 py-3">
                        <p className="text-[11px] text-muted-foreground mb-0.5">
                          {new Date(d.data + "T12:00:00").toLocaleDateString("pt-BR", {
                            day: "2-digit", month: "short", year: "2-digit",
                          })}
                        </p>
                        <p className="text-[13px] text-foreground">{d.descricao}</p>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <span className="text-[13px] font-semibold text-foreground">
                          {fmt(d.valor)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border bg-muted/30">
                    <td className="px-5 py-2.5 text-[12px] font-semibold text-foreground">Total</td>
                    <td className="px-5 py-2.5 text-right text-[13px] font-bold text-foreground">
                      {fmt(despesas.reduce((s, d) => s + d.valor, 0))}
                    </td>
                  </tr>
                </tfoot>
              </table>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
