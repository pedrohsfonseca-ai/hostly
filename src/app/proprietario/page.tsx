"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip as UITooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Line,
  ComposedChart,
} from "recharts";
import {
  TrendingUp,
  DollarSign,
  Percent,
  BedDouble,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  Building2,
  ChevronDown,
  CalendarDays,
  BarChart3,
  Hotel,
  Info,
  Wallet,
  Clock,
  CheckCircle2,
  AlertCircle,
  Users,
  FileDown,
} from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import {
  getMesOptions,
  mesLabel,
  proximoMesLabel,
  computeOwnerKPIs,
  computeOwnerHistory,
  computeOwnerDRE,
  computeOwnerForecast,
  computeOwnerPropertyBreakdown,
  computeOwnerNextRepasse,
  computeOwnerUpcomingReservations,
  computeMonthDelta,
  computeOwnerRentabilidade,
} from "@/lib/owner-data";
import {
  fetchProprietarios,
  fetchRepassesMensais,
  fetchReservas,
  fetchImoveis,
  type ProprietarioRow,
  type RepasseRow,
  type ReservaRow,
  type ImoveiRow,
} from "@/lib/queries";
import { cn } from "@/lib/utils";

/* ─── Helpers ───────────────────────────────────────────── */

function fmt(v: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  }).format(v);
}

const IMOVEL_COLORS = [
  "bg-indigo-500",
  "bg-amber-500",
  "bg-emerald-500",
  "bg-blue-500",
  "bg-pink-500",
];

/* ─── Dropdown ──────────────────────────────────────────── */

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
          <div className="absolute left-0 top-full z-20 mt-1 min-w-[180px] rounded-lg border border-border bg-popover shadow-lg py-1">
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

