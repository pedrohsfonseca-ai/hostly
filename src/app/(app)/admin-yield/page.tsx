"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AreaChart, Area, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  Building2, CalendarCheck,
  ArrowUpRight, ArrowDownRight, CheckCircle2, Circle,
  ListChecks, TrendingDown,
} from "lucide-react";
import {
  fetchImoveis, fetchReservas, fetchDespesas, fetchTarefas,
  computeFaturamentoMensal, today, addDays,
  type ImoveiRow, type ReservaRow, type DespesaRow, type TarefaRow,
} from "@/lib/queries";
import { Stat, StatGrid } from "@/components/ui/stat";
import { PageLoader } from "@/components/ui/loader";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NovaReservaDialog } from "@/components/reservas/nova-reserva-dialog";
import { fmt as formatCurrency, fmtDate as formatDate, diffDays } from "@/lib/format-utils";


/* ─── Tooltip ────────────────────────────────────────────── */
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2.5 shadow-md text-xs">
      <p className="font-semibold text-foreground mb-1.5">{label}</p>
      {payload.map((entry: any) => (
        <div key={entry.dataKey} className="flex items-center gap-2">
          <div className="h-1.5 w-1.5 rounded-full" style={{ background: entry.color }} />
          <span className="text-muted-foreground">{entry.name}:</span>
          <span className="font-medium text-foreground">{formatCurrency(entry.value)}</span>
        </div>
      ))}
    </div>
  );
};

/* ─── Status configs ─────────────────────────────────────── */
const reservaStatusConfig: Record<string, string> = {
  confirmada:   "bg-success-soft text-success border-success/20",
  em_andamento: "bg-info-soft text-info border-info/20",
  pendente:     "bg-warning-soft text-warning border-warning/20",
};

const categoriaCores: Record<string, string> = {
  gestao:     "bg-info-soft text-info border-info/20",
  limpeza:    "bg-success-soft text-success border-success/20",
  manutencao: "bg-warning-soft text-warning border-warning/20",
};
const categoriaLabels: Record<string, string> = {
  gestao: "Gestão", limpeza: "Limpeza", manutencao: "Manutenção",
};

/* ─── Booking Pace Widget ────────────────────────────────── */
function BookingPaceWidget({ reservas, imoveis }: { reservas: ReservaRow[]; imoveis: ImoveiRow[] }) {
  const todayStr = today();
  const endDate = addDays(todayStr, 30);
  let nightsBooked = 0;

  for (const r of reservas) {
    if (r.status === "cancelada" || r.status === "concluida") continue;
    const start = r.checkin > todayStr ? r.checkin : todayStr;
    const end = r.checkout < endDate ? r.checkout : endDate;
    if (start < end) nightsBooked += diffDays(start, end);
  }

  const totalNights = imoveis.length * 30;
  const pace = totalNights > 0 ? Math.round((nightsBooked / totalNights) * 100) : 0;
  const paceAnterior = 0;
  const diff = pace - paceAnterior;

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
          {diff !== 0 && (
            <span className={cn("mb-0.5 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold", diff >= 0 ? "bg-success-soft text-success" : "bg-destructive/10 text-destructive")}>
              {diff >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {diff >= 0 ? "+" : ""}{diff}pp
            </span>
          )}
        </div>
        <div className="h-2 w-full rounded-full bg-muted overflow-hidden mb-2">
          <div className="h-full rounded-full bg-[var(--color-chart-1)] transition-all" style={{ width: `${pace}%` }} />
        </div>
        <p className="text-[11.5px] text-muted-foreground">
          {nightsBooked} de {totalNights} noites reservadas
        </p>
      </CardContent>
    </Card>
  );
}

