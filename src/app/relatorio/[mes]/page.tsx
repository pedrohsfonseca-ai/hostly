"use client";

import { useState, useMemo, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import {
  Building2,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  Star,
  CheckCircle2,
  Clock,
  Printer,
  ArrowLeft,
  BedDouble,
  Wallet,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { useAuth } from "@/contexts/auth-context";
import {
  getMesOptions,
  mesLabel,
  computeOwnerKPIs,
  computeOwnerHistory,
  computeOwnerDRE,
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
  fetchDespesasByImoveis,
  type ProprietarioRow,
  type RepasseRow,
  type ReservaRow,
  type ImoveiRow,
  type DespesaOwnerRow,
} from "@/lib/queries";

const RelatorioDownloadButton = dynamic(
  () => import("@/components/relatorio/relatorio-download-button"),
  {
    ssr: false,
    loading: () => (
      <span className="inline-flex items-center gap-2 rounded-full bg-primary/50 px-4 py-2 text-sm font-medium text-primary-foreground cursor-not-allowed">
        A preparar…
      </span>
    ),
  }
);
import { cn } from "@/lib/utils";
import Link from "next/link";

/* ─── Helpers ─────────────────────────────────────────────── */

function fmt(v: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  }).format(v);
}

function fmtPct(v: number) {
  return `${v}%`;
}

