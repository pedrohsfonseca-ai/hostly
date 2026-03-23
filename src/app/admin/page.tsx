"use client";

import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Building2,
  TrendingUp,
  DollarSign,
  CalendarCheck,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  Circle,
  ListChecks,
  TrendingDown,
} from "lucide-react";
import {
  faturamentoMensal,
  reservasRecentes,
  reservas,
  imoveis,
  tarefasProximas,
  categoriaLabels,
  type TarefaCategoria,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";

/* ─── helpers ────────────────────────────────────────────── */
function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  }).format(value);
}

function formatDate(dateStr: string) {
  return new Date(dateStr + "T12:00:00").toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  });
}

/* ─── sparkline data ─────────────────────────────────────── */
const sparkBruto   = faturamentoMensal.map((d) => ({ v: d.bruto,   mes: d.mes }));
const sparkLiquido = faturamentoMensal.map((d) => ({ v: d.liquido, mes: d.mes }));
const sparkVacancia = [
  { v: 38, mes: "Out" }, { v: 31, mes: "Nov" }, { v: 22, mes: "Dez" },
  { v: 28, mes: "Jan" }, { v: 35, mes: "Fev" }, { v: 60, mes: "Mar" },
];
const sparkOcupados = [
  { v: 4, mes: "Out" }, { v: 5, mes: "Nov" }, { v: 5, mes: "Dez" },
  { v: 4, mes: "Jan" }, { v: 3, mes: "Fev" }, { v: 2, mes: "Mar" },
];

/* ─── Sparkline tooltip ──────────────────────────────────── */
function SparkTooltip({
  active, payload, format,
}: {
  active?: boolean;
  payload?: any[];
  format: (v: number) => string;
}) {
  if (!active || !payload?.length) return null;
  const entry = payload[0];
  return (
    <div className="rounded-md border border-border bg-popover px-2.5 py-1.5 shadow-md text-xs pointer-events-none">
      <p className="text-[10.5px] text-muted-foreground mb-0.5">{entry.payload.mes}</p>
      <p className="font-semibold text-foreground">{format(entry.value)}</p>
    </div>
  );
}