/* ─── Próximas Tarefas Widget ────────────────────────────── */
function ProximasTarefasWidget({ tarefas, onVerTodas }: { tarefas: TarefaRow[]; onVerTodas?: () => void }) {
  const todayStr = today();
  const amanha = addDays(todayStr, 1);
  const depois = addDays(todayStr, 2);
  const dias = [todayStr, amanha, depois];

  const dayLabel = (d: string) => {
    if (d === todayStr) return "Hoje";
    if (d === amanha) return "Amanhã";
    return new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
  };

  const pendentes = tarefas.filter((t) => t.status === "pendente" && dias.includes(t.data)).length;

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
          <button onClick={onVerTodas} className="text-[11.5px] font-medium text-muted-foreground hover:text-foreground transition-colors">
            Ver todas →
          </button>
        </div>
      </CardHeader>
      <CardContent className="px-3 pb-4 min-h-0 flex-1 overflow-auto space-y-3">
        {dias.map((dia) => {
          const tarefasDia = tarefas.filter((t) => t.data === dia);
          if (tarefasDia.length === 0) return null;
          return (
            <div key={dia}>
              <div className="flex items-center gap-2 px-2 mb-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60">{dayLabel(dia)}</span>
                <div className="flex-1 h-px bg-border" />
                <span className="text-[10.5px] text-muted-foreground/50">
                  {tarefasDia.filter((t) => t.status === "pendente").length} pendente{tarefasDia.filter((t) => t.status === "pendente").length !== 1 ? "s" : ""}
                </span>
              </div>
              <div className="space-y-0.5">
                {tarefasDia.map((tarefa) => (
                  <div key={tarefa.id} className={cn("flex items-start gap-2.5 rounded-md px-2 py-2 transition-colors hover:bg-muted/50", tarefa.status === "feita" && "opacity-50")}>
                    {tarefa.status === "feita"
                      ? <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-chart-1)] mt-0.5 shrink-0" />
                      : <Circle className="h-3.5 w-3.5 text-muted-foreground/40 mt-0.5 shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <p className={cn("text-[12.5px] font-medium leading-tight", tarefa.status === "feita" ? "line-through text-muted-foreground" : "text-foreground")}>
                        {tarefa.nome}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {tarefa.imovel.replace("Studio ", "")} · {tarefa.responsavel.split(" ")[0]}
                      </p>
                    </div>
                    <Badge variant="outline" className={cn("text-[9.5px] font-medium shrink-0 mt-0.5", categoriaCores[tarefa.categoria])}>
                      {categoriaLabels[tarefa.categoria]}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        {tarefas.filter((t) => dias.includes(t.data)).length === 0 && (
          <p className="text-[12px] text-muted-foreground text-center py-4">Nenhuma tarefa nos próximos 3 dias.</p>
        )}
      </CardContent>
    </Card>
  );
}

/* ─── Page ───────────────────────────────────────────────── */
export default function AdminDashboard() {
  const router = useRouter();
  const [imoveis, setImoveis] = useState<ImoveiRow[]>([]);
  const [reservas, setReservas] = useState<ReservaRow[]>([]);
  const [despesas, setDespesas] = useState<DespesaRow[]>([]);
  const [tarefas, setTarefas] = useState<TarefaRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  function loadData() {
    setLoading(true);
    Promise.all([fetchImoveis(), fetchReservas(), fetchDespesas(), fetchTarefas()])
      .then(([ims, res, desp, tar]) => {
        setImoveis(ims);
        setReservas(res);
        setDespesas(desp);
        setTarefas(tar);
      })
      .catch((err: any) => setError(err?.message ?? "Erro ao carregar dados"))
      .finally(() => setLoading(false));
  }

  useEffect(() => { loadData(); }, []);

  const faturamentoMensal = computeFaturamentoMensal(reservas, despesas, 6);
  const curr = faturamentoMensal[faturamentoMensal.length - 1] ?? { bruto: 0, liquido: 0, mes: "" };
  const prev = faturamentoMensal[faturamentoMensal.length - 2] ?? { bruto: 0, liquido: 0, mes: "" };

  const totalBrutoMes = curr.bruto;
  const totalLiquidoMes = curr.liquido;
  const imoveisOcupados = imoveis.filter((i) => i.status === "ocupado").length;
  const ocupacaoMedia = imoveis.length > 0 ? Math.round((imoveisOcupados / imoveis.length) * 100) : 0;

  const varBruto = prev.bruto > 0 ? Math.round(((curr.bruto - prev.bruto) / prev.bruto) * 100) : 0;
  const varLiquido = prev.liquido > 0 ? Math.round(((curr.liquido - prev.liquido) / prev.liquido) * 100) : 0;

  const sparkBruto = faturamentoMensal.map((d) => ({ v: d.bruto, mes: d.mes }));
  const sparkLiquido = faturamentoMensal.map((d) => ({ v: d.liquido, mes: d.mes }));

  // Reservas recentes (upcoming + in progress)
  const todayStr = today();
  const reservasRecentes = reservas
    .filter((r) => (r.status === "confirmada" || r.status === "em_andamento") && r.checkout >= todayStr)
    .sort((a, b) => a.checkin.localeCompare(b.checkin))
    .slice(0, 6);

  if (loading) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <PageHeader breadcrumb="Operação" title="Dashboard" description="Visão geral da operação em tempo real" />
        <PageLoader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <PageHeader breadcrumb="Operação" title="Dashboard" description="Visão geral da operação em tempo real" />
        <div className="flex flex-1 items-center justify-center p-6">
          <EmptyState
            icon={Building2}
            title="Erro ao carregar dados"
            description={error}
            action={
              <Button variant="outline" onClick={() => window.location.reload()}>
                Tentar novamente
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        breadcrumb="Operação"
        title="Dashboard"
        description="Visão geral da operação em tempo real"
        actions={<NovaReservaDialog imoveis={imoveis} onSuccess={loadData} />}
      />

      <main className="min-h-0 flex-1 overflow-auto p-6 space-y-5">

        {/* ── Números do mês ──────────────────────────────────
            Eram quatro cards clonados com ícone no canto. Dois deles
            mostravam sparklines FABRICADAS (`v: i + 1` — uma reta
            crescente artificial) e badge "0%" sem significado. Agora só
            os dois que têm série real carregam sparkline, e o resto é
            número com contexto.                                        */}
        <div className="rounded-lg border border-border bg-card px-6 py-5">
          <StatGrid cols={4}>
            <Stat
              label="Faturamento bruto"
              value={totalBrutoMes}
              format="currency"
              delta={varBruto}
              deltaLabel="vs mês anterior"
              sparkline={sparkBruto.map((d) => d.v)}
            />
            <Stat
              label="Faturamento líquido"
              value={totalLiquidoMes}
              format="currency"
              delta={varLiquido}
              deltaLabel="vs mês anterior"
              sparkline={sparkLiquido.map((d) => d.v)}
              footer={
                totalBrutoMes > 0 ? (
                  <span className="text-xs text-muted-foreground">
                    {Math.round((totalLiquidoMes / totalBrutoMes) * 100)}% de margem
                  </span>
                ) : undefined
              }
            />
            <Stat
              label="Imóveis ocupados"
              value={`${imoveisOcupados} / ${imoveis.length}`}
              footer={
                <span className="text-xs text-muted-foreground">
                  {imoveis.length - imoveisOcupados} disponíveis agora
                </span>
              }
            />
            <Stat
              label="Ocupação atual"
              value={ocupacaoMedia}
              format="percent"
              footer={<span className="text-xs text-muted-foreground">Meta: 75%</span>}
            />
          </StatGrid>
        </div>

        {/* ── Chart + Widgets ── */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          <div className="lg:col-span-3 flex flex-col gap-4 h-full">
            {/* Faturamento chart */}
            <Card className="border-border shadow-none flex min-h-0 flex-1 flex-col">
              <CardHeader className="pb-0 px-5 pt-5 shrink-0">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold uppercase tracking-[0.1em] text-muted-foreground">Faturamento — últimos 6 meses</CardTitle>
                    <CardDescription className="mt-1 text-xs">Bruto vs Líquido</CardDescription>
                  </div>
                  <div className="flex items-center gap-3 text-[11.5px] text-muted-foreground">
                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[var(--color-chart-1)]" />Bruto</span>
                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[var(--color-chart-2)]" />Líquido</span>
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
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                    <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v / 1000}k`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="bruto" name="Bruto" stroke="var(--color-chart-1)" strokeWidth={1.5} fill="url(#gradBruto)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                    <Area type="monotone" dataKey="liquido" name="Líquido" stroke="var(--color-chart-2)" strokeWidth={1.5} fill="url(#gradLiquido)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <BookingPaceWidget reservas={reservas} imoveis={imoveis} />
          </div>

          <div className="lg:col-span-2">
            <ProximasTarefasWidget tarefas={tarefas} onVerTodas={() => router.push("/admin-yield/operacional")} />
          </div>
        </div>

        {/* ── Reservas recentes ── */}
        <Card className="border-border shadow-none">
          <CardHeader className="px-5 pt-5 pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold uppercase tracking-[0.1em] text-muted-foreground">Reservas Recentes</CardTitle>
                <CardDescription className="text-[12px]">Próximas e em andamento</CardDescription>
              </div>
              <button onClick={() => router.push("/admin-yield/reservas")} className="text-[12px] font-medium text-muted-foreground hover:text-foreground transition-colors">Ver todas →</button>
            </div>
          </CardHeader>
          <CardContent className="px-3 pb-4">
            {reservasRecentes.length === 0 ? (
              <EmptyState size="sm" bordered={false} icon={CalendarCheck} title="Nenhuma reserva próxima" description="Novos check-ins aparecem aqui assim que forem confirmados." />
            ) : (
              <>
                <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-4 px-3 pb-2 mb-1 border-b border-border">
                  {["Imóvel / Hóspede", "Período", "Valor", "Status"].map((h) => (
                    <p key={h} className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60">{h}</p>
                  ))}
                </div>
                <div className="space-y-0.5">
                  {reservasRecentes.map((reserva) => (
                    <div key={reserva.id} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-4 rounded-md px-3 py-2.5 hover:bg-muted/50 transition-colors">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-foreground">{reserva.imovel}</p>
                        <p className="text-[11px] text-muted-foreground">{reserva.hospede}</p>
                      </div>
                      <p className="text-[12px] text-muted-foreground whitespace-nowrap">
                        {formatDate(reserva.checkin)} → {formatDate(reserva.checkout)}
                      </p>
                      <p className="text-[13px] font-semibold text-foreground whitespace-nowrap">{formatCurrency(reserva.valor)}</p>
                      <Badge variant="outline" className={cn("text-[10.5px] font-medium capitalize", reservaStatusConfig[reserva.status] ?? "bg-muted text-muted-foreground border-border")}>
                        {reserva.status.replace("_", " ")}
                      </Badge>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

      </main>
    </div>
  );
}