function DeltaBadge({ value }: { value: number | null | undefined }) {
  if (value == null) return null;
  const up = value >= 0;
  return (
    <span className={cn(
      "inline-flex items-center gap-0.5 text-[11px] font-medium",
      up ? "text-success" : "text-danger"
    )}>
      {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
      {up ? "+" : ""}{value}%
    </span>
  );
}

/* ─── Report Page ─────────────────────────────────────────── */

export default function RelatorioPage() {
  const params = useParams();
  const router = useRouter();
  const { currentOwner, isLoading: authLoading } = useAuth();

  const mes = (params.mes as string) ?? new Date().toISOString().slice(0, 7);

  const [proprietarios, setProprietarios] = useState<ProprietarioRow[]>([]);
  const [repasses, setRepasses] = useState<RepasseRow[]>([]);
  const [reservas, setReservas] = useState<ReservaRow[]>([]);
  const [imoveis, setImoveis] = useState<ImoveiRow[]>([]);
  const [despesas, setDespesas] = useState<DespesaOwnerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [observacoes, setObservacoes] = useState("");

  useEffect(() => {
    if (!authLoading && !currentOwner) {
      router.push("/login");
    }
  }, [authLoading, currentOwner, router]);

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
      .finally(() => setLoading(false));
  }, []);

  const owner = useMemo<ProprietarioRow | null>(
    () => proprietarios.length > 0
      ? (proprietarios.find((p) => p.id === currentOwner?.id) ?? currentOwner)
      : currentOwner,
    [proprietarios, currentOwner]
  );

  useEffect(() => {
    if (!owner) return;
    fetchDespesasByImoveis(owner.imoveisIds, mes)
      .then(setDespesas)
      .catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner?.id, mes]);

  const mesOptions = getMesOptions();
  const currentMesLabel = mesOptions.find((m) => m.value === mes)?.label ?? mesLabel(mes);
  const [mesNome, mesAno] = currentMesLabel.split(" de ");

  const kpis = useMemo(
    () => owner ? computeOwnerKPIs(repasses, owner, mes) : null,
    [repasses, owner, mes]
  );
  const delta = useMemo(
    () => owner ? computeMonthDelta(repasses, owner, mes) : null,
    [repasses, owner, mes]
  );
  const history = useMemo(
    () => owner ? computeOwnerHistory(repasses, owner) : [],
    [repasses, owner]
  );
  const dre = useMemo(
    () => owner ? computeOwnerDRE(repasses, owner, mes) : [],
    [repasses, owner, mes]
  );
  const properties = useMemo(
    () => owner ? computeOwnerPropertyBreakdown(repasses, imoveis, owner, mes) : [],
    [repasses, imoveis, owner, mes]
  );
  const nextRepasse = useMemo(
    () => owner ? computeOwnerNextRepasse(repasses, owner, mes) : null,
    [repasses, owner, mes]
  );
  const upcomingReservations = useMemo(
    () => owner ? computeOwnerUpcomingReservations(reservas, imoveis, owner, 8) : [],
    [reservas, imoveis, owner]
  );
  const rentabilidade = (owner && repasses.length > 0 && imoveis.length > 0)
    ? computeOwnerRentabilidade(repasses, imoveis, owner)
    : null;

  const [yr, mo] = mes.split("-").map(Number);
  const diasNoMes = new Date(yr, mo, 0).getDate();
  const perDay = kpis && kpis.receitaBruta > 0 ? Math.round(kpis.receitaBruta / diasNoMes) : 0;
  const firstName = owner?.nome.split(" ")[0] ?? "";

  if (authLoading || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-card">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-success border-t-transparent" />
      </div>
    );
  }

  if (!owner || !kpis) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-card">
        <div className="flex flex-col items-center gap-3 text-center px-6">
          <Building2 className="h-8 w-8 text-text-tertiary" />
          <p className="text-sm font-medium text-foreground">Relatório não disponível</p>
          <p className="text-xs text-text-tertiary max-w-xs">
            Não foi possível gerar o relatório para este período. Verifique se há dados disponíveis.
          </p>
        </div>
      </div>
    );
  }

  const totalDespesas = dre
    .filter((d) => d.tipo === "despesa")
    .reduce((s, d) => s + Math.abs(d.valor), 0);

  const despesasImovel = repasses
    .filter((r) => owner.imoveisIds.includes(r.imovelId) && r.mes === mes)
    .reduce((s, r) => s + r.despesasImovel, 0);
  const despesasFixas = repasses
    .filter((r) => owner.imoveisIds.includes(r.imovelId) && r.mes === mes)
    .reduce((s, r) => s + r.despesasFixas, 0);

  const despesasCategorias = [
    {
      label: "Limpeza e Manutenção",
      valor: despesasImovel,
      pct: totalDespesas > 0 ? Math.round((despesasImovel / totalDespesas) * 100) : 0,
      color: "bg-info",
    },
    {
      label: "Despesas Fixas (Cond./Internet)",
      valor: despesasFixas,
      pct: totalDespesas > 0 ? Math.round((despesasFixas / totalDespesas) * 100) : 0,
      color: "bg-warning",
    },
    {
      label: "Taxa de Gestão",
      valor: kpis.taxaGestora,
      pct: totalDespesas > 0 ? Math.round((kpis.taxaGestora / totalDespesas) * 100) : 0,
      color: "bg-chart-3",
    },
  ];

  return (
    <div className="min-h-screen bg-muted print:bg-card">
      {/* ─── Controls bar (hidden on print) ─── */}
      <div className="no-print sticky top-0 z-50 flex items-center justify-between bg-card border-b border-border px-6 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <Link
            href="/proprietario"
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao painel
          </Link>
          <span className="text-text-tertiary">|</span>
          <div className="flex items-center gap-1 font-heading tracking-[0.18em]">
            <span className="text-sm font-semibold text-highlight">V</span>
            <span className="text-sm font-semibold text-foreground">ALORA</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">
            Relatório de <span className="font-medium text-foreground capitalize">{currentMesLabel}</span> — {owner.nome}
          </span>
          <RelatorioDownloadButton
            filename={`relatorio-${owner?.nome?.toLowerCase().replace(/\s+/g, "-") ?? "proprietario"}-${mes}.pdf`}
            ownerNome={owner?.nome ?? ""}
            mes={mes}
            mesLabel={currentMesLabel}
            kpis={kpis}
            delta={delta}
            properties={properties}
            dre={dre}
            history={history}
            nextRepasse={nextRepasse}
            upcoming={upcomingReservations}
            despesas={despesas}
            reservas={reservas}
            observacoes={observacoes}
          />
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors"
          >
            <Printer className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ─── Report content (A4 style) ─── */}
      <div className="mx-auto max-w-[794px] print:max-w-none print:w-full">

        {/* PAGE 1: Cover + Executive Summary */}
        <div className="bg-card print:min-h-screen px-12 pt-12 pb-10">

          {/* Cover Header */}
          <div className="flex items-start justify-between mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-text-tertiary mb-1">Prestação de Contas</p>
              <h1 className="text-3xl font-bold text-foreground capitalize">{currentMesLabel}</h1>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                <Building2 className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <p className="text-base font-bold text-foreground">Hostly</p>
                <p className="text-[11px] text-text-tertiary">Gestão de Short Stay</p>
              </div>
            </div>
          </div>

          {/* Gradient Banner */}
          <div className="rounded-2xl bg-primary px-8 py-8 text-primary-foreground mb-8">
            <p className="text-sm font-medium text-primary-foreground/80 mb-1">Olá, {firstName}</p>
            <p className="text-4xl font-bold tracking-tight mb-2">{fmt(kpis.receitaBruta)}</p>
            <p className="text-primary-foreground/80 text-sm">
              gerados pelos seus imóveis de forma passiva em <span className="font-semibold capitalize">{mesNome}</span>
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-5">
              {delta?.receitaDelta != null && (
                <div className={cn(
                  "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold",
                  delta.receitaDelta >= 0 ? "bg-white/20" : "bg-white/10"
                )}>
                  {delta.receitaDelta >= 0
                    ? <ArrowUpRight className="h-3.5 w-3.5" />
                    : <ArrowDownRight className="h-3.5 w-3.5" />}
                  {delta.receitaDelta >= 0 ? "+" : ""}{delta.receitaDelta}% vs mês anterior
                </div>
              )}
              <div className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs">
                <span className="text-primary-foreground/80">por dia</span>
                <span className="font-semibold">{fmt(perDay)}</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs">
                <span className="text-primary-foreground/80">rentabilidade a.a.</span>
                <span className="font-semibold">{rentabilidade !== null ? `${rentabilidade}%` : "—"}</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs">
                <Building2 className="h-3 w-3 text-primary-foreground/70" />
                <span className="font-semibold">{owner.imoveisIds.length} imóve{owner.imoveisIds.length > 1 ? "is" : "l"}</span>
              </div>
            </div>
          </div>

          {/* KPI Grid */}
          <div className="grid grid-cols-4 gap-4 mb-8">
            {[
              {
                label: "Receita Bruta",
                value: fmt(kpis.receitaBruta),
                delta: delta?.receitaDelta,
                icon: TrendingUp,
                color: "text-success",
                bg: "bg-success-soft",
              },
              {
                label: "Repasse Líquido",
                value: fmt(kpis.repasse),
                delta: delta?.repasseDelta,
                icon: Wallet,
                color: "text-info",
                bg: "bg-info-soft",
              },
              {
                label: "Ocupação Média",
                value: fmtPct(kpis.avgOccupancy),
                delta: delta?.occupancyDelta,
                icon: BedDouble,
                color: "text-info",
                bg: "bg-info-soft",
              },
              {
                label: "Diária Média",
                value: fmt(kpis.avgADR),
                delta: delta?.adrDelta,
                icon: Star,
                color: "text-warning",
                bg: "bg-warning-soft",
              },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-xl border border-border p-4 bg-card shadow-sm">
                <div className="flex items-start justify-between mb-3">
                  <p className="text-[11px] font-medium text-muted-foreground">{kpi.label}</p>
                  <div className={cn("flex h-7 w-7 items-center justify-center rounded-lg", kpi.bg)}>
                    <kpi.icon className={cn("h-3.5 w-3.5", kpi.color)} />
                  </div>
                </div>
                <p className="text-xl font-bold text-foreground">{kpi.value}</p>
                {kpi.delta != null && (
                  <div className="mt-1">
                    <DeltaBadge value={kpi.delta} />
                    <span className="text-[10px] text-text-tertiary ml-1">vs mês anterior</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Secondary KPIs row */}
          <div className="flex flex-wrap gap-3 mb-2">
            {[
              { label: "RevPAR", value: fmt(kpis.avgRevPAR) },
              { label: "Vacância", value: fmtPct(kpis.vacancia) },
              { label: "Noites Ocupadas", value: `${kpis.noitesOcupadas} noites` },
              { label: "Taxa de Gestão", value: `${kpis.taxaGestoraPercent}%` },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1.5">
                <span className="text-[11px] text-muted-foreground">{item.label}</span>
                <span className="text-[11px] font-semibold text-foreground">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* PAGE 2: Performance por Imóvel */}
        <div className="bg-card mt-4 print:mt-0 print:page-break-before px-12 py-10">
          <h2 className="text-lg font-bold text-foreground mb-1">Performance por Imóvel</h2>
          <p className="text-sm text-muted-foreground mb-6">Resultado individual de cada imóvel em {currentMesLabel}</p>

          <div className="space-y-4">
            {properties.map((prop) => (
              <div key={prop.id} className="rounded-xl border border-border overflow-hidden">
                {/* Property header */}
                <div className="flex items-center justify-between px-5 py-4 bg-muted border-b border-border">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-success-soft">
                      <Building2 className="h-4.5 w-4.5 text-success" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{prop.nome}</p>
                      <p className="text-[11px] text-muted-foreground">{prop.bairro} · {prop.cidade}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {prop.plataforma && (
                      <span className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        prop.plataforma === "Airbnb" ? "bg-danger-soft text-danger" : "bg-info-soft text-info"
                      )}>
                        {prop.plataforma}
                      </span>
                    )}
                    {prop.avaliacao != null && (
                      <div className="flex items-center gap-1 text-[11px] text-warning font-medium">
                        <Star className="h-3 w-3 fill-warning text-warning" />
                        {prop.avaliacao.toFixed(1)}
                      </div>
                    )}
                    <span className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      prop.status === "ocupado" ? "bg-info-soft text-info"
                        : prop.status === "disponivel" ? "bg-success-soft text-success"
                        : prop.status === "limpeza" ? "bg-warning-soft text-warning"
                        : "bg-danger-soft text-danger"
                    )}>
                      {prop.status}
                    </span>
                  </div>
                </div>

                {/* Metrics grid */}
                <div className="grid grid-cols-5 divide-x divide-border px-0">
                  {[
                    { label: "Receita Bruta", value: fmt(prop.receitaBruta) },
                    { label: "Repasse", value: fmt(prop.repasse) },
                    { label: "Ocupação", value: fmtPct(prop.ocupacao) },
                    { label: "Diária Média", value: fmt(prop.adr) },
                    { label: "Noites", value: `${prop.noitesOcupadas}n` },
                  ].map((m) => (
                    <div key={m.label} className="px-4 py-3">
                      <p className="text-[10px] text-text-tertiary font-medium mb-1">{m.label}</p>
                      <p className="text-sm font-bold text-foreground">{m.value}</p>
                    </div>
                  ))}
                </div>

                {/* Occupancy bar */}
                <div className="px-5 pb-4 pt-1">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-muted">
                      <div
                        className="h-1.5 rounded-full bg-success"
                        style={{ width: `${prop.ocupacao}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-text-tertiary">{prop.ocupacao}% ocupado</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* PAGE 3: Demonstrativo Financeiro */}
        <div className="bg-card mt-4 print:mt-0 print:page-break-before px-12 py-10">
          <h2 className="text-lg font-bold text-foreground mb-1">Demonstrativo Financeiro</h2>
          <p className="text-sm text-muted-foreground mb-6">Como foi formado o valor do seu repasse em {currentMesLabel}</p>

          {/* DRE Table */}
          <div className="rounded-xl border border-border overflow-hidden mb-8">
            {dre.map((linha, i) => (
              <div
                key={i}
                className={cn(
                  "flex items-center justify-between px-5 py-3 border-b border-border last:border-0",
                  linha.tipo === "receita" && "bg-success-soft/50",
                  linha.tipo === "repasse" && "bg-success-soft/60",
                  linha.tipo === "resultado" && "bg-muted"
                )}
              >
                <p className={cn(
                  "text-sm",
                  linha.tipo === "receita" && "font-semibold text-success",
                  linha.tipo === "despesa" && "text-muted-foreground",
                  linha.tipo === "resultado" && "font-semibold text-foreground",
                  linha.tipo === "repasse" && "font-bold text-success"
                )}>
                  {linha.item}
                </p>
                <p className={cn(
                  "text-sm font-semibold tabular-nums",
                  linha.valor >= 0 ? "text-success" : "text-danger",
                  linha.tipo === "repasse" && "text-base font-bold"
                )}>
                  {fmt(linha.valor)}
                </p>
              </div>
            ))}
          </div>

          {/* Expense breakdown */}
          <h3 className="text-sm font-semibold text-foreground mb-4">Detalhamento das Despesas</h3>
          <div className="space-y-3">
            {despesasCategorias.filter((d) => d.valor > 0).map((cat) => (
              <div key={cat.label}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <div className={cn("h-2 w-2 rounded-full", cat.color)} />
                    <span className="text-xs text-muted-foreground">{cat.label}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-text-tertiary">{cat.pct}%</span>
                    <span className="text-xs font-semibold text-foreground tabular-nums">{fmt(cat.valor)}</span>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-muted">
                  <div className={cn("h-1.5 rounded-full", cat.color)} style={{ width: `${cat.pct}%` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Note */}
          <div className="mt-8 rounded-xl bg-info-soft border border-info/30 px-5 py-4">
            <p className="text-xs font-semibold text-info mb-1">Como é calculado seu repasse?</p>
            <p className="text-xs text-info leading-relaxed">
              Receita Bruta (total cobrado dos hóspedes) menos limpeza, manutenção e despesas fixas do imóvel,
              chegando à Receita Líquida. Sobre esta, aplicamos a taxa de gestão de{" "}
              <strong>{owner.taxaGestora}%</strong>, que cobre toda a operação (anúncios, atendimento, check-in,
              relatórios e suporte). O valor final é o seu repasse.
            </p>
          </div>
        </div>

        {/* PAGE 4: Histórico + Próximas Reservas + Próximo Repasse */}
        <div className="bg-card mt-4 print:mt-0 print:page-break-before px-12 py-10">
          <h2 className="text-lg font-bold text-foreground mb-1">Evolução dos Últimos 6 Meses</h2>
          <p className="text-sm text-muted-foreground mb-6">Receita bruta e repasse mês a mês</p>

          {/* Chart */}
          <div className="h-52 mb-4 no-print">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={history} barGap={2} barSize={18}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) =>
                    v >= 1000 ? `R$${(v / 1000).toFixed(0)}k` : `R$${v}`
                  }
                />
                <Tooltip
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  formatter={(value: any, name: any) => [fmt(Number(value)), name === "bruto" ? "Receita Bruta" : "Repasse"]}
                  labelStyle={{ fontSize: 12, fontWeight: 600 }}
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)" }}
                />
                <Legend
                  formatter={(v) => v === "bruto" ? "Receita Bruta" : "Repasse"}
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: 11 }}
                />
                <Bar dataKey="bruto" fill="var(--color-chart-2)" radius={[4, 4, 0, 0]} name="bruto" />
                <Bar dataKey="repasse" fill="var(--color-chart-1)" radius={[4, 4, 0, 0]} name="repasse" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* History table */}
          <div className="rounded-xl border border-border overflow-hidden mb-8">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted border-b border-border">
                  {["Mês", "Receita Bruta", "Repasse", "Ocupação", "Diária Média"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {history.map((row, i) => (
                  <tr key={i} className={cn(
                    "transition-colors",
                    row.mesValue === mes ? "bg-success-soft/60" : "hover:bg-muted/60"
                  )}>
                    <td className="px-4 py-2.5">
                      <span className="text-xs font-medium capitalize text-foreground">{row.mes}</span>
                      {row.mesValue === mes && (
                        <span className="ml-2 rounded-full bg-success px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground">atual</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-xs font-semibold text-foreground tabular-nums">{fmt(row.bruto)}</td>
                    <td className="px-4 py-2.5 text-xs font-semibold text-success tabular-nums">{fmt(row.repasse)}</td>
                    <td className="px-4 py-2.5 text-xs text-foreground tabular-nums">{fmtPct(row.ocupacao)}</td>
                    <td className="px-4 py-2.5 text-xs text-foreground tabular-nums">{fmt(row.adr)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 2-col: Next repasse + Upcoming reservations */}
          <div className="grid grid-cols-2 gap-5">
            {/* Next Repasse */}
            {nextRepasse && (
              <div className={cn(
                "rounded-xl border p-5",
                nextRepasse.status === "pago" ? "bg-success-soft border-success/30" :
                nextRepasse.status === "atrasado" ? "bg-danger-soft border-danger/30" :
                "bg-muted border-border"
              )}>
                <div className="flex items-center gap-2 mb-3">
                  {nextRepasse.status === "pago"
                    ? <CheckCircle2 className="h-4 w-4 text-success" />
                    : <Clock className="h-4 w-4 text-muted-foreground" />}
                  <span className="text-xs font-semibold text-foreground">Próximo Repasse</span>
                  <span className={cn(
                    "ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold",
                    nextRepasse.status === "pago" ? "bg-success text-primary-foreground" :
                    nextRepasse.status === "atrasado" ? "bg-danger text-primary-foreground" :
                    "bg-text-tertiary text-primary-foreground"
                  )}>
                    {nextRepasse.status === "pago" ? "Pago" :
                     nextRepasse.status === "atrasado" ? "Atrasado" : "Previsto"}
                  </span>
                </div>
                <p className="text-2xl font-bold text-foreground mb-1">{fmt(nextRepasse.valor)}</p>
                <p className="text-xs text-muted-foreground mb-3">
                  Previsto para <span className="font-medium capitalize">{nextRepasse.dataLabel}</span>
                </p>
                {nextRepasse.contaBancaria && (
                  <p className="text-[11px] text-text-tertiary font-mono">{nextRepasse.contaBancaria}</p>
                )}
              </div>
            )}

            {/* Upcoming reservations */}
            {upcomingReservations.length > 0 && (
              <div className="rounded-xl border border-border p-5">
                <p className="text-xs font-semibold text-foreground mb-3">Próximas Entradas</p>
                <div className="space-y-2.5">
                  {upcomingReservations.slice(0, 4).map((r) => (
                    <div key={r.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground">
                          {r.hospede[0]}
                        </div>
                        <div>
                          <p className="text-xs font-medium text-foreground">{r.hospede}</p>
                          <p className="text-[10px] text-text-tertiary">{r.imovelNome} · {r.noites}n</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-semibold text-foreground tabular-nums">{fmt(r.valor)}</p>
                        <p className="text-[10px] text-text-tertiary">{r.checkin}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-card mt-4 print:mt-0 border-t border-border px-12 py-6 print:page-break-inside-avoid">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary">
                <Building2 className="h-3.5 w-3.5 text-primary-foreground" />
              </div>
              <div>
                <p className="text-xs font-bold text-foreground">Hostly</p>
                <p className="text-[10px] text-text-tertiary">Gestão de Short Stay</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-muted-foreground">Relatório gerado para <span className="font-medium">{owner.nome}</span></p>
              <p className="text-[10px] text-text-tertiary capitalize">{currentMesLabel} · Confidencial</p>
            </div>
          </div>
        </div>

        {/* ─── Observações (última secção — entra no PDF) ─── */}
        <div className="bg-card mt-3 px-12 py-10 print:min-h-screen">
          <div className="flex items-center gap-2 border-l-[3px] border-highlight pl-3 mb-6">
            <p className="text-[13px] font-semibold text-foreground">Observações e Análise do Período</p>
            <span className="no-print text-[11px] text-muted-foreground">(opcional)</span>
          </div>
          <textarea
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            placeholder={`Escreva aqui a sua análise de ${mesNome}:\n\n— Como correu o mês\n— Pontos de destaque por imóvel\n— Próximos passos e acções previstas`}
            rows={10}
            className="no-print w-full rounded-lg border border-border bg-background px-4 py-3 text-[13px] text-foreground placeholder:text-muted-foreground/40 resize-none focus:outline-none focus:ring-1 focus:ring-primary/30 leading-relaxed"
          />
          {/* Preview do texto (visível em print, oculto quando textarea está vazio) */}
          {observacoes.trim() && (
            <p className="hidden print:block text-[12px] text-foreground leading-relaxed whitespace-pre-wrap">
              {observacoes}
            </p>
          )}
          {!observacoes.trim() && (
            <p className="no-print text-[11px] text-muted-foreground/60 mt-2">
              Este texto será incluído como página final no PDF ao clicar em Download.
            </p>
          )}
          {/* Assinatura no final */}
          <div className="mt-10 pt-6 border-t border-border flex justify-between items-end">
            <div>
              <p className="text-[10px] text-muted-foreground mb-1">Elaborado por</p>
              <p className="font-heading text-[15px] tracking-[0.18em] font-semibold">
                <span className="text-highlight">V</span>
                <span className="text-foreground">ALORA</span>
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">Gestão de Patrimônio Imobiliário</p>
            </div>
            <p className="text-[11px] text-muted-foreground capitalize">{currentMesLabel}</p>
          </div>
        </div>

        {/* Bottom padding for screen */}
        <div className="h-12 no-print" />
      </div>
    </div>
  );
}
