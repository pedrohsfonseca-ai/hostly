"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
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
  ArrowRight,
  Building2,
  CalendarDays,
  Star,
} from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Stat, StatGrid } from "@/components/ui/stat";
import { Money, Pct } from "@/components/ui/money";
import { Delta } from "@/components/ui/delta";
import { SectionHeading, Eyebrow } from "@/components/ui/typography";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/loader";
import { Meter } from "@/components/ui/meter";
import { ChartFrame, ChartTooltip, chartTheme } from "@/components/ui/chart";
import { DRETable } from "@/components/financeiro/dre-table";
import { MonthSelect } from "@/components/financeiro/month-select";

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

/* ─── Faixa de seção ─────────────────────────────────────────
   O dashboard tinha nove blocos empilhados com peso idêntico, todos
   Card + CardTitle text-sm. Nada era mais importante do que nada.
   Aqui cada assunto é uma SEÇÃO, com respiro e fundo alternado —
   gramática de documento, não de dashboard.                      */
function Band({
  tone = "base",
  children,
  className,
}: {
  tone?: "base" | "alt";
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn(tone === "alt" && "bg-surface-2", className)}>
      <div className="mx-auto max-w-[1120px] px-6 py-14 lg:px-12">{children}</div>
    </section>
  );
}

const STATUS_REPASSE = {
  pago: { label: "Pago", variant: "success" as const },
  pendente: { label: "Pendente", variant: "warning" as const },
  atrasado: { label: "Atrasado", variant: "danger" as const },
};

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

  const owner = useMemo<ProprietarioRow | null>(
    () =>
      proprietarios.length > 0
        ? proprietarios.find((p) => p.id === currentOwner?.id) ?? currentOwner
        : currentOwner,
    [proprietarios, currentOwner]
  );

  const mesOptions = getMesOptions();
  const currentMesLabel =
    mesOptions.find((m) => m.value === selectedMes)?.label ?? mesLabel(selectedMes);
  const mesNome = currentMesLabel.split(" de ")[0];

  const kpis = useMemo(
    () => (owner ? computeOwnerKPIs(repasses, owner, selectedMes) : null),
    [repasses, owner, selectedMes]
  );
  const delta = useMemo(
    () => (owner ? computeMonthDelta(repasses, owner, selectedMes) : null),
    [repasses, owner, selectedMes]
  );
  const history = useMemo(
    () => (owner ? computeOwnerHistory(repasses, owner) : []),
    [repasses, owner]
  );
  const dre = useMemo(
    () => (owner ? computeOwnerDRE(repasses, owner, selectedMes) : []),
    [repasses, owner, selectedMes]
  );
  const forecast = useMemo(
    () => (owner ? computeOwnerForecast(reservas, owner, repasses) : null),
    [reservas, owner, repasses]
  );
  const properties = useMemo(
    () => (owner ? computeOwnerPropertyBreakdown(repasses, imoveis, owner, selectedMes) : []),
    [repasses, imoveis, owner, selectedMes]
  );
  const nextRepasse = useMemo(
    () => (owner ? computeOwnerNextRepasse(repasses, owner, selectedMes) : null),
    [repasses, owner, selectedMes]
  );
  const upcoming = useMemo(
    () => (owner ? computeOwnerUpcomingReservations(reservas, imoveis, owner, 5) : []),
    [reservas, imoveis, owner]
  );
  const numReservas = useMemo(
    () =>
      owner
        ? reservas.filter(
            (r) =>
              owner.imoveisIds.includes(r.imovelId) &&
              r.checkin.startsWith(selectedMes) &&
              r.status !== "cancelada" &&
              r.tipo !== "bloqueio"
          ).length
        : 0,
    [reservas, owner, selectedMes]
  );

  const firstName = owner?.nome.split(" ")[0] ?? "";

  if (loading) return <PageLoader />;

  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <EmptyState
          icon={Building2}
          title="Não foi possível carregar o painel"
          description={error}
          action={
            <Button variant="outline" onClick={() => window.location.reload()}>
              Tentar novamente
            </Button>
          }
        />
      </div>
    );
  }

  if (!owner) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <EmptyState
          icon={Building2}
          title="Conta não encontrada"
          description="Não foi possível carregar os dados do seu perfil. Tente sair e entrar novamente."
        />
      </div>
    );
  }

  if (!kpis || !forecast) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <EmptyState
          icon={Building2}
          title={
            owner.imoveisIds.length === 0
              ? "Nenhum imóvel associado"
              : "Sem dados para este período"
          }
          description={
            owner.imoveisIds.length === 0
              ? "A gestora ainda não associou imóveis à sua conta."
              : "Os dados do seu painel ficam disponíveis após o primeiro fecho mensal."
          }
        />
      </div>
    );
  }

  const statusCfg = nextRepasse ? STATUS_REPASSE[nextRepasse.status] : null;
  const totalDespesas = kpis.totalDespesas + kpis.taxaGestora;

  return (
    // min-h-0: sem isto os filhos flex não encolhem abaixo do conteúdo e o
    // `overflow-auto` do <main> nunca chega a rolar.
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        variant="owner"
        breadcrumb="Painel do proprietário"
        title="Visão Geral"
        actions={
          <MonthSelect options={mesOptions} value={selectedMes} onChange={setSelectedMes} />
        }
      />

      {/* O scroll vive aqui dentro, não no documento: o SidebarInset é
          `min-h-screen overflow-hidden` e o sidebar não é fixed, por isso
          deixar o body crescer desalinha a navegação. */}
      <main className="min-h-0 flex-1 overflow-auto">
      {/* ══ Topo dominante ══════════════════════════════════════
          Um número, não quatro. O repasse é a razão de o proprietário
          abrir este painel — tudo o resto é justificação dele.        */}
      <section className="px-6 pb-14 lg:px-12">
        <div className="mx-auto max-w-[1120px]">
          <div className="relative overflow-hidden rounded-xl bg-primary px-8 py-10 sm:px-12 sm:py-12">
            <span
              aria-hidden
              className="pointer-events-none absolute -right-10 -bottom-32 font-display text-[300px] leading-none text-primary-foreground/[0.04]"
            >
              V
            </span>

            <div className="relative z-10 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex flex-col gap-3">
                {/* A "carta ao proprietário" do relatório impresso,
                    condensada em duas linhas. */}
                <Eyebrow className="text-highlight">
                  Repasse de {mesNome}
                </Eyebrow>

                <Money
                  value={kpis.repasse}
                  size="hero"
                  tone="invertido"
                  className="text-[clamp(40px,6vw,64px)]"
                />

                <p className="max-w-[46ch] text-base leading-relaxed text-primary-foreground/70">
                  {firstName}, este é o valor líquido do mês, já descontadas as
                  despesas dos imóveis e a taxa de gestão.
                  {nextRepasse && (
                    <>
                      {" "}
                      Previsto para{" "}
                      <strong className="font-semibold text-primary-foreground">
                        {nextRepasse.dataLabel}
                      </strong>
                      .
                    </>
                  )}
                </p>

                <div className="mt-1 flex flex-wrap items-center gap-3">
                  {delta?.repasseDelta != null && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/10 px-3 py-1.5">
                      <Delta
                        value={delta.repasseDelta}
                        label="vs mês anterior"
                        size="xs"
                        className="text-primary-foreground [&_span]:text-primary-foreground/70"
                      />
                    </span>
                  )}
                  {statusCfg && (
                    <Badge variant={statusCfg.variant}>{statusCfg.label}</Badge>
                  )}
                </div>
              </div>

              <Button
                size="xl"
                nativeButton={false}
                render={<Link href={`/area-do-proprietario/relatorio/${selectedMes}`} />}
                className="shrink-0 bg-highlight text-primary hover:bg-highlight/90"
              >
                Ver relatório de {mesNome}
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ══ Números do mês ═════════════════════════════════════
          Filete em vez de quatro caixas iguais com ícone dentro de
          um quadrado colorido.                                       */}
      <section className="border-y border-border bg-card px-6 py-10 lg:px-12">
        <div className="mx-auto max-w-[1120px]">
          <StatGrid cols={4}>
            <Stat
              label="Receita bruta"
              value={kpis.receitaBruta}
              format="currency"
              hint="Tudo o que os hóspedes pagaram pelas estadias no mês, antes de qualquer desconto."
            />
            <Stat
              label="Ocupação"
              value={kpis.avgOccupancy}
              format="percent"
              footer={
                <span className="text-xs text-muted-foreground">
                  {kpis.noitesOcupadas} noites · {numReservas} reservas
                </span>
              }
            />
            <Stat
              label="Diária média"
              value={kpis.avgADR}
              format="currency"
              hint="Receita bruta dividida pelo número de noites ocupadas."
            />
            <Stat
              label="RevPAR"
              value={kpis.avgRevPAR}
              format="currency"
              hint="Receita por diária disponível — combina preço e ocupação numa medida só."
            />
          </StatGrid>
        </div>
      </section>

      {/* ══ Demonstrativo ══════════════════════════════════════ */}
      <Band>
        <div className="flex flex-col gap-7">
          <SectionHeading
            variant="editorial"
            eyebrow="Demonstrativo"
            title={`De onde vem o seu repasse de ${mesNome}`}
            description="Da receita bruta ao valor que entra na sua conta, linha a linha."
          />
          <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
            <DRETable lines={dre} variant="report" showPercent />

            <div className="flex flex-col gap-5">
              <Eyebrow>Composição das despesas</Eyebrow>
              <div className="flex flex-col gap-4">
                <Meter
                  label="Limpeza e manutenção"
                  value={Math.abs(dre[1]?.valor ?? 0)}
                  max={totalDespesas || 1}
                  tone="beige"
                />
                <Meter
                  label="Despesas fixas"
                  value={Math.abs(dre[2]?.valor ?? 0)}
                  max={totalDespesas || 1}
                  tone="accent"
                />
                <Meter
                  label={`Taxa de gestão (${kpis.taxaGestoraPercent}%)`}
                  value={kpis.taxaGestora}
                  max={totalDespesas || 1}
                  tone="brown"
                />
              </div>
              <p className="text-sm leading-relaxed text-body">
                As despesas somam{" "}
                <strong className="font-semibold text-foreground">
                  <Money value={totalDespesas} size="sm" />
                </strong>{" "}
                — {Math.round((totalDespesas / (kpis.receitaBruta || 1)) * 100)}% da
                receita bruta do mês.
              </p>
            </div>
          </div>
        </div>
      </Band>

      {/* ══ Desempenho ═════════════════════════════════════════ */}
      <Band tone="alt">
        <div className="flex flex-col gap-7">
          <SectionHeading
            variant="editorial"
            eyebrow="Últimos 6 meses"
            title="Desempenho"
            description="Receita bruta e repasse líquido, com a taxa de ocupação sobreposta."
          />
          <ChartFrame
            height={280}
            legend={[
              { label: "Receita bruta", color: "var(--chart-2)" },
              { label: "Repasse líquido", color: "var(--chart-1)" },
              { label: "Ocupação", color: "var(--chart-3)", dashed: true },
            ]}
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={history} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="gBruto" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gRepasse" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...chartTheme.gridProps} />
                <XAxis dataKey="mes" {...chartTheme.axisProps} dy={6} />
                <YAxis
                  {...chartTheme.axisProps}
                  width={52}
                  tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`)}
                />
                <YAxis
                  yAxisId="pct"
                  orientation="right"
                  {...chartTheme.axisProps}
                  width={40}
                  domain={[0, 100]}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--border)" }} />
                <Area
                  type="monotone"
                  dataKey="bruto"
                  name="Receita bruta"
                  stroke="var(--chart-2)"
                  strokeWidth={1.5}
                  fill="url(#gBruto)"
                />
                <Area
                  type="monotone"
                  dataKey="repasse"
                  name="Repasse"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  fill="url(#gRepasse)"
                />
                <Line
                  yAxisId="pct"
                  type="monotone"
                  dataKey="ocupacao"
                  name="Ocupação"
                  stroke="var(--chart-3)"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartFrame>
        </div>
      </Band>

      {/* ══ Imóveis ════════════════════════════════════════════ */}
      <Band>
        <div className="flex flex-col gap-7">
          <SectionHeading
            variant="editorial"
            eyebrow={`${properties.length} ${properties.length === 1 ? "imóvel" : "imóveis"}`}
            title="Seus imóveis em julho"
            action={
              <Link
                href="/area-do-proprietario/imoveis"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-accent hover:text-brand-accent-hover"
              >
                Ver todos
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </Link>
            }
          />

          {properties.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="Nenhum imóvel sob gestão"
              description="Assim que a gestora associar um imóvel à sua conta, ele aparece aqui."
            />
          ) : (
            <div className="flex flex-col divide-y divide-border border-y border-border">
              {properties.map((p) => (
                <Link
                  key={p.id}
                  href={`/area-do-proprietario/imoveis/${p.id}`}
                  className="group grid grid-cols-1 items-center gap-4 py-5 transition-colors duration-(--dur-fast) hover:bg-surface-2/60 sm:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]"
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="truncate text-base font-semibold text-foreground">
                      {p.nome}
                    </span>
                    <span className="flex items-center gap-2 truncate text-sm text-muted-foreground">
                      {p.bairro}
                      {p.avaliacao != null && (
                        <>
                          <span aria-hidden>·</span>
                          <Star className="h-3 w-3 fill-brand-accent text-brand-accent" />
                          {p.avaliacao}
                        </>
                      )}
                    </span>
                  </div>

                  <div className="flex flex-col gap-0.5">
                    <span className="text-2xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                      Receita
                    </span>
                    <Money value={p.receitaBruta} size="sm" />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-2xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                      Repasse
                    </span>
                    <Money value={p.repasse} size="sm" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-2xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                      Ocupação
                    </span>
                    <div className="flex items-center gap-2">
                      <Pct value={p.ocupacao} size="sm" />
                      <Meter value={p.ocupacao} size="xs" className="w-14" />
                    </div>
                  </div>

                  <ArrowRight
                    className="hidden h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-(--dur-base) group-hover:translate-x-0.5 group-hover:text-brand-accent sm:block"
                    strokeWidth={1.5}
                  />
                </Link>
              ))}
            </div>
          )}
        </div>
      </Band>

      {/* ══ Agenda ═════════════════════════════════════════════ */}
      <Band tone="alt" className="border-t border-border">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
          <div className="flex flex-col gap-6">
            <SectionHeading
              variant="editorial"
              eyebrow="A caminho"
              title={`Previsão de ${proximoMesLabel(selectedMes)}`}
            />
            <div className="flex flex-col gap-4">
              <Stat
                label="Faturamento previsto"
                value={forecast.previstoTotal}
                format="currency"
                size="md"
              />
              <div className="flex flex-col gap-3 border-t border-border pt-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm text-body">Reservas confirmadas</span>
                  <Money value={forecast.confirmadas} size="sm" />
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm text-body">Aguardando confirmação</span>
                  <Money value={forecast.pendentes} size="sm" tone="muted" />
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm text-body">Ocupação estimada</span>
                  <Pct value={forecast.ocupacaoEstimada} size="sm" />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-6">
            <SectionHeading variant="editorial" eyebrow="Agenda" title="Próximas reservas" />
            {upcoming.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                size="sm"
                title="Sem check-ins agendados"
                description="Novas reservas aparecem aqui assim que forem confirmadas."
              />
            ) : (
              <div className="flex flex-col divide-y divide-border border-y border-border">
                {upcoming.map((r) => (
                  <div key={r.id} className="flex items-center gap-4 py-3.5">
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-sm font-semibold text-foreground">
                        {r.imovelNome}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {r.hospede} · {r.plataforma} · {r.noites} noites
                      </span>
                    </div>
                    <div className="flex flex-col items-end gap-0.5">
                      <span className="nums text-sm font-medium text-foreground">
                        {r.checkin}
                      </span>
                      <span className="nums text-xs text-muted-foreground">
                        em {r.daysDiff}d
                      </span>
                    </div>
                    <Money value={r.valor} size="sm" className="w-24 text-right" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Band>
      </main>
    </div>
  );
}
