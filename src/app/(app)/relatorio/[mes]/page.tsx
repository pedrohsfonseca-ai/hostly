"use client";

import { useState, useMemo, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import {
  Building2,
  ArrowUpRight,
  ArrowDownRight,
  Star,
  CheckCircle2,
  Clock,
  Printer,
  ArrowLeft,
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
import { fmt } from "@/lib/format-utils";
import Link from "next/link";
import { ValoraLogo } from "@/components/brand/valora-logo";
import { Button } from "@/components/ui/button";
import { MonthSelect } from "@/components/financeiro/month-select";
import { DRETable } from "@/components/financeiro/dre-table";
import { Stat, StatGrid } from "@/components/ui/stat";
import { PageLoader } from "@/components/ui/loader";

/* ─── Helpers ─────────────────────────────────────────────── */

function fmtPct(v: number) {
  return `${v}%`;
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
  // Comentário da gestora (escrito no print view, em /admin/proprietarios).
  // Aqui é somente-leitura.
  const [observacoes] = useState("");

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
  const [mesNome] = currentMesLabel.split(" de ");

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
      <div className="force-light flex min-h-screen items-center justify-center bg-card">
        <PageLoader />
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
    <div className="force-light min-h-screen bg-muted print:bg-card">
      {/* ─── Controls bar (hidden on print) ─── */}
      <div className="no-print sticky top-0 z-50 flex items-center justify-between gap-4 border-b border-border bg-card px-6 py-3">
        <div className="flex items-center gap-4">
          <Link
            href="/proprietario"
            className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            Voltar ao painel
          </Link>
          <span aria-hidden className="h-4 w-px bg-border" />
          <ValoraLogo size={18} on="light" />
        </div>

        {/* Estes botões existiam no código e nunca eram renderizados: a
            página do relatório não tinha como imprimir nem baixar. */}
        <div className="flex items-center gap-2">
          <MonthSelect
            options={mesOptions}
            value={mes}
            onChange={(m) => router.push(`/relatorio/${m}`)}
            size="sm"
          />
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" strokeWidth={1.5} />
            Imprimir
          </Button>
          <RelatorioDownloadButton
            filename={`Valora-relatorio-${mes}-${owner.nome.split(" ")[0]}.pdf`}
            ownerNome={owner.nome}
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
        </div>
      </div>

      {/* ─── Report content (A4 style) ─── */}
      <div className="mx-auto max-w-[794px] print:max-w-none print:w-full">

        {/* PAGE 1: Cover + Executive Summary */}
        <div className="bg-card print:min-h-screen px-12 pt-12 pb-10">

          {/* Cover Header */}
          {/* Capa: o ícone genérico dentro de um quadrado colorido saiu —
              a marca é o wordmark, e o título é serif editorial. */}
          <div className="mb-10 flex items-start justify-between gap-6 border-b border-border pb-8">
            <div className="flex flex-col gap-2.5">
              <span className="eyebrow">Prestação de contas</span>
              <h1 className="font-display text-4xl font-medium tracking-tight text-foreground first-letter:uppercase">
                {currentMesLabel}
              </h1>
              <p className="text-base text-body">
                Preparado para <span className="font-semibold text-foreground">{owner.nome}</span>
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5 pt-1">
              <ValoraLogo size={22} on="light" />
              <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-text-tertiary">
                Gestão de patrimônio
              </p>
            </div>
          </div>

          {/* Gradient Banner */}
          <div className="rounded-2xl bg-primary px-8 py-8 text-primary-foreground mb-8">
            <p className="text-sm font-medium text-primary-foreground/80 mb-1">Olá, {firstName}</p>
            <p className="text-4xl font-bold tracking-tight mb-2">{fmt(kpis.receitaBruta)}</p>
            <p className="text-primary-foreground/80 text-sm">
              gerados pelos seus imóveis de forma passiva em <span className="font-semibold first-letter:uppercase">{mesNome}</span>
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

          {/* Números do mês — filete em vez de quatro caixas com ícone
              dentro de um quadrado colorido, e sem a fileira redundante
              de pílulas que repetia métricas logo abaixo. */}
          <div className="border-y border-border py-7">
            <StatGrid cols={4}>
              <Stat
                label="Receita bruta"
                value={kpis.receitaBruta}
                format="currency"
                size="sm"
                delta={delta?.receitaDelta}
                deltaLabel="vs mês anterior"
              />
              <Stat
                label="Repasse líquido"
                value={kpis.repasse}
                format="currency"
                size="sm"
                delta={delta?.repasseDelta}
                deltaLabel="vs mês anterior"
              />
              <Stat
                label="Ocupação média"
                value={kpis.avgOccupancy}
                format="percent"
                size="sm"
                delta={delta?.occupancyDelta}
                deltaLabel="vs mês anterior"
              />
              <Stat
                label="Diária média"
                value={kpis.avgADR}
                format="currency"
                size="sm"
                delta={delta?.adrDelta}
                deltaLabel="vs mês anterior"
              />
            </StatGrid>
          </div>

          <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
            {[
              { label: "RevPAR", value: fmt(kpis.avgRevPAR) },
              { label: "Vacância", value: fmtPct(kpis.vacancia) },
              { label: "Noites ocupadas", value: `${kpis.noitesOcupadas}` },
              { label: "Taxa de gestão", value: `${kpis.taxaGestoraPercent}%` },
            ].map((item) => (
              <div key={item.label} className="flex items-baseline gap-2">
                <span className="text-2xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  {item.label}
                </span>
                <span className="nums text-sm font-semibold text-foreground">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* PAGE 2: Performance por Imóvel */}
        <div className="bg-card mt-4 print:mt-0 print:page-break-before px-12 py-10">
          <div className="mb-6 flex flex-col gap-2">
            <span className="eyebrow">Portfólio</span>
            <h2 className="font-display text-2xl font-medium tracking-tight text-foreground">
              Performance por imóvel
            </h2>
          </div>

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
          <div className="mb-6 flex flex-col gap-2">
            <span className="eyebrow">Demonstrativo</span>
            <h2 className="font-display text-2xl font-medium tracking-tight text-foreground">
              Como foi formado o seu repasse
            </h2>
          </div>

          {/* O DRE inteiro estava pintado de verde — receita, resultado E
              repasse. Aqui a hierarquia é tipográfica e o clímax é a linha
              invertida em marrom. */}
          <div className="mb-8">
            <DRETable lines={dre} variant="report" showPercent />
          </div>

          <h3 className="mb-4 text-sm font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            Detalhamento das despesas
          </h3>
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

          {/* O gráfico é o motivo desta página existir. Estava marcado
              `no-print`, então o PDF que chegava ao proprietário mostrava
              uma página intitulada "Evolução" sem evolução nenhuma — só a
              tabela. O SVG já está renderizado quando a impressão dispara,
              por isso imprime bem. */}
          <div className="h-52 mb-4 print:h-44">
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
                      <span className="text-xs font-medium first-letter:uppercase text-foreground">{row.mes}</span>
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
                  Previsto para <span className="font-medium first-letter:uppercase">{nextRepasse.dataLabel}</span>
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
                <p className="text-xs font-bold text-foreground">Valora</p>
                <p className="text-[10px] text-text-tertiary">Gestão de Short Stay</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-muted-foreground">Relatório gerado para <span className="font-medium">{owner.nome}</span></p>
              <p className="text-[10px] text-text-tertiary first-letter:uppercase">{currentMesLabel} · Confidencial</p>
            </div>
          </div>
        </div>

        {/* ─── Observações da gestora ────────────────────────────
            Havia aqui um <textarea> editável NESTA rota — mas esta é a
            página do PROPRIETÁRIO, e a análise do período é comentário da
            gestora (que a escreve no print view, em /admin/proprietarios).
            Além disso o texto nunca foi persistido: era estado local. Em
            vez de um campo que promete guardar e não guarda, a seção só
            aparece quando há texto.                                      */}
        <div className={cn(
          "bg-card mt-3 px-12 py-10",
          // só ocupa uma página inteira se houver texto: sem isto o PDF
          // terminava sempre com uma folha em branco
          observacoes.trim() && "print:min-h-screen",
        )}>
          {observacoes.trim() && (
            <>
              <div className="mb-6 flex items-center gap-2 border-l-[3px] border-highlight pl-3">
                <p className="text-[13px] font-semibold text-foreground">
                  Observações e análise do período
                </p>
              </div>
              <p className="text-[13px] leading-relaxed whitespace-pre-wrap text-body">
                {observacoes}
              </p>
            </>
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
            <p className="text-[11px] text-muted-foreground first-letter:uppercase">{currentMesLabel}</p>
          </div>
        </div>

        {/* Bottom padding for screen */}
        <div className="h-12 no-print" />
      </div>
    </div>
  );
}
