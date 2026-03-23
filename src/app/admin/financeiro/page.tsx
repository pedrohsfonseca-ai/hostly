"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AreaChart, Area,
  LineChart, Line,
  BarChart, Bar,
  XAxis, YAxis,
  CartesianGrid, Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  DollarSign, TrendingUp, CalendarCheck, BarChart2,
  ArrowUpRight, ArrowDownRight, Receipt, Wrench,
  Wifi, Home, Sparkles, Tag, Plus, ChevronDown,
} from "lucide-react";
import {
  historicoFinanceiro, breakdownImoveis, imoveis, imoveisMetricas, reservas,
  despesas, despesaCategoriaLabels,
  type DespesaCategoria,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";

/* ─── helpers ─────────────────────────────────────────── */
function fmt(v: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0 }).format(v);
}
function fmtK(v: number) { return `${(v / 1000).toFixed(1)}k`; }
function diffDays(a: string, b: string) {
  return Math.round((new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / 86400000);
}

/* ─── Tabs ────────────────────────────────────────────── */
type Tab = "visao-geral" | "despesas" | "previsao";


/* ─── Custom Tooltip ──────────────────────────────────── */
const CustomTooltip = ({ active, payload, label, currency = true }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2.5 shadow-md text-xs">
      <p className="font-semibold text-foreground mb-1.5">{label}</p>
      {payload.map((e: any) => (
        <div key={e.dataKey} className="flex items-center gap-2">
          <div className="h-1.5 w-1.5 rounded-full shrink-0" style={{ background: e.color }} />
          <span className="text-muted-foreground">{e.name}:</span>
          <span className="font-medium text-foreground">
            {currency ? fmt(e.value) : `${e.value}%`}
          </span>
        </div>
      ))}
    </div>
  );
};

/* ─── KPI card ────────────────────────────────────────── */
function KpiCard({
  title, value, sub, icon: Icon, trend,
}: {
  title: string; value: string; sub: string;
  icon: React.ElementType; trend?: "up" | "down";
}) {
  return (
    <Card className="border-border shadow-none">
      <CardContent className="px-4 py-4">
        <div className="flex items-start justify-between mb-2">
          <p className="text-[12px] font-medium text-muted-foreground">{title}</p>
          <Icon className="h-[14px] w-[14px] text-muted-foreground/40 mt-0.5" />
        </div>
        <p className="text-[24px] font-semibold tracking-tight text-foreground leading-none mb-2">{value}</p>
        <div className="flex items-center gap-1">
          {trend === "up"   && <ArrowUpRight   className="h-3 w-3 text-[var(--color-chart-1)]" />}
          {trend === "down" && <ArrowDownRight  className="h-3 w-3 text-destructive" />}
          <p className="text-[11.5px] text-muted-foreground">{sub}</p>
        </div>
      </CardContent>
    </Card>
  );
}

