"use client";

import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import {
  TrendingUp,
  DollarSign,
  Percent,
  CalendarX,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  Building2,
} from "lucide-react";
import { proprietarioData } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  }).format(value);
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border border-border bg-popover p-3 shadow-md text-xs">
        <p className="font-semibold text-foreground mb-1.5">{label}</p>
        {payload.map((entry: any) => (
          <div key={entry.dataKey} className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full" style={{ background: entry.color }} />
            <span className="text-muted-foreground">{entry.name}:</span>
            <span className="font-medium text-foreground">{formatCurrency(entry.value)}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function ProprietarioDashboard() {
  const { metricas, dre, faturamentoMensal } = proprietarioData;

  const dreReceita = dre.filter((d) => d.tipo === "receita");
  const dreDespesas = dre.filter((d) => d.tipo === "despesa");
  const dreResultados = dre.filter((d) => d.tipo === "resultado" || d.tipo === "repasse");

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        title="Visão Geral"
        description="Performance dos seus imóveis — Março 2026"
        actions={
          <div className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-medium text-emerald-600">
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Dados atualizados
          </div>
        }
      />

      <main className="flex-1 overflow-auto p-5 space-y-5">
        {/* Boas vindas */}
        <div className="rounded-xl border border-primary/15 bg-primary/4 px-5 py-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-primary/70 font-medium">Olá, Carlos</p>
              <p className="mt-0.5 text-sm font-semibold text-foreground">
                Seus imóveis geraram{" "}
                <span className="text-primary">{formatCurrency(metricas.faturamentoBrutoMes)}</span>{" "}
                este mês
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Building2 className="h-3.5 w-3.5" />
              <span>{proprietarioData.imoveis.length} imóveis</span>
            </div>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card className="border-border shadow-none">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] text-muted-foreground font-medium">Receita Bruta</p>
                  <p className="mt-1.5 text-xl font-semibold text-foreground">
                    {formatCurrency(metricas.faturamentoBrutoMes)}
                  </p>
                  <div className="mt-1 flex items-center gap-1 text-[11px] text-emerald-600">
                    <ArrowUpRight className="h-3 w-3" />
                    <span>+6% vs fev</span>
                  </div>
                </div>
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/8">
                  <DollarSign className="h-4 w-4 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border shadow-none">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] text-muted-foreground font-medium">Repasse Líquido</p>
                  <p className="mt-1.5 text-xl font-semibold text-foreground">
                    {formatCurrency(5581)}
                  </p>
                  <div className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                    <span>Após taxas e comissão</span>
                  </div>
                </div>
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-500/8">
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border shadow-none">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] text-muted-foreground font-medium">Rentabilidade</p>
                  <p className="mt-1.5 text-xl font-semibold text-foreground">
                    {metricas.rentabilidade}% a.a.
                  </p>
                  <div className="mt-1 flex items-center gap-1 text-[11px] text-emerald-600">
                    <ArrowUpRight className="h-3 w-3" />
                    <span>Acima da meta (7%)</span>
                  </div>
                </div>
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-amber-500/8">
                  <Percent className="h-4 w-4 text-amber-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border shadow-none">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] text-muted-foreground font-medium">Vacância</p>
                  <p className="mt-1.5 text-xl font-semibold text-foreground">
                    {metricas.vacancia}%
                  </p>
                  <div className="mt-1 flex items-center gap-1 text-[11px] text-emerald-600">
                    <ArrowDownRight className="h-3 w-3" />
                    <span>-4pp vs mês anterior</span>
                  </div>
                </div>
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-500/8">
                  <CalendarX className="h-4 w-4 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          {/* Faturamento histórico */}
          <Card className="lg:col-span-3 border-border shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Histórico de Faturamento</CardTitle>
              <CardDescription className="text-xs">Últimos 6 meses — Bruto vs Líquido</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={faturamentoMensal} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="ownerGradBruto" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-chart-1)" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="ownerGradLiquido" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-chart-2)" stopOpacity={0.15} />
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
                    name="Bruto"
                    stroke="var(--color-chart-1)"
                    strokeWidth={2}
                    fill="url(#ownerGradBruto)"
                  />
                  <Area
                    type="monotone"
                    dataKey="liquido"
                    name="Líquido"
                    stroke="var(--color-chart-2)"
                    strokeWidth={2}
                    fill="url(#ownerGradLiquido)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Forecast */}
          <Card className="lg:col-span-2 border-border shadow-none">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold">Forecast — Abr/2026</CardTitle>
                  <CardDescription className="text-xs">Previsão com reservas confirmadas</CardDescription>
                </div>
                <Sparkles className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent className="pt-0 space-y-4">
              <div className="rounded-xl bg-primary/4 border border-primary/12 p-4 text-center">
                <p className="text-[11px] text-primary/70 font-medium">Faturamento Previsto</p>
                <p className="mt-1 text-2xl font-bold text-primary">
                  {formatCurrency(metricas.forecastMes)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  +23% vs março
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Reservas confirmadas</span>
                  <span className="font-medium text-foreground">{formatCurrency(8400)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Em negociação</span>
                  <span className="font-medium text-foreground">{formatCurrency(2800)}</span>
                </div>
                <Separator />
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Vacância estimada</span>
                  <span className="font-medium text-foreground">14%</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Taxa de ocupação</span>
                  <span className="font-medium text-emerald-600">86%</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* DRE */}
        <Card className="border-border shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Demonstrativo de Resultado — Março 2026</CardTitle>
            <CardDescription className="text-xs">
              Composição completa do faturamento e despesas do mês
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-1">
              {dre.map((linha, idx) => (
                <div key={idx}>
                  {linha.tipo === "resultado" && <Separator className="my-2" />}
                  {linha.tipo === "repasse" && <Separator className="my-2" />}
                  <div
                    className={cn(
                      "flex items-center justify-between rounded-md px-3 py-2",
                      linha.tipo === "resultado" && "bg-primary/4",
                      linha.tipo === "repasse" && "bg-emerald-500/6 border border-emerald-500/15",
                    )}
                  >
                    <span
                      className={cn(
                        "text-xs",
                        linha.tipo === "receita" && "font-medium text-foreground",
                        linha.tipo === "despesa" && "text-muted-foreground",
                        linha.tipo === "resultado" && "font-semibold text-primary text-[11px]",
                        linha.tipo === "repasse" && "font-semibold text-emerald-700",
                      )}
                    >
                      {linha.item}
                    </span>
                    <span
                      className={cn(
                        "text-xs font-semibold tabular-nums",
                        linha.valor > 0 ? "text-foreground" : "text-muted-foreground",
                        linha.tipo === "resultado" && "text-primary",
                        linha.tipo === "repasse" && "text-emerald-700 text-sm",
                      )}
                    >
                      {formatCurrency(linha.valor)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Despesas breakdown */}
        <Card className="border-border shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Detalhamento de Despesas</CardTitle>
            <CardDescription className="text-xs">Por categoria — Março 2026</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2.5">
              {[
                { label: "Taxa Airbnb", valor: metricas.taxaAirbnb, cor: "bg-primary" },
                { label: "Limpeza", valor: metricas.limpeza, cor: "bg-chart-2" },
                { label: "Manutenção", valor: metricas.manutencao, cor: "bg-chart-3" },
                { label: "Condomínio", valor: metricas.condominio, cor: "bg-chart-4" },
              ].map((item) => {
                const total = metricas.taxaAirbnb + metricas.limpeza + metricas.manutencao + metricas.condominio;
                const pct = Math.round((item.valor / total) * 100);
                return (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{item.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">{pct}%</span>
                        <span className="font-medium text-foreground w-16 text-right">
                          {formatCurrency(item.valor)}
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted">
                      <div
                        className={cn("h-1.5 rounded-full", item.cor)}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