/* ─── Chart Tooltip ─────────────────────────────────────── */

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-popover p-3 shadow-md text-xs">
      <p className="font-semibold text-foreground mb-1.5">{label}</p>
      {payload.map((entry: any) => (
        <div key={entry.dataKey} className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full" style={{ background: entry.color }} />
          <span className="text-muted-foreground">{entry.name}:</span>
          <span className="font-medium text-foreground">
            {entry.dataKey === "ocupacao" ? `${entry.value}%` : fmt(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
};

/* ─── KPI Card ──────────────────────────────────────────── */

function KpiCard({
  label,
  value,
  delta,
  deltaLabel,
  icon: Icon,
  iconBg,
  iconColor,
  tooltip,
}: {
  label: string;
  value: string;
  delta?: number | null;
  deltaLabel?: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  tooltip?: string;
}) {
  return (
    <Card className="border-border shadow-none">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-1">
              <p className="text-[11px] text-muted-foreground font-medium">{label}</p>
              {tooltip && (
                <UITooltip>
                  <TooltipTrigger className="text-muted-foreground/50 hover:text-muted-foreground transition-colors cursor-default">
                    <Info className="h-3 w-3" />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-[220px] text-xs leading-relaxed">
                    {tooltip}
                  </TooltipContent>
                </UITooltip>
              )}
            </div>
            <p className="mt-1.5 text-xl font-semibold text-foreground">{value}</p>
            {delta != null ? (
              <div className={cn(
                "mt-1 flex items-center gap-1 text-[11px]",
                delta >= 0 ? "text-emerald-600" : "text-red-500"
              )}>
                {delta >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                <span>{delta >= 0 ? "+" : ""}{delta}% {deltaLabel ?? "vs mês anterior"}</span>
              </div>
            ) : deltaLabel ? (
              <p className="mt-1 text-[11px] text-muted-foreground">{deltaLabel}</p>
            ) : null}
          </div>
          <div className={cn("flex h-8 w-8 items-center justify-center rounded-md", iconBg)}>
            <Icon className={cn("h-4 w-4", iconColor)} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/* ─── Main Dashboard ────────────────────────────────────── */

export default function ProprietarioDashboard() {
  const { currentOwner } = useAuth();

  const defaultMes = new Date().toISOString().slice(0, 7);
  const [selectedMes, setSelectedMes] = useState(defaultMes);

  const [proprietarios, setProprietarios] = useState<ProprietarioRow[]>([]);
  const [repasses, setRepasses] = useState<RepasseRow[]>([]);
  const [reservas, setReservas] = useState<ReservaRow[]>([]);
  const [imoveis, setImoveis] = useState<ImoveiRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetchProprietarios(),
      fetchRepassesMensais(),
      fetchReservas(),
      fetchImoveis(),
    ])
      .then(([props, reps, res, ims]) => {
        setProprietarios(props);
        setRepasses(reps);
        setReservas(res);
        setImoveis(ims);
      })
      .catch(() => setError("Erro ao carregar dados"))
      .finally(() => setLoading(false));
  }, []);

  // Use fresh Supabase data if loaded, else fall back to session-stored owner
  const owner = useMemo<ProprietarioRow | null>(
    () => (proprietarios.length > 0
      ? (proprietarios.find((p) => p.id === currentOwner?.id) ?? currentOwner)
      : currentOwner),
    [proprietarios, currentOwner]
  );

  const mesOptions = getMesOptions();
  const currentMesLabel = mesOptions.find((m) => m.value === selectedMes)?.label ?? mesLabel(selectedMes);
  const proximoMes = proximoMesLabel(selectedMes);

  const kpis = useMemo(
    () => owner ? computeOwnerKPIs(repasses, owner, selectedMes) : null,
    [repasses, owner, selectedMes]
  );
  const delta = useMemo(
    () => owner ? computeMonthDelta(repasses, owner, selectedMes) : null,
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
  const forecast = useMemo(
    () => owner ? computeOwnerForecast(reservas, owner, repasses) : null,
    [reservas, owner, repasses]
  );
  const properties = useMemo(
    () => owner ? computeOwnerPropertyBreakdown(repasses, imoveis, owner, selectedMes) : [],
    [repasses, imoveis, owner, selectedMes]
  );
  const nextRepasse = useMemo(
    () => owner ? computeOwnerNextRepasse(repasses, owner, selectedMes) : null,
    [repasses, owner, selectedMes]
  );
  const upcomingReservations = useMemo(
    () => owner ? computeOwnerUpcomingReservations(reservas, imoveis, owner) : [],
    [reservas, imoveis, owner]
  );
  const numReservas = useMemo(
    () => owner
      ? reservas.filter(
          (r) => owner.imoveisIds.includes(r.imovelId) &&
            r.checkin.startsWith(selectedMes) &&
            r.status !== "cancelada"
        ).length
      : 0,
    [reservas, owner, selectedMes]
  );

  const rentabilidade = owner ? computeOwnerRentabilidade(repasses, imoveis, owner) : null;
  const [yr, mo] = selectedMes.split("-").map(Number);
  const diasNoMes = new Date(yr, mo, 0).getDate();
  const perDay = kpis && kpis.receitaBruta > 0 ? Math.round(kpis.receitaBruta / diasNoMes) : 0;
  const firstName = owner?.nome.split(" ")[0] ?? "";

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

  if (!owner) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center gap-3 text-center px-6">
        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-muted">
          <Building2 className="h-7 w-7 text-muted-foreground/50" />
        </div>
        <p className="text-sm font-medium text-foreground">Conta não encontrada</p>
        <p className="text-xs text-muted-foreground max-w-xs">
          Não foi possível carregar os dados do seu perfil. Tente sair e entrar novamente.
        </p>
      </div>
    );
  }

  if (!kpis || !forecast) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center gap-3 text-center px-6">
        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-muted">
          <Building2 className="h-7 w-7 text-muted-foreground/50" />
        </div>
        <p className="text-sm font-medium text-foreground">
          {owner.imoveisIds.length === 0
            ? "Nenhum imóvel associado"
            : "Sem dados disponíveis"}
        </p>
        <p className="text-xs text-muted-foreground max-w-xs">
          {owner.imoveisIds.length === 0
            ? "A gestora ainda não associou imóveis à sua conta. Em breve estará tudo disponível."
            : "Os dados do seu painel estarão disponíveis após o primeiro fecho mensal."}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        title="Visão Geral"
        description={`Performance dos seus imóveis — ${currentMesLabel}`}
        actions={
          <div className="flex items-center gap-3">
            <Dropdown options={mesOptions} value={selectedMes} onChange={setSelectedMes} />
            <Link
              href={`/relatorio/${selectedMes}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent transition-colors"
            >
              <FileDown className="h-3.5 w-3.5" />
              Relatório PDF
            </Link>
            <div className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-medium text-emerald-600">
              <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Atualizado
            </div>
          </div>
        }
      />

      <main className="flex-1 overflow-auto p-5 space-y-5">
        {/* Passive Income Hero Banner */}
        <div className="rounded-2xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50 via-emerald-50/50 to-white/80 dark:from-emerald-950/40 dark:via-emerald-950/20 dark:to-transparent dark:border-emerald-800/40 px-6 py-7">
          <div className="flex flex-col items-center text-center gap-3">
            {/* Greeting */}
            <p className="text-xs font-medium text-primary/60 tracking-widest uppercase">
              Olá, {firstName}
            </p>

            {/* Hero number */}
            <div>
              <p className="text-5xl font-bold tracking-tight text-foreground">
                {fmt(kpis.receitaBruta)}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                entraram na sua conta de forma passiva em{" "}
                <span className="font-medium text-foreground">
                  {currentMesLabel.split(" ")[0].toLowerCase()}
                </span>
              </p>
            </div>

            {/* Delta badge */}
            {delta?.receitaDelta != null && (
              <div className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                delta.receitaDelta >= 0
                  ? "bg-emerald-500/12 text-emerald-600"
                  : "bg-red-500/10 text-red-600"
              )}>
                {delta.receitaDelta >= 0
                  ? <ArrowUpRight className="h-3.5 w-3.5" />
                  : <ArrowDownRight className="h-3.5 w-3.5" />}
                {delta.receitaDelta >= 0 ? "+" : ""}{delta.receitaDelta}% vs mês anterior
              </div>
            )}

            {/* Stats pills */}
            <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
              <div className="flex items-center gap-1.5 rounded-full bg-background/80 border border-border/60 px-3 py-1.5">
                <span className="text-[11px] text-muted-foreground">por dia</span>
                <span className="text-[11px] font-semibold text-foreground">{fmt(perDay)}</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-background/80 border border-border/60 px-3 py-1.5">
                <span className="text-[11px] text-muted-foreground">diária média</span>
                <span className="text-[11px] font-semibold text-foreground">{fmt(kpis.avgADR)}</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-background/80 border border-border/60 px-3 py-1.5">
                <span className="text-[11px] text-muted-foreground">rentabilidade a.a.</span>
                <span className="text-[11px] font-semibold text-emerald-600">
                  {rentabilidade !== null ? `${rentabilidade}%` : "—"}
                </span>
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-background/80 border border-border/60 px-3 py-1.5">
                <Building2 className="h-3 w-3 text-muted-foreground" />
                <span className="text-[11px] font-semibold text-foreground">
                  {owner.imoveisIds.length} imóve{owner.imoveisIds.length > 1 ? "is" : "l"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* KPIs Principais */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard
            label="Receita Bruta"
            value={fmt(kpis.receitaBruta)}
            delta={delta?.receitaDelta}
            icon={DollarSign}
            iconBg="bg-primary/8"
            iconColor="text-primary"
            tooltip="Valor total gerado pelas reservas no mês, antes de qualquer desconto. É a soma de todas as diárias pagas pelos hóspedes."
          />
          <KpiCard
            label="Repasse Líquido"
            value={fmt(kpis.repasse)}
            delta={delta?.repasseDelta}
            icon={TrendingUp}
            iconBg="bg-emerald-500/8"
            iconColor="text-emerald-600"
            tooltip="O valor que entra na sua conta após descontar as despesas do imóvel (limpeza, manutenção, fixas) e a taxa de gestão da Hostly."
          />
          <KpiCard
            label="Taxa de Ocupação"
            value={`${kpis.avgOccupancy}%`}
            delta={delta?.occupancyDelta}
            deltaLabel={delta ? `${delta.occupancyDelta >= 0 ? "+" : ""}${delta.occupancyDelta}pp vs mês anterior` : undefined}
            icon={BedDouble}
            iconBg="bg-blue-500/8"
            iconColor="text-blue-600"
            tooltip="Percentual de noites que o imóvel ficou ocupado no mês. Ex: 73% significa que de 31 noites, ~23 tiveram hóspede."
          />
          <KpiCard
            label="Diária Média"
            value={fmt(kpis.avgADR)}
            delta={delta?.adrDelta}
            icon={Hotel}
            iconBg="bg-amber-500/8"
            iconColor="text-amber-600"
            tooltip="Average Daily Rate — o valor médio cobrado por noite nas reservas do mês. Calculado dividindo a receita bruta pelo número de noites ocupadas."
          />
        </div>

        {/* KPIs Secundários */}
        <div className="flex flex-wrap gap-3">
          {[
            {
              icon: BarChart3,
              label: "RevPAR",
              value: fmt(kpis.avgRevPAR),
              tooltip: "Receita por noite disponível — mostra quanto cada noite do imóvel gerou em média, independente de estar ocupada ou não. Calculado como Diária Média × Taxa de Ocupação. É o melhor indicador de eficiência do imóvel.",
            },
            {
              icon: Percent,
              label: "Vacância",
              value: `${kpis.vacancia}%`,
              tooltip: "Percentual de noites que ficaram sem hóspede no mês. Menor vacância = melhor desempenho. Complemento da taxa de ocupação.",
            },
            {
              icon: CalendarDays,
              label: "Noites ocupadas",
              value: String(kpis.noitesOcupadas),
              tooltip: "Total de noites com hóspede no mês, somando todos os seus imóveis.",
            },
            {
              icon: Building2,
              label: "Reservas",
              value: String(numReservas),
              tooltip: "Número de reservas confirmadas no mês em todos os seus imóveis.",
            },
          ].map(({ icon: Icon, label, value, tooltip }) => (
            <UITooltip key={label}>
              <TooltipTrigger>
                <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 cursor-default">
                  <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">{label}</span>
                  <span className="text-xs font-semibold text-foreground">{value}</span>
                </div>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-[220px] text-xs leading-relaxed">
                {tooltip}
              </TooltipContent>
            </UITooltip>
          ))}
        </div>

        {/* Próximo Repasse + Próximas Reservas */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">

          {/* Próximo Repasse */}
          {nextRepasse && (
            <Card className="lg:col-span-2 border-border shadow-none">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">Próximo Repasse</CardTitle>
                  <Wallet className="h-4 w-4 text-muted-foreground" />
                </div>
              </CardHeader>
              <CardContent className="pt-0 space-y-4">
                <div className={cn(
                  "rounded-xl border px-4 py-4 space-y-1",
                  nextRepasse.status === "pago" && "bg-emerald-50/60 border-emerald-200/60",
                  nextRepasse.status === "atrasado" && "bg-red-50/60 border-red-200/60",
                  nextRepasse.status === "pendente" && "bg-muted/40 border-border",
                )}>
                  <p className="text-[11px] text-muted-foreground font-medium">Valor a receber</p>
                  <p className="text-3xl font-bold tracking-tight text-foreground">
                    {fmt(nextRepasse.valor)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Previsto para <span className="font-semibold text-foreground">{nextRepasse.dataLabel}</span>
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Status</span>
                    <div className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                      nextRepasse.status === "pago" && "bg-emerald-100 text-emerald-700",
                      nextRepasse.status === "pendente" && "bg-amber-100 text-amber-700",
                      nextRepasse.status === "atrasado" && "bg-red-100 text-red-700",
                    )}>
                      {nextRepasse.status === "pago" && <CheckCircle2 className="h-3 w-3" />}
                      {nextRepasse.status === "pendente" && <Clock className="h-3 w-3" />}
                      {nextRepasse.status === "atrasado" && <AlertCircle className="h-3 w-3" />}
                      {nextRepasse.status === "pago" ? "Pago" : nextRepasse.status === "pendente" ? "Pendente" : "Atrasado"}
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Conta</span>
                    <span className="text-xs font-medium text-foreground text-right max-w-[180px] truncate font-mono tracking-wide">
                      {nextRepasse.contaBancaria
                        ? `•••• ${nextRepasse.contaBancaria.replace(/\s/g, "").slice(-4)}`
                        : "—"}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Próximas Reservas */}
          <Card className={cn("border-border shadow-none", nextRepasse ? "lg:col-span-3" : "lg:col-span-5")}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Próximas Reservas</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </div>
              <CardDescription className="text-xs">Check-ins confirmados a partir de hoje</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {upcomingReservations.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  Nenhuma reserva próxima
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {upcomingReservations.map((r) => (
                    <div key={r.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                      {/* Property color dot */}
                      <div className={cn(
                        "h-8 w-8 shrink-0 rounded-md flex items-center justify-center text-[10px] font-bold text-white",
                        IMOVEL_COLORS[r.idx % IMOVEL_COLORS.length]
                      )}>
                        {r.hospede.charAt(0)}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-foreground">{r.hospede}</p>
                          <Badge variant="outline" className="text-[10px] shrink-0">{r.plataforma}</Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate">{r.imovelNome}</p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-xs font-semibold text-foreground">{r.checkin}</p>
                        <p className="text-[11px] text-muted-foreground">{r.noites} noite{r.noites > 1 ? "s" : ""}</p>
                      </div>

                      <div className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        r.daysDiff === 0 && "bg-emerald-100 text-emerald-700",
                        r.daysDiff === 1 && "bg-amber-100 text-amber-700",
                        r.daysDiff > 1 && "bg-muted text-muted-foreground",
                      )}>
                        {r.daysDiff === 0 ? "hoje" : r.daysDiff === 1 ? "amanhã" : `em ${r.daysDiff}d`}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          {/* Revenue + Occupancy Trend */}
          <Card className="lg:col-span-3 border-border shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Faturamento e Ocupação</CardTitle>
              <CardDescription className="text-xs">Últimos 6 meses — Receita vs Repasse + Ocupação</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <ResponsiveContainer width="100%" height={240}>
                <ComposedChart data={history} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="ownerGradBruto" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-chart-1)" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="ownerGradRepasse" x1="0" y1="0" x2="0" y2="1">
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
                    yAxisId="revenue"
                    tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v / 1000}k`}
                  />
                  <YAxis
                    yAxisId="occupancy"
                    orientation="right"
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    yAxisId="revenue"
                    type="monotone"
                    dataKey="bruto"
                    name="Receita Bruta"
                    stroke="var(--color-chart-1)"
                    strokeWidth={2}
                    fill="url(#ownerGradBruto)"
                  />
                  <Area
                    yAxisId="revenue"
                    type="monotone"
                    dataKey="repasse"
                    name="Repasse"
                    stroke="var(--color-chart-2)"
                    strokeWidth={2}
                    fill="url(#ownerGradRepasse)"
                  />
                  <Line
                    yAxisId="occupancy"
                    type="monotone"
                    dataKey="ocupacao"
                    name="Ocupação"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={{ r: 3, fill: "#f59e0b" }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Forecast */}
          <Card className="lg:col-span-2 border-border shadow-none">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold">
                    Previsão — {proximoMes.charAt(0).toUpperCase() + proximoMes.slice(1)}
                  </CardTitle>
                  <CardDescription className="text-xs">Estimativa com reservas já confirmadas</CardDescription>
                </div>
                <Sparkles className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent className="pt-0 space-y-4">
              <div className="rounded-xl bg-primary/4 border border-primary/12 p-4 text-center">
                <p className="text-[11px] text-primary/70 font-medium">Faturamento Previsto</p>
                <p className="mt-1 text-2xl font-bold text-primary">
                  {fmt(forecast.previstoTotal)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {kpis.receitaBruta > 0
                    ? `${Math.round(((forecast.previstoTotal - kpis.receitaBruta) / kpis.receitaBruta) * 100) >= 0 ? "+" : ""}${Math.round(((forecast.previstoTotal - kpis.receitaBruta) / kpis.receitaBruta) * 100)}% vs ${currentMesLabel.split(" ")[0].toLowerCase()}`
                    : ""
                  }
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Reservas confirmadas</span>
                  <span className="font-medium text-foreground">{fmt(forecast.confirmadas)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Em negociação</span>
                  <span className="font-medium text-foreground">{fmt(forecast.pendentes)}</span>
                </div>
                <Separator />
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Ocupação estimada</span>
                  <span className="font-medium text-emerald-600">{forecast.ocupacaoEstimada}%</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Vacância estimada</span>
                  <span className="font-medium text-foreground">{100 - forecast.ocupacaoEstimada}%</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Breakdown por Imóvel */}
        <Card className="border-border shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Performance por Imóvel — {currentMesLabel}</CardTitle>
            <CardDescription className="text-xs">Receita, ocupação e diária média de cada propriedade</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="divide-y divide-border">
              {properties.map((prop) => (
                <div key={prop.id} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                  {prop.foto ? (
                    <img
                      src={prop.foto}
                      alt={prop.nome}
                      className="h-10 w-14 rounded-md object-cover shrink-0"
                    />
                  ) : (
                    <div className="h-10 w-14 rounded-md bg-muted shrink-0 flex items-center justify-center">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-foreground truncate">{prop.nome}</p>
                      {prop.plataforma && (
                        <Badge variant="outline" className="text-[10px] shrink-0">
                          {prop.plataforma}
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground">{prop.bairro} · {prop.cidade}</p>
                  </div>
                  <div className="hidden sm:flex items-center gap-6 text-xs shrink-0">
                    <div className="text-center">
                      <p className="text-muted-foreground">Receita</p>
                      <p className="font-semibold text-foreground">{fmt(prop.receitaBruta)}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-muted-foreground">Diária</p>
                      <p className="font-semibold text-foreground">{fmt(prop.adr)}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-muted-foreground">Ocupação</p>
                      <p className={cn(
                        "font-semibold",
                        prop.ocupacao >= 75 ? "text-emerald-600" : prop.ocupacao >= 55 ? "text-amber-600" : "text-red-500"
                      )}>
                        {prop.ocupacao}%
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-muted-foreground">Noites</p>
                      <p className="font-semibold text-foreground">{prop.noitesOcupadas}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-muted-foreground">Repasse</p>
                      <p className="font-semibold text-emerald-600">{fmt(prop.repasse)}</p>
                    </div>
                  </div>
                  {/* Mobile view */}
                  <div className="sm:hidden text-right shrink-0">
                    <p className="text-sm font-semibold text-foreground">{fmt(prop.receitaBruta)}</p>
                    <p className="text-[11px] text-muted-foreground">{prop.ocupacao}% ocp</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Resumo Financeiro */}
        <Card className="border-border shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Resumo Financeiro — {currentMesLabel}</CardTitle>
            <CardDescription className="text-xs">
              Como chegamos ao valor do seu repasse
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
                      {fmt(Math.abs(linha.valor))}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Previsão de repasse */}
            <div className="mt-3 rounded-lg bg-muted/50 px-3 py-2.5 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                Previsão de depósito: <span className="font-medium text-foreground">dia 10 de {proximoMes}</span>
              </span>
              <span className="text-xs font-medium text-muted-foreground">
                {owner.contaBancaria}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Despesas breakdown */}
        <Card className="border-border shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Detalhamento de Despesas</CardTitle>
            <CardDescription className="text-xs">Por categoria — {currentMesLabel}</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2.5">
              {(() => {
                const despesasItems = properties.flatMap((p) => [
                  { label: `Limpeza/Manutenção — ${p.nome}`, valor: p.despesasImovel },
                  { label: `Despesas Fixas — ${p.nome}`, valor: p.despesasFixas },
                ]);
                const taxaTotal = kpis.taxaGestora;
                const allItems = [
                  ...despesasItems,
                  { label: `Taxa Gestora (${kpis.taxaGestoraPercent}%)`, valor: taxaTotal },
                ];
                const totalDespesas = allItems.reduce((s, i) => s + i.valor, 0);
                const colors = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-primary"];

                return allItems.map((item, idx) => {
                  const pct = totalDespesas > 0 ? Math.round((item.valor / totalDespesas) * 100) : 0;
                  return (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">{item.label}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">{pct}%</span>
                          <span className="font-medium text-foreground w-16 text-right">
                            {fmt(item.valor)}
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-muted">
                        <div
                          className={cn("h-1.5 rounded-full", colors[idx % colors.length])}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
