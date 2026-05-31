"use client";

import { useState, useMemo, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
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
  type ProprietarioRow,
  type RepasseRow,
  type ReservaRow,
  type ImoveiRow,
} from "@/lib/queries";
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
      up ? "text-emerald-600" : "text-red-500"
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
  const [loading, setLoading] = useState(true);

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
    () => owner ? computeOwnerUpcomingReservations(reservas, imoveis, owner, 6) : [],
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
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  if (!owner || !kpis) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3 text-center px-6">
          <Building2 className="h-8 w-8 text-gray-300" />
          <p className="text-sm font-medium text-gray-700">Relatório não disponível</p>
          <p className="text-xs text-gray-400 max-w-xs">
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
      color: "bg-blue-500",
    },
    {
      label: "Despesas Fixas (Cond./Internet)",
      valor: despesasFixas,
      pct: totalDespesas > 0 ? Math.round((despesasFixas / totalDespesas) * 100) : 0,
      color: "bg-amber-500",
    },
    {
      label: "Taxa de Gestão",
      valor: kpis.taxaGestora,
      pct: totalDespesas > 0 ? Math.round((kpis.taxaGestora / totalDespesas) * 100) : 0,
      color: "bg-purple-500",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-100 print:bg-white">
      {/* ─── Controls bar (hidden on print) ─── */}
      <div className="no-print sticky top-0 z-50 flex items-center justify-between bg-white border-b border-gray-200 px-6 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <Link
            href="/proprietario"
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao painel
          </Link>
          <span className="text-gray-300">|</span>
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-600">
              <Building2 className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-sm font-semibold text-gray-900">Hostly</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">
            Relatório de <span className="font-medium text-gray-900 capitalize">{currentMesLabel}</span> — {owner.nome}
          </span>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
          >
            <Printer className="h-4 w-4" />
            Exportar PDF
          </button>
        </div>
      </div>

      {/* ─── Report content (A4 style) ─── */}
      <div className="mx-auto max-w-[794px] print:max-w-none print:w-full">

        {/* PAGE 1: Cover + Executive Summary */}
        <div className="bg-white print:min-h-screen px-12 pt-12 pb-10">

          {/* Cover Header */}
          <div className="flex items-start justify-between mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-1">Prestação de Contas</p>
              <h1 className="text-3xl font-bold text-gray-900 capitalize">{currentMesLabel}</h1>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600">
                <Building2 className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-base font-bold text-gray-900">Hostly</p>
                <p className="text-[11px] text-gray-400">Gestão de Short Stay</p>
              </div>
            </div>
          </div>

          {/* Gradient Banner */}
          <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-500 px-8 py-8 text-white mb-8">
            <p className="text-sm font-medium text-emerald-100 mb-1">Olá, {firstName}</p>
            <p className="text-4xl font-bold tracking-tight mb-2">{fmt(kpis.receitaBruta)}</p>
            <p className="text-emerald-100 text-sm">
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
                <span className="text-emerald-100">por dia</span>
                <span className="font-semibold">{fmt(perDay)}</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs">
                <span className="text-emerald-100">rentabilidade a.a.</span>
                <span className="font-semibold">{rentabilidade !== null ? `${rentabilidade}%` : "—"}</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs">
                <Building2 className="h-3 w-3 text-emerald-200" />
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
                color: "text-emerald-600",
                bg: "bg-emerald-50",
              },
              {
                label: "Repasse Líquido",
                value: fmt(kpis.repasse),
                delta: delta?.repasseDelta,
                icon: Wallet,
                color: "text-blue-600",
                bg: "bg-blue-50",
              },
              {
                label: "Ocupação Média",
                value: fmtPct(kpis.avgOccupancy),
                delta: delta?.occupancyDelta,
                icon: BedDouble,
                color: "text-purple-600",
                bg: "bg-purple-50",
              },
              {
                label: "Diária Média",
                value: fmt(kpis.avgADR),
                delta: delta?.adrDelta,
                icon: Star,
                color: "text-amber-600",
                bg: "bg-amber-50",
              },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-xl border border-gray-100 p-4 bg-white shadow-sm">
                <div className="flex items-start justify-between mb-3">
                  <p className="text-[11px] font-medium text-gray-500">{kpi.label}</p>
                  <div className={cn("flex h-7 w-7 items-center justify-center rounded-lg", kpi.bg)}>
                    <kpi.icon className={cn("h-3.5 w-3.5", kpi.color)} />
                  </div>
                </div>
                <p className="text-xl font-bold text-gray-900">{kpi.value}</p>
                {kpi.delta != null && (
                  <div className="mt-1">
                    <DeltaBadge value={kpi.delta} />
                    <span className="text-[10px] text-gray-400 ml-1">vs mês anterior</span>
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
              <div key={item.label} className="flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5">
                <span className="text-[11px] text-gray-500">{item.label}</span>
                <span className="text-[11px] font-semibold text-gray-900">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* PAGE 2: Performance por Imóvel */}
        <div className="bg-white mt-4 print:mt-0 print:page-break-before px-12 py-10">
          <h2 className="text-lg font-bold text-gray-900 mb-1">Performance por Imóvel</h2>
          <p className="text-sm text-gray-500 mb-6">Resultado individual de cada imóvel em {currentMesLabel}</p>

          <div className="space-y-4">
            {properties.map((prop) => (
              <div key={prop.id} className="rounded-xl border border-gray-100 overflow-hidden">
                {/* Property header */}
                <div className="flex items-center justify-between px-5 py-4 bg-gray-50 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100">
                      <Building2 className="h-4.5 w-4.5 text-emerald-700" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{prop.nome}</p>
                      <p className="text-[11px] text-gray-500">{prop.bairro} · {prop.cidade}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {prop.plataforma && (
                      <span className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        prop.plataforma === "Airbnb" ? "bg-red-50 text-red-600" : "bg-blue-50 text-blue-600"
                      )}>
                        {prop.plataforma}
                      </span>
                    )}
                    {prop.avaliacao != null && (
                      <div className="flex items-center gap-1 text-[11px] text-amber-600 font-medium">
                        <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                        {prop.avaliacao.toFixed(1)}
                      </div>
                    )}
                    <span className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      prop.status === "ocupado" ? "bg-blue-50 text-blue-700"
                        : prop.status === "disponivel" ? "bg-emerald-50 text-emerald-700"
                        : prop.status === "limpeza" ? "bg-amber-50 text-amber-700"
                        : "bg-red-50 text-red-700"
                    )}>
                      {prop.status}
                    </span>
                  </div>
                </div>

                {/* Metrics grid */}
                <div className="grid grid-cols-5 divide-x divide-gray-100 px-0">
                  {[
                    { label: "Receita Bruta", value: fmt(prop.receitaBruta) },
                    { label: "Repasse", value: fmt(prop.repasse) },
                    { label: "Ocupação", value: fmtPct(prop.ocupacao) },
                    { label: "Diária Média", value: fmt(prop.adr) },
                    { label: "Noites", value: `${prop.noitesOcupadas}n` },
                  ].map((m) => (
                    <div key={m.label} className="px-4 py-3">
                      <p className="text-[10px] text-gray-400 font-medium mb-1">{m.label}</p>
                      <p className="text-sm font-bold text-gray-900">{m.value}</p>
                    </div>
                  ))}
                </div>

                {/* Occupancy bar */}
                <div className="px-5 pb-4 pt-1">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-gray-100">
                      <div
                        className="h-1.5 rounded-full bg-emerald-500"
                        style={{ width: `${prop.ocupacao}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-gray-400">{prop.ocupacao}% ocupado</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* PAGE 3: Demonstrativo Financeiro */}
        <div className="bg-white mt-4 print:mt-0 print:page-break-before px-12 py-10">
          <h2 className="text-lg font-bold text-gray-900 mb-1">Demonstrativo Financeiro</h2>
          <p className="text-sm text-gray-500 mb-6">Como foi formado o valor do seu repasse em {currentMesLabel}</p>

          {/* DRE Table */}
          <div className="rounded-xl border border-gray-100 overflow-hidden mb-8">
            {dre.map((linha, i) => (
              <div
                key={i}
                className={cn(
                  "flex items-center justify-between px-5 py-3 border-b border-gray-50 last:border-0",
                  linha.tipo === "receita" && "bg-emerald-50/50",
                  linha.tipo === "repasse" && "bg-emerald-100/60",
                  linha.tipo === "resultado" && "bg-gray-50"
                )}
              >
                <p className={cn(
                  "text-sm",
                  linha.tipo === "receita" && "font-semibold text-emerald-700",
                  linha.tipo === "despesa" && "text-gray-600",
                  linha.tipo === "resultado" && "font-semibold text-gray-700",
                  linha.tipo === "repasse" && "font-bold text-emerald-700"
                )}>
                  {linha.item}
                </p>
                <p className={cn(
                  "text-sm font-semibold tabular-nums",
                  linha.valor >= 0 ? "text-emerald-700" : "text-red-600",
                  linha.tipo === "repasse" && "text-base font-bold"
                )}>
                  {fmt(linha.valor)}
                </p>
              </div>
            ))}
          </div>

          {/* Expense breakdown */}
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Detalhamento das Despesas</h3>
          <div className="space-y-3">
            {despesasCategorias.filter((d) => d.valor > 0).map((cat) => (
              <div key={cat.label}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <div className={cn("h-2 w-2 rounded-full", cat.color)} />
                    <span className="text-xs text-gray-600">{cat.label}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-gray-400">{cat.pct}%</span>
                    <span className="text-xs font-semibold text-gray-900 tabular-nums">{fmt(cat.valor)}</span>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-gray-100">
                  <div className={cn("h-1.5 rounded-full", cat.color)} style={{ width: `${cat.pct}%` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Note */}
          <div className="mt-8 rounded-xl bg-blue-50 border border-blue-100 px-5 py-4">
            <p className="text-xs font-semibold text-blue-700 mb-1">Como é calculado seu repasse?</p>
            <p className="text-xs text-blue-600 leading-relaxed">
              Receita Bruta (total cobrado dos hóspedes) menos limpeza, manutenção e despesas fixas do imóvel,
              chegando à Receita Líquida. Sobre esta, aplicamos a taxa de gestão de{" "}
              <strong>{owner.taxaGestora}%</strong>, que cobre toda a operação (anúncios, atendimento, check-in,
              relatórios e suporte). O valor final é o seu repasse.
            </p>
          </div>
        </div>

        {/* PAGE 4: Histórico + Próximas Reservas + Próximo Repasse */}
        <div className="bg-white mt-4 print:mt-0 print:page-break-before px-12 py-10">
          <h2 className="text-lg font-bold text-gray-900 mb-1">Evolução dos Últimos 6 Meses</h2>
          <p className="text-sm text-gray-500 mb-6">Receita bruta e repasse mês a mês</p>

          {/* Chart */}
          <div className="h-52 mb-4 no-print">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={history} barGap={2} barSize={18}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 10, fill: "#9ca3af" }}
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
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e5e7eb" }}
                />
                <Legend
                  formatter={(v) => v === "bruto" ? "Receita Bruta" : "Repasse"}
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: 11 }}
                />
                <Bar dataKey="bruto" fill="#d1fae5" radius={[4, 4, 0, 0]} name="bruto" />
                <Bar dataKey="repasse" fill="#10b981" radius={[4, 4, 0, 0]} name="repasse" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* History table */}
          <div className="rounded-xl border border-gray-100 overflow-hidden mb-8">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  {["Mês", "Receita Bruta", "Repasse", "Ocupação", "Diária Média"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {history.map((row, i) => (
                  <tr key={i} className={cn(
                    "transition-colors",
                    row.mesValue === mes ? "bg-emerald-50/60" : "hover:bg-gray-50/60"
                  )}>
                    <td className="px-4 py-2.5">
                      <span className="text-xs font-medium capitalize text-gray-700">{row.mes}</span>
                      {row.mesValue === mes && (
                        <span className="ml-2 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[9px] font-bold text-white">atual</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-xs font-semibold text-gray-900 tabular-nums">{fmt(row.bruto)}</td>
                    <td className="px-4 py-2.5 text-xs font-semibold text-emerald-700 tabular-nums">{fmt(row.repasse)}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-700 tabular-nums">{fmtPct(row.ocupacao)}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-700 tabular-nums">{fmt(row.adr)}</td>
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
                nextRepasse.status === "pago" ? "bg-emerald-50 border-emerald-200" :
                nextRepasse.status === "atrasado" ? "bg-red-50 border-red-200" :
                "bg-gray-50 border-gray-200"
              )}>
                <div className="flex items-center gap-2 mb-3">
                  {nextRepasse.status === "pago"
                    ? <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    : <Clock className="h-4 w-4 text-gray-500" />}
                  <span className="text-xs font-semibold text-gray-700">Próximo Repasse</span>
                  <span className={cn(
                    "ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold",
                    nextRepasse.status === "pago" ? "bg-emerald-500 text-white" :
                    nextRepasse.status === "atrasado" ? "bg-red-500 text-white" :
                    "bg-gray-400 text-white"
                  )}>
                    {nextRepasse.status === "pago" ? "Pago" :
                     nextRepasse.status === "atrasado" ? "Atrasado" : "Previsto"}
                  </span>
                </div>
                <p className="text-2xl font-bold text-gray-900 mb-1">{fmt(nextRepasse.valor)}</p>
                <p className="text-xs text-gray-500 mb-3">
                  Previsto para <span className="font-medium capitalize">{nextRepasse.dataLabel}</span>
                </p>
                {nextRepasse.contaBancaria && (
                  <p className="text-[11px] text-gray-400 font-mono">{nextRepasse.contaBancaria}</p>
                )}
              </div>
            )}

            {/* Upcoming reservations */}
            {upcomingReservations.length > 0 && (
              <div className="rounded-xl border border-gray-100 p-5">
                <p className="text-xs font-semibold text-gray-700 mb-3">Próximas Entradas</p>
                <div className="space-y-2.5">
                  {upcomingReservations.slice(0, 4).map((r) => (
                    <div key={r.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-[10px] font-bold text-gray-600">
                          {r.hospede[0]}
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-900">{r.hospede}</p>
                          <p className="text-[10px] text-gray-400">{r.imovelNome} · {r.noites}n</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-semibold text-gray-900 tabular-nums">{fmt(r.valor)}</p>
                        <p className="text-[10px] text-gray-400">{r.checkin}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-white mt-4 print:mt-0 border-t border-gray-100 px-12 py-6 print:page-break-inside-avoid">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-600">
                <Building2 className="h-3.5 w-3.5 text-white" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-700">Hostly</p>
                <p className="text-[10px] text-gray-400">Gestão de Short Stay</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-gray-500">Relatório gerado para <span className="font-medium">{owner.nome}</span></p>
              <p className="text-[10px] text-gray-400 capitalize">{currentMesLabel} · Confidencial</p>
            </div>
          </div>
        </div>

        {/* Bottom padding for screen */}
        <div className="h-12 no-print" />
      </div>
    </div>
  );
}