/* ─── Chart Section header ────────────────────────────── */
function ChartHeader({ title, desc, legend }: {
  title: string; desc: string;
  legend?: { label: string; color: string }[];
}) {
  return (
    <div className="flex items-start justify-between px-5 pt-5 pb-0">
      <div>
        <CardTitle className="text-[14px] font-semibold text-foreground">{title}</CardTitle>
        <CardDescription className="mt-0.5 text-[12px]">{desc}</CardDescription>
      </div>
      {legend && (
        <div className="flex items-center gap-3 text-[11.5px] text-muted-foreground">
          {legend.map((l) => (
            <span key={l.label} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: l.color }} />
              {l.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Despesa categoria config ────────────────────────── */
const categoriaCfg: Record<DespesaCategoria, { label: string; icon: React.ElementType; color: string; badge: string }> = {
  limpeza:         { label: "Limpeza",         icon: Sparkles, color: "var(--color-chart-1)", badge: "bg-[var(--color-chart-1)]/10 text-[oklch(0.42_0.17_160)] border-[var(--color-chart-1)]/20" },
  manutencao:      { label: "Manutenção",       icon: Wrench,   color: "var(--color-chart-2)", badge: "bg-[var(--color-chart-2)]/10 text-[oklch(0.52_0.16_85)] border-[var(--color-chart-2)]/20" },
  taxa_plataforma: { label: "Taxa Plataforma",  icon: Tag,      color: "var(--color-chart-3)", badge: "bg-[var(--color-chart-3)]/10 text-[oklch(0.42_0.18_250)] border-[var(--color-chart-3)]/20" },
  condominio:      { label: "Condomínio",       icon: Home,     color: "var(--color-chart-4)", badge: "bg-[var(--color-chart-4)]/10 text-muted-foreground border-[var(--color-chart-4)]/20" },
  internet:        { label: "Internet/TV",      icon: Wifi,     color: "var(--color-chart-5)", badge: "bg-[var(--color-chart-5)]/10 text-muted-foreground border-[var(--color-chart-5)]/20" },
  outros:          { label: "Outros",           icon: Receipt,  color: "var(--color-muted-foreground)", badge: "bg-muted text-muted-foreground border-border" },
};

/* ─── Previsão data ───────────────────────────────────── */
const TODAY = "2026-03-22";

function buildPrevisao() {
  const meses = [
    { key: "Abr/26", start: "2026-04-01", end: "2026-04-30", dias: 30, occ: 68 },
    { key: "Mai/26", start: "2026-05-01", end: "2026-05-31", dias: 31, occ: 72 },
    { key: "Jun/26", start: "2026-06-01", end: "2026-06-30", dias: 30, occ: 76 },
  ];

  const avgAdr = Math.round(
    Object.values({ "1": 185, "2": 162, "3": 208, "4": 228, "5": 198 })
      .reduce((a, b) => a + b, 0) / 5
  );

  return meses.map(({ key, start, end, dias, occ }) => {
    // Confirmed from reservas
    const confirmed = reservas.filter(
      (r) => r.status !== "cancelada" && r.status !== "concluída" &&
             r.checkin < end && r.checkout > start
    );
    const confirmedValor   = confirmed.reduce((s, r) => s + r.valor, 0);
    const confirmedNights  = confirmed.reduce((s, r) => {
      const s1 = r.checkin > start ? r.checkin : start;
      const e1 = r.checkout < end  ? r.checkout : end;
      return s + Math.max(0, diffDays(s1, e1));
    }, 0);

    const totalNights   = imoveis.length * dias;
    const projNights    = Math.round(totalNights * occ / 100) - confirmedNights;
    const projValor     = Math.max(0, projNights * avgAdr);

    return {
      mes: key,
      confirmado: confirmedValor,
      projetado:  projValor,
      total:      confirmedValor + projValor,
      noitesConfirmadas: confirmedNights,
      noitesProjetadas:  projNights,
      noitesTotais:      totalNights,
      occupancyPrevisto: occ,
    };
  });
}

/* ─── Page ─────────────────────────────────────────────── */
export default function FinanceiroPage() {
  const [tab, setTab]       = useState<Tab>("visao-geral");
  const [period, setPeriod] = useState(6);

  // ── Visão Geral ──
  const data      = historicoFinanceiro.slice(-period);
  const lastMonth = data[data.length - 1];
  const prevMonth = data[data.length - 2];
  const avgAdr       = Math.round(data.reduce((a, d) => a + d.adr, 0) / data.length);
  const avgOccupancy = Math.round(data.reduce((a, d) => a + d.occupancy, 0) / data.length);
  const avgRevpar    = Math.round(data.reduce((a, d) => a + d.revpar, 0) / data.length);
  const totalBruto   = data.reduce((a, d) => a + d.bruto, 0);
  const adrDelta     = lastMonth.adr - prevMonth.adr;
  const occDelta     = lastMonth.occupancy - prevMonth.occupancy;
  const kpiTrend     = data.map((d) => ({ mes: d.mes, ADR: d.adr, RevPAR: d.revpar }));
  const maxBruto     = Math.max(...breakdownImoveis.map((b) => b.bruto));

  // ── Despesas ──
  const MESES_DESPESAS = ["2026-01", "2026-02", "2026-03"];
  const MES_LABELS: Record<string, string> = { "2026-01": "Jan/26", "2026-02": "Fev/26", "2026-03": "Mar/26" };
  const [mesDespesa, setMesDespesa] = useState("2026-03");
  const [filterCat, setFilterCat]   = useState<DespesaCategoria | "todas">("todas");

  const despesasMes = despesas.filter((d) => d.data.startsWith(mesDespesa));
  const despesasFiltradas = filterCat === "todas"
    ? despesasMes
    : despesasMes.filter((d) => d.categoria === filterCat);

  const totalDespesasMes = despesasMes.reduce((s, d) => s + d.valor, 0);

  // Receita bruta do mês selecionado
  const receitaMesKey = mesDespesa === "2026-03" ? "Mar" : mesDespesa === "2026-02" ? "Fev" : "Jan";
  const receitaMes = historicoFinanceiro.find((h) => h.mes.startsWith(receitaMesKey))?.bruto ?? 0;
  const margemReal = receitaMes > 0 ? Math.round(((receitaMes - totalDespesasMes) / receitaMes) * 100) : 0;

  // Despesas por categoria (para chart)
  const catTotais = Object.keys(categoriaCfg).map((cat) => ({
    name: categoriaCfg[cat as DespesaCategoria].label,
    valor: despesasMes.filter((d) => d.categoria === cat).reduce((s, d) => s + d.valor, 0),
    color: categoriaCfg[cat as DespesaCategoria].color,
  })).filter((c) => c.valor > 0).sort((a, b) => b.valor - a.valor);

  // Histórico de despesas por mês (para o gráfico de linha)
  const despesasHistorico = MESES_DESPESAS.map((m) => ({
    mes: MES_LABELS[m],
    total: despesas.filter((d) => d.data.startsWith(m)).reduce((s, d) => s + d.valor, 0),
  }));

  // ── Previsão ──
  const previsao = buildPrevisao();
  const totalConfirmado = previsao.reduce((s, p) => s + p.confirmado, 0);
  const totalProjetado  = previsao.reduce((s, p) => s + p.projetado, 0);
  const totalNoitesConf = previsao.reduce((s, p) => s + p.noitesConfirmadas, 0);

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        breadcrumb="Admin"
        title="Financeiro & Analytics"
        description="Métricas de performance, despesas e previsão de receita"
      />

      <main className="flex-1 overflow-auto p-6 space-y-5">

        {/* ── Tab bar ── */}
        <div className="flex items-center gap-1 border-b border-border mb-2">
          {(["visao-geral", "despesas", "previsao"] as Tab[]).map((t) => {
            const labels: Record<Tab, string> = {
              "visao-geral": "Visão Geral",
              "despesas":    "Despesas",
              "previsao":    "Previsão de Receita",
            };
            return (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cn(
                  "px-4 py-2.5 text-[13px] font-medium border-b-2 transition-colors -mb-px",
                  tab === t
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {labels[t]}
              </button>
            );
          })}
        </div>

        {/* ════════════════════════════════════════════════
            TAB 1 — VISÃO GERAL
            ════════════════════════════════════════════════ */}
        {tab === "visao-geral" && (
          <>
            {/* Period selector */}
            <div className="flex items-center gap-2">
              <span className="text-[12px] text-muted-foreground font-medium">Período:</span>
              <div className="relative">
                <select
                  value={period}
                  onChange={(e) => setPeriod(Number(e.target.value))}
                  className="appearance-none cursor-pointer rounded-md border border-border bg-background pl-3 pr-7 py-1.5 text-[12px] font-medium text-foreground hover:bg-muted transition-colors focus:outline-none"
                >
                  <option value={3}>3 meses</option>
                  <option value={6}>6 meses</option>
                  <option value={12}>12 meses</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              </div>
            </div>

            {/* KPI row */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <KpiCard title="Receita Bruta (período)" value={fmt(totalBruto)}       sub={`${data.length} meses acumulados`}                     icon={DollarSign}  trend="up" />
              <KpiCard title="ADR Médio"               value={fmt(avgAdr)}            sub={`${adrDelta >= 0 ? "+" : ""}${fmt(adrDelta)} vs mês ant.`} icon={TrendingUp}  trend={adrDelta >= 0 ? "up" : "down"} />
              <KpiCard title="RevPAR Médio"            value={fmt(avgRevpar)}         sub="Receita por dia disponível"                              icon={BarChart2} />
              <KpiCard title="Ocupação Média"          value={`${avgOccupancy}%`}     sub={`${occDelta >= 0 ? "+" : ""}${occDelta}pp vs mês ant.`}  icon={CalendarCheck} trend={occDelta >= 0 ? "up" : "down"} />
            </div>

            {/* Charts row */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card className="border-border shadow-none">
                <CardHeader className="p-0">
                  <ChartHeader title="Faturamento" desc="Bruto vs Líquido no período"
                    legend={[{ label: "Bruto", color: "var(--color-chart-1)" }, { label: "Líquido", color: "var(--color-chart-2)" }]} />
                </CardHeader>
                <CardContent className="px-2 pb-4 pt-4">
                  <ResponsiveContainer width="100%" height={210}>
                    <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gB" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor="var(--color-chart-1)" stopOpacity={0.12} />
                          <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gL" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor="var(--color-chart-2)" stopOpacity={0.12} />
                          <stop offset="95%" stopColor="var(--color-chart-2)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                      <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-inter)" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-inter)" }} axisLine={false} tickLine={false} tickFormatter={fmtK} />
                      <Tooltip content={<CustomTooltip />} />
                      <Area type="monotone" dataKey="bruto"   name="Bruto"   stroke="var(--color-chart-1)" strokeWidth={1.5} fill="url(#gB)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                      <Area type="monotone" dataKey="liquido" name="Líquido" stroke="var(--color-chart-2)" strokeWidth={1.5} fill="url(#gL)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border-border shadow-none">
                <CardHeader className="p-0">
                  <ChartHeader title="ADR & RevPAR" desc="Métricas de precificação no período"
                    legend={[{ label: "ADR", color: "var(--color-chart-3)" }, { label: "RevPAR", color: "var(--color-chart-4)" }]} />
                </CardHeader>
                <CardContent className="px-2 pb-4 pt-4">
                  <ResponsiveContainer width="100%" height={210}>
                    <LineChart data={kpiTrend} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                      <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-inter)" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-inter)" }} axisLine={false} tickLine={false} tickFormatter={(v) => `R$${v}`} />
                      <Tooltip content={<CustomTooltip />} />
                      <Line type="monotone" dataKey="ADR"    name="ADR"    stroke="var(--color-chart-3)" strokeWidth={1.5} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                      <Line type="monotone" dataKey="RevPAR" name="RevPAR" stroke="var(--color-chart-4)" strokeWidth={1.5} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Ocupação + Breakdown */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
              <Card className="lg:col-span-3 border-border shadow-none">
                <CardHeader className="p-0">
                  <ChartHeader title="Taxa de Ocupação" desc="Percentual de dias ocupados por mês"
                    legend={[{ label: "Ocupação", color: "var(--color-chart-1)" }]} />
                </CardHeader>
                <CardContent className="px-2 pb-4 pt-4">
                  <ResponsiveContainer width="100%" height={190}>
                    <AreaChart data={data} margin={{ top: 4, right: 4, left: -25, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gOcc" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor="var(--color-chart-1)" stopOpacity={0.15} />
                          <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                      <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-inter)" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-inter)" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} domain={[0, 100]} />
                      <Tooltip content={<CustomTooltip currency={false} />} />
                      <Area type="monotone" dataKey="occupancy" name="Ocupação (%)" stroke="var(--color-chart-1)" strokeWidth={1.5} fill="url(#gOcc)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="lg:col-span-2 border-border shadow-none">
                <CardHeader className="px-5 pt-5 pb-0">
                  <CardTitle className="text-[14px] font-semibold text-foreground">Receita por Imóvel</CardTitle>
                  <CardDescription className="text-[12px]">Mês atual — Bruto vs Líquido</CardDescription>
                </CardHeader>
                <CardContent className="px-4 pb-4 pt-4 space-y-2.5">
                  {breakdownImoveis.map((b, i) => (
                    <div key={i}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[12px] font-medium text-foreground truncate max-w-[120px]">{b.nome}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] text-muted-foreground">{b.occupancy}%</span>
                          <span className="text-[12px] font-semibold text-foreground">{fmt(b.bruto)}</span>
                        </div>
                      </div>
                      <div className="relative h-1.5 w-full rounded-full bg-muted overflow-hidden">
                        <div className="absolute left-0 top-0 h-full rounded-full bg-[var(--color-chart-1)]" style={{ width: `${(b.bruto / maxBruto) * 100}%` }} />
                      </div>
                      <div className="relative mt-0.5 h-1 w-full rounded-full bg-muted overflow-hidden">
                        <div className="absolute left-0 top-0 h-full rounded-full bg-[var(--color-chart-2)]/60" style={{ width: `${(b.liquido / maxBruto) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center gap-3 pt-1 text-[10.5px] text-muted-foreground">
                    <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[var(--color-chart-1)]" />Bruto</span>
                    <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[var(--color-chart-2)]/60" />Líquido</span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Tabela mensal */}
            <Card className="border-border shadow-none">
              <CardHeader className="px-5 pt-5 pb-3">
                <CardTitle className="text-[14px] font-semibold text-foreground">Histórico Mensal</CardTitle>
                <CardDescription className="text-[12px]">Detalhamento de todas as métricas por mês</CardDescription>
              </CardHeader>
              <CardContent className="px-3 pb-4">
                <div className="grid grid-cols-7 gap-2 px-3 pb-2 mb-1 border-b border-border">
                  {["Mês", "Bruto", "Líquido", "Margem", "ADR", "RevPAR", "Ocupação"].map((h) => (
                    <p key={h} className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground/60">{h}</p>
                  ))}
                </div>
                <div className="space-y-0">
                  {[...data].reverse().map((d, i) => {
                    const margem = Math.round((d.liquido / d.bruto) * 100);
                    const isLast = i === 0;
                    return (
                      <div key={d.mes} className={cn("grid grid-cols-7 gap-2 rounded-md px-3 py-2.5 hover:bg-muted/50", isLast && "bg-muted/30")}>
                        <p className={cn("text-[13px] font-medium", isLast ? "text-foreground" : "text-muted-foreground")}>
                          {d.mes}{isLast && <span className="ml-1.5 text-[10px] text-[var(--color-chart-1)]">atual</span>}
                        </p>
                        <p className="text-[13px] font-medium text-foreground">{fmt(d.bruto)}</p>
                        <p className="text-[13px] text-muted-foreground">{fmt(d.liquido)}</p>
                        <p className="text-[13px] text-muted-foreground">{margem}%</p>
                        <p className="text-[13px] text-muted-foreground">{fmt(d.adr)}</p>
                        <p className="text-[13px] text-muted-foreground">{fmt(d.revpar)}</p>
                        <div className="flex items-center gap-1.5">
                          <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                            <div className="h-full rounded-full bg-[var(--color-chart-1)]" style={{ width: `${d.occupancy}%` }} />
                          </div>
                          <span className="text-[12px] text-muted-foreground shrink-0">{d.occupancy}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Receita por Imóvel — ranked list */}
            {(() => {
              const sorted = [...imoveis].sort(
                (a, b) => (imoveisMetricas[b.id]?.receitaBruta ?? 0) - (imoveisMetricas[a.id]?.receitaBruta ?? 0)
              );
              const maxReceita = imoveisMetricas[sorted[0]?.id]?.receitaBruta ?? 1;
              const totalReceita = sorted.reduce((s, im) => s + (imoveisMetricas[im.id]?.receitaBruta ?? 0), 0);
              const avgAdrAll   = Math.round(sorted.reduce((s, im) => s + (imoveisMetricas[im.id]?.adr ?? 0), 0) / sorted.length);
              const avgOccAll   = Math.round(sorted.reduce((s, im) => s + (imoveisMetricas[im.id]?.occupancy ?? 0), 0) / sorted.length);
              return (
                <div>
                  <h3 className="text-[14px] font-semibold text-foreground mb-3">Receita por Imóvel</h3>
                  <Card className="border-border shadow-none">
                    <CardContent className="px-0 py-0">
                      {sorted.map((im, idx) => {
                        const m = imoveisMetricas[im.id];
                        const barPct = m ? (m.receitaBruta / maxReceita) * 100 : 0;
                        const occColor = m && m.occupancy > 75 ? "bg-[oklch(0.62_0.17_160)]" : m && m.occupancy >= 50 ? "bg-amber-400" : "bg-destructive";
                        return (
                          <div key={im.id}>
                            <div className="flex items-center gap-3 px-4 py-3">
                              {/* Rank */}
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground">
                                {idx + 1}
                              </span>

                              {/* Thumbnail */}
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={im.foto} alt={im.nome} className="h-8 w-12 rounded-md object-cover shrink-0" />

                              {/* Name + bairro */}
                              <div className="min-w-0 w-28 shrink-0">
                                <p className="text-[13px] font-semibold text-foreground truncate">{im.nome}</p>
                                <p className="text-[11px] text-muted-foreground truncate">{im.bairro}</p>
                              </div>

                              {/* Platform badge */}
                              <span className={cn(
                                "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                                im.plataforma === "Airbnb"
                                  ? "border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400"
                                  : "border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-400"
                              )}>
                                {im.plataforma}
                              </span>

                              {/* Revenue bar */}
                              <div className="flex-1 h-2 rounded-full bg-[var(--color-chart-1)]/20 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[var(--color-chart-1)]"
                                  style={{ width: `${barPct}%` }}
                                />
                              </div>

                              {/* Revenue + ADR */}
                              <div className="shrink-0 text-right w-24">
                                <p className="text-[13px] font-semibold text-foreground">
                                  {m ? fmt(m.receitaBruta) : "—"}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                  {m ? `${fmt(m.adr)}/noite` : "—"}
                                </p>
                              </div>

                              {/* Occupancy dot + % */}
                              <div className="shrink-0 flex items-center gap-1.5">
                                <span className={cn("h-2 w-2 rounded-full shrink-0", occColor)} />
                                <span className="text-[12px] font-medium text-foreground w-8 text-right">
                                  {m ? `${m.occupancy}%` : "—"}
                                </span>
                              </div>
                            </div>
                            {idx < sorted.length - 1 && (
                              <div className="mx-4 border-t border-border" />
                            )}
                          </div>
                        );
                      })}

                      {/* Summary row */}
                      <div className="mx-4 mt-0 border-t border-border pt-3 pb-3 flex items-center gap-6 text-[12px] text-muted-foreground">
                        <span>
                          Total:{" "}
                          <span className="font-semibold text-foreground">{fmt(totalReceita)}</span>
                        </span>
                        <span>
                          ADR médio:{" "}
                          <span className="font-semibold text-foreground">{fmt(avgAdrAll)}/noite</span>
                        </span>
                        <span>
                          Ocupação média:{" "}
                          <span className="font-semibold text-foreground">{avgOccAll}%</span>
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              );
            })()}
          </>
        )}

        {/* ════════════════════════════════════════════════
            TAB 2 — DESPESAS
            ════════════════════════════════════════════════ */}
        {tab === "despesas" && (
          <>
            {/* Toolbar */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[12px] text-muted-foreground font-medium">Mês:</span>
                <div className="relative">
                  <select
                    value={mesDespesa}
                    onChange={(e) => setMesDespesa(e.target.value)}
                    className="appearance-none cursor-pointer rounded-md border border-border bg-background pl-3 pr-7 py-1.5 text-[12px] font-medium text-foreground hover:bg-muted transition-colors focus:outline-none"
                  >
                    {MESES_DESPESAS.map((m) => (
                      <option key={m} value={m}>{MES_LABELS[m]}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </div>
              <button className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-[12.5px] font-medium text-background hover:opacity-80 transition-opacity">
                <Plus className="h-3.5 w-3.5" />
                Nova Despesa
              </button>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <KpiCard title="Total de Despesas"   value={fmt(totalDespesasMes)}   sub={`${despesasMes.length} lançamentos no mês`}       icon={Receipt} />
              <KpiCard title="Receita Bruta"       value={fmt(receitaMes)}          sub={MES_LABELS[mesDespesa]}                          icon={DollarSign} trend="up" />
              <KpiCard title="Resultado Líquido"   value={fmt(receitaMes - totalDespesasMes)} sub="Receita − Despesas operacionais"      icon={TrendingUp}  trend={(receitaMes - totalDespesasMes) > 0 ? "up" : "down"} />
              <KpiCard title="Margem Real"         value={`${margemReal}%`}         sub="Após todos os custos operacionais"               icon={BarChart2} />
            </div>

            {/* Charts row */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">

              {/* Barras por categoria */}
              <Card className="lg:col-span-3 border-border shadow-none">
                <CardHeader className="px-5 pt-5 pb-3">
                  <CardTitle className="text-[14px] font-semibold text-foreground">Despesas por Categoria</CardTitle>
                  <CardDescription className="text-[12px]">{MES_LABELS[mesDespesa]}</CardDescription>
                </CardHeader>
                <CardContent className="px-4 pb-5">
                  <div className="space-y-3">
                    {catTotais.map((cat) => (
                      <div key={cat.name}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[12.5px] font-medium text-foreground">{cat.name}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-muted-foreground">
                              {Math.round((cat.valor / totalDespesasMes) * 100)}%
                            </span>
                            <span className="text-[12.5px] font-semibold text-foreground w-24 text-right">{fmt(cat.valor)}</span>
                          </div>
                        </div>
                        <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${(cat.valor / catTotais[0].valor) * 100}%`,
                              background: cat.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Evolução mensal de despesas */}
              <Card className="lg:col-span-2 border-border shadow-none">
                <CardHeader className="p-0">
                  <ChartHeader title="Evolução de Despesas" desc="Total mensal — Jan a Mar/26" />
                </CardHeader>
                <CardContent className="px-2 pb-4 pt-4">
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={despesasHistorico} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                      <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-inter)" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-inter)" }} axisLine={false} tickLine={false} tickFormatter={fmtK} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="total" name="Despesas" fill="var(--color-chart-2)" radius={[3, 3, 0, 0]} opacity={0.85} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Tabela de lançamentos */}
            <Card className="border-border shadow-none">
              <CardHeader className="px-5 pt-5 pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-[14px] font-semibold text-foreground">Lançamentos</CardTitle>
                    <CardDescription className="text-[12px]">{despesasFiltradas.length} de {despesasMes.length} registros</CardDescription>
                  </div>
                  {/* Category filter */}
                  <div className="relative">
                    <select
                      value={filterCat}
                      onChange={(e) => setFilterCat(e.target.value as DespesaCategoria | "todas")}
                      className="appearance-none cursor-pointer rounded-md border border-border bg-background pl-3 pr-7 py-1.5 text-[12px] font-medium text-foreground hover:bg-muted transition-colors focus:outline-none"
                    >
                      <option value="todas">Todas categorias</option>
                      {(Object.keys(categoriaCfg) as DespesaCategoria[]).map((cat) => (
                        <option key={cat} value={cat}>{despesaCategoriaLabels[cat]}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-3 pb-4">
                <div className="grid grid-cols-[90px_1fr_1fr_120px_80px] gap-3 px-3 pb-2 mb-1 border-b border-border">
                  {["Data", "Imóvel", "Descrição", "Categoria", "Valor"].map((h) => (
                    <p key={h} className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground/60">{h}</p>
                  ))}
                </div>
                <div className="space-y-0">
                  {despesasFiltradas
                    .sort((a, b) => b.data.localeCompare(a.data))
                    .map((d) => {
                      const cfg = categoriaCfg[d.categoria];
                      return (
                        <div
                          key={d.id}
                          className="grid grid-cols-[90px_1fr_1fr_120px_80px] gap-3 items-center rounded-md px-3 py-2.5 hover:bg-muted/50 transition-colors"
                        >
                          <p className="text-[12px] text-muted-foreground">
                            {new Date(d.data + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
                          </p>
                          <p className="text-[12.5px] text-foreground font-medium truncate">{d.imovel.replace("Studio ", "")}</p>
                          <p className="text-[12.5px] text-muted-foreground truncate">{d.descricao}</p>
                          <Badge variant="outline" className={cn("text-[10px] font-medium w-fit", cfg.badge)}>
                            {cfg.label}
                          </Badge>
                          <p className="text-[12.5px] font-semibold text-foreground text-right">{fmt(d.valor)}</p>
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {/* ════════════════════════════════════════════════
            TAB 3 — PREVISÃO DE RECEITA
            ════════════════════════════════════════════════ */}
        {tab === "previsao" && (
          <>
            {/* KPIs */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <KpiCard
                title="Receita Confirmada"
                value={fmt(totalConfirmado)}
                sub="Reservas já realizadas"
                icon={DollarSign} trend="up"
              />
              <KpiCard
                title="Receita Projetada"
                value={fmt(totalProjetado)}
                sub="Estimativa baseada no histórico"
                icon={TrendingUp}
              />
              <KpiCard
                title="Total Previsto (90d)"
                value={fmt(totalConfirmado + totalProjetado)}
                sub="Abr · Mai · Jun/26"
                icon={BarChart2} trend="up"
              />
              <KpiCard
                title="Noites Confirmadas"
                value={`${totalNoitesConf}`}
                sub={`de ${imoveis.length * 91} disponíveis nos 3 meses`}
                icon={CalendarCheck}
              />
            </div>

            {/* Gráfico previsão */}
            <Card className="border-border shadow-none">
              <CardHeader className="p-0">
                <ChartHeader
                  title="Previsão de Receita — Abr a Jun/26"
                  desc="Receita confirmada + projetada por mês"
                  legend={[
                    { label: "Confirmado", color: "var(--color-chart-1)" },
                    { label: "Projetado",  color: "var(--color-chart-1)" },
                  ]}
                />
              </CardHeader>
              <CardContent className="px-2 pb-4 pt-4">
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={previsao} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <defs>
                      <pattern id="hatch" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
                        <line x1="0" y1="0" x2="0" y2="6" stroke="var(--color-chart-1)" strokeWidth="2" strokeOpacity="0.35" />
                      </pattern>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                    <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-inter)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-inter)" }} axisLine={false} tickLine={false} tickFormatter={fmtK} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="confirmado" name="Confirmado" stackId="a" fill="var(--color-chart-1)"     radius={[0, 0, 0, 0]} />
                    <Bar dataKey="projetado"  name="Projetado"  stackId="a" fill="url(#hatch)"              radius={[3, 3, 0, 0]}
                      stroke="var(--color-chart-1)" strokeWidth={1} strokeOpacity={0.3} />
                  </BarChart>
                </ResponsiveContainer>
                <div className="flex items-center gap-4 mt-2 px-2 text-[11.5px] text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-chart-1)]" />
                    Confirmado (reservas existentes)
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm border border-[var(--color-chart-1)]/40" style={{ background: "repeating-linear-gradient(45deg, transparent, transparent 2px, oklch(0.55 0.17 160 / 0.3) 2px, oklch(0.55 0.17 160 / 0.3) 4px)" }} />
                    Projetado (baseado no histórico)
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Tabela por mês */}
            <Card className="border-border shadow-none">
              <CardHeader className="px-5 pt-5 pb-3">
                <CardTitle className="text-[14px] font-semibold text-foreground">Detalhamento por Mês</CardTitle>
                <CardDescription className="text-[12px]">Comparativo confirmado vs projetado</CardDescription>
              </CardHeader>
              <CardContent className="px-3 pb-4">
                <div className="grid grid-cols-[80px_1fr_1fr_1fr_80px_90px] gap-3 px-3 pb-2 mb-1 border-b border-border">
                  {["Mês", "Confirmado", "Projetado", "Total Previsto", "Ocup. Prev.", "Noites Conf."].map((h) => (
                    <p key={h} className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground/60">{h}</p>
                  ))}
                </div>
                <div className="space-y-0">
                  {previsao.map((p) => (
                    <div key={p.mes} className="grid grid-cols-[80px_1fr_1fr_1fr_80px_90px] gap-3 items-center rounded-md px-3 py-3 hover:bg-muted/50 transition-colors">
                      <p className="text-[13px] font-semibold text-foreground">{p.mes}</p>
                      <div>
                        <p className="text-[13px] font-medium text-foreground">{fmt(p.confirmado)}</p>
                        <p className="text-[11px] text-muted-foreground">{p.noitesConfirmadas} noites</p>
                      </div>
                      <div>
                        <p className="text-[13px] text-muted-foreground">{fmt(p.projetado)}</p>
                        <p className="text-[11px] text-muted-foreground">{p.noitesProjetadas} noites est.</p>
                      </div>
                      <p className="text-[13px] font-semibold text-foreground">{fmt(p.total)}</p>
                      <div className="flex items-center gap-1.5">
                        <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                          <div className="h-full rounded-full bg-[var(--color-chart-3)]" style={{ width: `${p.occupancyPrevisto}%` }} />
                        </div>
                        <span className="text-[11px] text-muted-foreground shrink-0">{p.occupancyPrevisto}%</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                          <div className="h-full rounded-full bg-[var(--color-chart-1)]" style={{ width: `${Math.round((p.noitesConfirmadas / p.noitesTotais) * 100)}%` }} />
                        </div>
                        <span className="text-[11px] text-muted-foreground shrink-0">{p.noitesConfirmadas}/{p.noitesTotais}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Totals row */}
                <div className="grid grid-cols-[80px_1fr_1fr_1fr_80px_90px] gap-3 items-center rounded-md px-3 py-3 bg-muted/30 mt-1">
                  <p className="text-[12px] font-semibold text-muted-foreground uppercase tracking-wide">Total</p>
                  <p className="text-[13px] font-semibold text-foreground">{fmt(totalConfirmado)}</p>
                  <p className="text-[13px] font-semibold text-foreground">{fmt(totalProjetado)}</p>
                  <p className="text-[14px] font-bold text-foreground">{fmt(totalConfirmado + totalProjetado)}</p>
                  <p className="text-[12px] text-muted-foreground">—</p>
                  <p className="text-[13px] font-semibold text-foreground">{totalNoitesConf} noites</p>
                </div>
              </CardContent>
            </Card>
          </>
        )}

      </main>
    </div>
  );
}