/* ─── Sparkline component ────────────────────────────────── */
function Sparkline({
  data,
  color = "var(--color-chart-1)",
  format,
}: {
  data: { v: number; mes: string }[];
  color?: string;
  format: (v: number) => string;
}) {
  return (
    <ResponsiveContainer width="100%" height={48}>
      <LineChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 4 }}>
        <Tooltip
          content={<SparkTooltip format={format} />}
          cursor={{ stroke: "var(--color-border)", strokeWidth: 1, strokeDasharray: "3 3" }}
        />
        <Line
          type="monotone"
          dataKey="v"
          stroke={color}
          strokeWidth={1.5}
          dot={false}
          activeDot={{ r: 3, strokeWidth: 0, fill: color }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

/* ─── KPI Card ───────────────────────────────────────────── */
interface KpiCardProps {
  title: string;
  value: string;
  context: string;
  trend: "up" | "down" | "neutral";
  variacao?: number; // percentage vs previous month, e.g. 12 or -5
  icon: React.ElementType;
  sparkData: { v: number; mes: string }[];
  sparkColor: string;
  sparkFormat?: (v: number) => string;
}

function KpiCard({ title, value, context, trend, variacao, icon: Icon, sparkData, sparkColor, sparkFormat }: KpiCardProps) {
  const fmt = sparkFormat ?? ((v: number) => v.toString());
  return (
    <Card className="border-border shadow-none overflow-hidden">
      <CardContent className="p-0">
        {/* Top section */}
        <div className="flex items-start justify-between px-4 pt-4 pb-2">
          <p className="text-[12.5px] font-medium text-muted-foreground">{title}</p>
          <Icon className="h-[15px] w-[15px] text-muted-foreground/40 shrink-0 mt-0.5" />
        </div>
        {/* Value + variação */}
        <div className="px-4 flex items-end gap-2.5">
          <p className="text-[26px] font-semibold tracking-tight text-foreground leading-none">
            {value}
          </p>
          {variacao !== undefined && (
            <span className={cn(
              "mb-0.5 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold",
              variacao > 0  && "bg-[var(--color-chart-1)]/10 text-[oklch(0.40_0.16_160)]",
              variacao < 0  && "bg-destructive/10 text-destructive",
              variacao === 0 && "bg-muted text-muted-foreground",
            )}>
              {variacao > 0 ? <ArrowUpRight className="h-3 w-3" /> : variacao < 0 ? <ArrowDownRight className="h-3 w-3" /> : null}
              {variacao > 0 ? "+" : ""}{variacao}%
            </span>
          )}
        </div>
        {/* Sparkline — edge to edge */}
        <div className="mt-2 w-full">
          <Sparkline data={sparkData} color={sparkColor} format={fmt} />
        </div>
        {/* Context */}
        <div className="flex items-center gap-1 px-4 pb-3.5 -mt-1">
          <p className="text-[11.5px] text-muted-foreground">{context}</p>
        </div>
      </CardContent>
    </Card>
  );
}

/* ─── Tooltip personalizado ──────────────────────────────── */
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border border-border bg-popover px-3 py-2.5 shadow-md text-xs">
        <p className="font-semibold text-foreground mb-1.5">{label}</p>
        {payload.map((entry: any) => (
          <div key={entry.dataKey} className="flex items-center gap-2">
            <div className="h-1.5 w-1.5 rounded-full" style={{ background: entry.color }} />
            <span className="text-muted-foreground">{entry.name}:</span>
            <span className="font-medium text-foreground">
              {formatCurrency(entry.value)}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

/* ─── Status badges ──────────────────────────────────────── */
const statusConfig: Record<string, { label: string; className: string }> = {
  ocupado: {
    label: "Ocupado",
    className: "bg-[var(--color-chart-1)]/10 text-[oklch(0.42_0.17_160)] border-[var(--color-chart-1)]/20",
  },
  "disponível": {
    label: "Disponível",
    className: "bg-[var(--color-chart-3)]/10 text-[oklch(0.42_0.18_250)] border-[var(--color-chart-3)]/20",
  },
  limpeza: {
    label: "Limpeza",
    className: "bg-[var(--color-chart-2)]/10 text-[oklch(0.52_0.16_85)] border-[var(--color-chart-2)]/20",
  },
  "manutenção": {
    label: "Manutenção",
    className: "bg-destructive/10 text-destructive border-destructive/20",
  },
};

const reservaStatusConfig: Record<string, string> = {
  confirmada: "bg-[var(--color-chart-1)]/10 text-[oklch(0.42_0.17_160)] border-[var(--color-chart-1)]/20",
  "em andamento": "bg-[var(--color-chart-3)]/10 text-[oklch(0.42_0.18_250)] border-[var(--color-chart-3)]/20",
  pendente: "bg-[var(--color-chart-2)]/10 text-[oklch(0.52_0.16_85)] border-[var(--color-chart-2)]/20",
};

/* ─── Categoria badge colors ─────────────────────────────── */
const categoriaCores: Record<TarefaCategoria, string> = {
  gestao:     "bg-[var(--color-chart-3)]/10 text-[oklch(0.42_0.18_250)] border-[var(--color-chart-3)]/20",
  limpeza:    "bg-[var(--color-chart-1)]/10 text-[oklch(0.42_0.17_160)] border-[var(--color-chart-1)]/20",
  manutencao: "bg-[var(--color-chart-2)]/10 text-[oklch(0.52_0.16_85)] border-[var(--color-chart-2)]/20",
};

/* ─── Booking Pace Widget ────────────────────────────────── */
const TODAY = "2026-03-22";

function diffDaysSimple(a: string, b: string) {
  return Math.round((new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / 86400000);
}
function BookingPaceWidget() {
  // Próximos 30 dias
  const endDate = "2026-04-21";
  let nightsBooked = 0;

  for (const r of reservas) {
    if (r.status === "cancelada" || r.status === "concluída") continue;
    const start = r.checkin > TODAY ? r.checkin : TODAY;
    const end   = r.checkout < endDate ? r.checkout : endDate;
    if (start < end) nightsBooked += diffDaysSimple(start, end);
  }

  const totalNights  = imoveis.length * 30;
  const pace         = Math.round((nightsBooked / totalNights) * 100);
  const paceAnterior = 24; // mock — mesmo período mês passado
  const diff         = pace - paceAnterior;

  return (
    <Card className="border-border shadow-none">
      <CardContent className="px-5 py-4">
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-[12.5px] font-medium text-muted-foreground">Booking Pace</p>
            <p className="text-[10.5px] text-muted-foreground/60 mt-0.5">Próximos 30 dias</p>
          </div>
          <CalendarCheck className="h-[15px] w-[15px] text-muted-foreground/40 mt-0.5" />
        </div>

        <div className="flex items-end gap-2.5 mb-3">
          <p className="text-[28px] font-semibold tracking-tight text-foreground leading-none">{pace}%</p>
          <span className={cn(
            "mb-0.5 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold",
            diff >= 0 ? "bg-[var(--color-chart-1)]/10 text-[oklch(0.40_0.16_160)]" : "bg-destructive/10 text-destructive"
          )}>
            {diff >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {diff >= 0 ? "+" : ""}{diff}pp
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-2 w-full rounded-full bg-muted overflow-hidden mb-2">
          <div
            className="h-full rounded-full bg-[var(--color-chart-1)] transition-all"
            style={{ width: `${pace}%` }}
          />
        </div>

        <p className="text-[11.5px] text-muted-foreground">
          {nightsBooked} de {totalNights} noites reservadas · vs {paceAnterior}% mês ant.
        </p>
      </CardContent>
    </Card>
  );
}

/* ─── Próximas Tarefas Widget ────────────────────────────── */
function ProximasTarefasWidget() {
  const TODAY = "2026-03-22";
  const AMANHA = "2026-03-23";
  const DEPOIS = "2026-03-24";

  const dayLabel = (d: string) => {
    if (d === TODAY)  return "Hoje";
    if (d === AMANHA) return "Amanhã";
    return new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
  };

  const dias = [TODAY, AMANHA, DEPOIS];
  const pendentes = tarefasProximas.filter(
    (t) => t.status === "pendente" && dias.includes(t.data)
  ).length;

  return (
    <Card className="border-border shadow-none flex flex-col h-full">
      <CardHeader className="px-5 pt-5 pb-3 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-[14px] font-semibold text-foreground flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-muted-foreground" />
              Próximas Tarefas
            </CardTitle>
            <CardDescription className="text-[12px] mt-0.5">
              Próximos 3 dias · {pendentes} pendente{pendentes !== 1 ? "s" : ""}
            </CardDescription>
          </div>
          <button className="text-[11.5px] font-medium text-muted-foreground hover:text-foreground transition-colors">
            Ver todas →
          </button>
        </div>
      </CardHeader>
      <CardContent className="px-3 pb-4 flex-1 overflow-auto space-y-3">
        {dias.map((dia) => {
          const tarefasDia = tarefasProximas.filter((t) => t.data === dia);
          if (tarefasDia.length === 0) return null;
          return (
            <div key={dia}>
              {/* Day label */}
              <div className="flex items-center gap-2 px-2 mb-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60">
                  {dayLabel(dia)}
                </span>
                <div className="flex-1 h-px bg-border" />
                <span className="text-[10.5px] text-muted-foreground/50">
                  {tarefasDia.filter((t) => t.status === "pendente").length} pendente{tarefasDia.filter((t) => t.status === "pendente").length !== 1 ? "s" : ""}
                </span>
              </div>
              {/* Tasks */}
              <div className="space-y-0.5">
                {tarefasDia.map((tarefa) => (
                  <div
                    key={tarefa.id}
                    className={cn(
                      "flex items-start gap-2.5 rounded-md px-2 py-2 transition-colors hover:bg-muted/50",
                      tarefa.status === "feita" && "opacity-50"
                    )}
                  >
                    {tarefa.status === "feita" ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-chart-1)] mt-0.5 shrink-0" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 text-muted-foreground/40 mt-0.5 shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        "text-[12.5px] font-medium leading-tight",
                        tarefa.status === "feita" ? "line-through text-muted-foreground" : "text-foreground"
                      )}>
                        {tarefa.nome}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {tarefa.imovel.replace("Studio ", "")} · {tarefa.responsavel.split(" ")[0]}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className={cn("text-[9.5px] font-medium shrink-0 mt-0.5", categoriaCores[tarefa.categoria])}
                    >
                      {categoriaLabels[tarefa.categoria]}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

/* ─── Page ───────────────────────────────────────────────── */
export default function AdminDashboard() {
  const curr = faturamentoMensal[faturamentoMensal.length - 1];
  const prev = faturamentoMensal[faturamentoMensal.length - 2];
  const totalBrutoMes   = curr.bruto;
  const totalLiquidoMes = curr.liquido;
  const imoveisOcupados = imoveis.filter((i) => i.status === "ocupado").length;
  const ocupacaoMedia   = Math.round((imoveisOcupados / imoveis.length) * 100);

  // Variações vs mês anterior
  const varBruto   = Math.round(((curr.bruto   - prev.bruto)   / prev.bruto)   * 100);
  const varLiquido = Math.round(((curr.liquido  - prev.liquido) / prev.liquido) * 100);
  const varOcupacao = 3; // +3pp vs mês anterior (mock)
  const varOcupados = 0; // mesmo número

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        breadcrumb="Admin"
        title="Dashboard"
        description="Visão geral da operação em tempo real"
        actions={
          <button className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-[13px] font-medium text-background transition-opacity hover:opacity-80">
            <Plus className="h-3.5 w-3.5" />
            Nova Reserva
          </button>
        }
      />

      <main className="flex-1 overflow-auto p-6 space-y-5">

        {/* ── KPI Grid ── */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard
            title="Faturamento Bruto"
            value={formatCurrency(totalBrutoMes)}
            context="vs mês anterior"
            trend={varBruto >= 0 ? "up" : "down"}
            variacao={varBruto}
            icon={DollarSign}
            sparkData={sparkBruto}
            sparkColor="var(--color-chart-1)"
            sparkFormat={formatCurrency}
          />
          <KpiCard
            title="Faturamento Líquido"
            value={formatCurrency(totalLiquidoMes)}
            context={`${Math.round((totalLiquidoMes / totalBrutoMes) * 100)}% de margem`}
            trend={varLiquido >= 0 ? "up" : "down"}
            variacao={varLiquido}
            icon={TrendingUp}
            sparkData={sparkLiquido}
            sparkColor="var(--color-chart-1)"
            sparkFormat={formatCurrency}
          />
          <KpiCard
            title="Imóveis Ocupados"
            value={`${imoveisOcupados} / ${imoveis.length}`}
            context={`${imoveis.length - imoveisOcupados} disponíveis agora`}
            trend="neutral"
            variacao={varOcupados}
            icon={Building2}
            sparkData={sparkOcupados}
            sparkColor="var(--color-chart-3)"
            sparkFormat={(v) => `${v} imóveis`}
          />
          <KpiCard
            title="Ocupação Atual"
            value={`${ocupacaoMedia}%`}
            context="Snapshot ao vivo · meta: 75%"
            trend="up"
            variacao={varOcupacao}
            icon={CalendarCheck}
            sparkData={sparkOcupados}
            sparkColor="var(--color-chart-3)"
            sparkFormat={(v) => `${v} imóveis`}
          />
        </div>

        {/* ── Chart + Status ── */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">

          {/* Coluna esquerda: Faturamento + Booking Pace */}
          <div className="lg:col-span-3 flex flex-col gap-4 h-full">

          {/* Gráfico de faturamento */}
          <Card className="border-border shadow-none flex flex-col flex-1">
            <CardHeader className="pb-0 px-5 pt-5 shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-[14px] font-semibold text-foreground">
                    Faturamento — últimos 6 meses
                  </CardTitle>
                  <CardDescription className="mt-0.5 text-[12px]">
                    Bruto vs Líquido
                  </CardDescription>
                </div>
                <div className="flex items-center gap-3 text-[11.5px] text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[var(--color-chart-1)]" />
                    Bruto
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[var(--color-chart-2)]" />
                    Líquido
                  </span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-2 pb-4 pt-4 flex-1 flex flex-col min-h-0">
              <ResponsiveContainer width="100%" height="100%" minHeight={180}>
                <AreaChart data={faturamentoMensal} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradBruto" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-chart-1)" stopOpacity={0.12} />
                      <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradLiquido" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-chart-2)" stopOpacity={0.12} />
                      <stop offset="95%" stopColor="var(--color-chart-2)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--color-border)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="mes"
                    tick={{ fontSize: 11, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-inter)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-inter)" }}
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
                    strokeWidth={1.5}
                    fill="url(#gradBruto)"
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="liquido"
                    name="Líquido"
                    stroke="var(--color-chart-2)"
                    strokeWidth={1.5}
                    fill="url(#gradLiquido)"
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

            <BookingPaceWidget />
          </div>{/* fim coluna esquerda */}

          {/* Coluna direita: Próximas Tarefas */}
          <div className="lg:col-span-2">
            <ProximasTarefasWidget />
          </div>
        </div>

        {/* ── Reservas recentes ── */}
        <Card className="border-border shadow-none">
          <CardHeader className="px-5 pt-5 pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-[14px] font-semibold text-foreground">
                  Reservas Recentes
                </CardTitle>
                <CardDescription className="text-[12px]">
                  Próximas e em andamento
                </CardDescription>
              </div>
              <button className="text-[12px] font-medium text-muted-foreground hover:text-foreground transition-colors">
                Ver todas →
              </button>
            </div>
          </CardHeader>
          <CardContent className="px-3 pb-4">
            {/* Header row */}
            <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-4 px-3 pb-2 mb-1 border-b border-border">
              {["Imóvel / Hóspede", "Período", "Valor", "Status"].map((h) => (
                <p key={h} className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60">
                  {h}
                </p>
              ))}
            </div>
            <div className="space-y-0.5">
              {reservasRecentes.map((reserva) => (
                <div
                  key={reserva.id}
                  className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-4 rounded-md px-3 py-2.5 hover:bg-muted/50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-foreground">
                      {reserva.imovel}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{reserva.hospede}</p>
                  </div>
                  <p className="text-[12px] text-muted-foreground whitespace-nowrap">
                    {formatDate(reserva.checkin)} → {formatDate(reserva.checkout)}
                  </p>
                  <p className="text-[13px] font-semibold text-foreground whitespace-nowrap">
                    {formatCurrency(reserva.valor)}
                  </p>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10.5px] font-medium capitalize",
                      reservaStatusConfig[reserva.status]
                    )}
                  >
                    {reserva.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

      </main>
    </div>
  );
}
