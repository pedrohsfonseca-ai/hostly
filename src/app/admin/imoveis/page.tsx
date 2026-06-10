"use client";

import { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Building2, Star, TrendingUp, TrendingDown, Minus,
  MapPin, Plus, X, ExternalLink, Clock, CheckCircle2,
  Circle, CalendarDays, User, LayoutGrid, List, ChevronDown,
  Maximize2, Minimize2, Pencil, Link2, RefreshCw, CheckCircle,
  AlertCircle,
} from "lucide-react";
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer,
} from "recharts";
import {
  fetchImoveis, fetchReservas, fetchTarefas, fetchDespesas, fetchProprietarios,
  computeImovelMetricas, getLastNMonths, today, invalidateCache,
  type ImoveiRow, type ReservaRow, type TarefaRow, type DespesaRow, type ProprietarioRow,
} from "@/lib/queries";
import { AdicionarImovelDialog } from "@/components/imoveis/adicionar-imovel-dialog";
import { NovaDespesaDialog } from "@/components/despesas/nova-despesa-dialog";
import { ModoWatch } from "@/components/imoveis/modo-watch";
import { cn } from "@/lib/utils";

/* ─── helpers ─────────────────────────────────────────── */
function fmt(v: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0 }).format(v);
}
function fmtDate(d: string) {
  return new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}
function diffDays(a: string, b: string) {
  return Math.round((new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / 86400000);
}

/* ─── Status / platform config ────────────────────────── */
const statusConfig: Record<string, {
  label: string;
  dot: string;
  badge: string;
  overlay: string;
}> = {
  "ocupado":    { label: "Ocupado",    dot: "bg-[var(--color-chart-1)]", badge: "bg-[var(--color-chart-1)]/10 text-[oklch(0.42_0.17_160)] border-[var(--color-chart-1)]/20",  overlay: "bg-[oklch(0.34_0.14_160)] text-white border-transparent" },
  "disponivel": { label: "Disponível", dot: "bg-[var(--color-chart-3)]", badge: "bg-[var(--color-chart-3)]/10 text-[oklch(0.42_0.18_250)] border-[var(--color-chart-3)]/20",  overlay: "bg-[oklch(0.38_0.15_250)] text-white border-transparent" },
  "limpeza":    { label: "Limpeza",    dot: "bg-[var(--color-chart-2)]", badge: "bg-[var(--color-chart-2)]/10 text-[oklch(0.52_0.16_85)] border-[var(--color-chart-2)]/20",   overlay: "bg-[oklch(0.52_0.17_75)] text-white border-transparent" },
  "manutencao": { label: "Manutenção", dot: "bg-destructive",            badge: "bg-destructive/10 text-destructive border-destructive/20",                                    overlay: "bg-destructive text-white border-transparent" },
};

const reservaStatusCfg: Record<string, string> = {
  "confirmada":   "bg-[var(--color-chart-1)]/10 text-[oklch(0.42_0.17_160)] border-[var(--color-chart-1)]/20",
  "em_andamento": "bg-[var(--color-chart-3)]/10 text-[oklch(0.42_0.18_250)] border-[var(--color-chart-3)]/20",
  "pendente":     "bg-[var(--color-chart-2)]/10 text-[oklch(0.52_0.16_85)] border-[var(--color-chart-2)]/20",
  "concluida":    "bg-muted text-muted-foreground border-border",
};

const plataformaCfg: Record<string, string> = {
  Airbnb:  "bg-highlight-soft text-foreground border-highlight/40",
  Booking: "bg-info-soft text-foreground border-info/40",
  Direto:  "bg-muted text-muted-foreground border-border",
};

const STATUS = ["Todos", "ocupado", "disponivel", "limpeza", "manutencao"];

type MetricsMap = Record<string, ReturnType<typeof computeImovelMetricas>>;

/* ─── Metric pill ─────────────────────────────────────── */
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-[10.5px] text-muted-foreground/60 font-medium uppercase tracking-wide leading-none mb-1">{label}</span>
      <span className="text-[14px] font-semibold text-foreground leading-none">{value}</span>
    </div>
  );
}

/* ─── Detail tooltip ───────────────────────────────────── */
const BarTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-border bg-popover px-2.5 py-1.5 shadow-md text-xs">
      <p className="text-[10.5px] text-muted-foreground mb-0.5">{label}</p>
      <p className="font-semibold text-foreground">{fmt(payload[0].value)}</p>
    </div>
  );
};

/* ─── Occupancy Calendar ──────────────────────────────── */
function OccupancyCalendar({ imovelId, reservas }: { imovelId: string; reservas: ReservaRow[] }) {
  const todayStr = today();
  const todayDate = new Date(todayStr + "T12:00:00");

  const days = Array.from({ length: 35 }, (_, i) => {
    const d = new Date(todayDate);
    d.setDate(d.getDate() + i);
    return d.toISOString().split("T")[0];
  });

  const propReservations = reservas.filter(
    (r) => r.imovelId === imovelId && r.status !== "cancelada"
  );

  function getDayStatus(day: string) {
    for (const r of propReservations) {
      if (day === r.checkin)  return "checkin";
      if (day === r.checkout) return "checkout";
      if (day > r.checkin && day < r.checkout) return "occupied";
    }
    return "available";
  }

  const weekDays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const firstDayOfWeek = new Date(days[0] + "T12:00:00").getDay();

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-3">
        Disponibilidade — próximos 35 dias
      </p>
      <div className="grid grid-cols-7 mb-1">
        {weekDays.map((d) => (
          <div key={d} className="text-center text-[9.5px] font-medium text-muted-foreground/50 py-0.5">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-[3px]">
        {Array.from({ length: firstDayOfWeek }, (_, i) => <div key={`e-${i}`} />)}
        {days.map((day) => {
          const s = getDayStatus(day);
          const isToday = day === todayStr;
          const num = new Date(day + "T12:00:00").getDate();
          return (
            <div
              key={day}
              title={day}
              className={cn(
                "flex items-center justify-center rounded-[4px] text-[11px] font-medium h-7 select-none",
                s === "checkin"   && "bg-[var(--color-chart-1)] text-white",
                s === "checkout"  && "bg-[var(--color-chart-2)]/25 text-[oklch(0.48_0.16_75)]",
                s === "occupied"  && "bg-[var(--color-chart-1)]/15 text-[oklch(0.40_0.14_160)]",
                s === "available" && "bg-muted/60 text-muted-foreground/60",
                isToday && "ring-1 ring-foreground/40 ring-offset-1 ring-offset-background"
              )}
            >
              {num}
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-4 mt-2.5 flex-wrap">
        {[
          { cls: "bg-[var(--color-chart-1)]",          label: "Check-in" },
          { cls: "bg-[var(--color-chart-1)]/15 border border-[var(--color-chart-1)]/25", label: "Ocupado" },
          { cls: "bg-[var(--color-chart-2)]/25",       label: "Checkout" },
          { cls: "bg-muted/60",                        label: "Disponível" },
        ].map(({ cls, label }) => (
          <div key={label} className="flex items-center gap-1.5">
            <div className={cn("h-2.5 w-2.5 rounded-sm", cls)} />
            <span className="text-[10.5px] text-muted-foreground">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── iCal Sync Block ──────────────────────────────────── */
function ICalSyncBlock({ imovel, onSynced }: { imovel: ImoveiRow; onSynced: () => void }) {
  const [url, setUrl]         = useState(imovel.icalUrl ?? "");
  const [syncing, setSyncing] = useState(false);
  const [copied,  setCopied]  = useState(false);
  const [result, setResult]   = useState<{ ok: boolean; message: string } | null>(null);

  const exportUrl = typeof window !== "undefined"
    ? `${window.location.origin}/api/imoveis/${imovel.id}/ical`
    : `/api/imoveis/${imovel.id}/ical`;

  async function handleSync() {
    if (!url.trim()) return;
    setSyncing(true);
    setResult(null);
    try {
      const res  = await fetch(`/api/imoveis/${imovel.id}/ical-sync`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ ical_url: url.trim() }),
      });
      const data = await res.json();
      setResult({ ok: data.ok, message: data.message ?? data.error ?? "Erro desconhecido" });
      if (data.ok) { invalidateCache("reservas", "tarefas"); onSynced(); }
    } catch {
      setResult({ ok: false, message: "Erro de rede ao sincronizar." });
    } finally {
      setSyncing(false);
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(exportUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* fallback: select the text */
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60">
        Calendário iCal
      </p>

      {/* ── Importar do Airbnb → Hostly ── */}
      <div className="rounded-lg border border-border p-4 space-y-3">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-[11px] font-semibold text-foreground">Importar do Airbnb</span>
          <span className="rounded-full bg-highlight-soft text-highlight-foreground text-[10px] font-semibold px-2 py-0.5">Etapa 1</span>
        </div>
        <p className="text-[11.5px] text-muted-foreground leading-relaxed">
          Cole o link iCal do Airbnb para sincronizar as datas ocupadas aqui no Hostly.
          <br />
          <span className="text-muted-foreground/50">Airbnb → Imóvel → Calendário → Sincronizar calendários → Copiar link de exportação</span>
        </p>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Link2 className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50" />
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.airbnb.com/calendar/ical/..."
              className="w-full rounded-md border border-border bg-background pl-8 pr-3 py-2 text-[12px] text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-border"
            />
          </div>
          <button
            onClick={handleSync}
            disabled={syncing || !url.trim()}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-2 text-[12px] font-medium transition-colors shrink-0",
              syncing || !url.trim()
                ? "bg-muted text-muted-foreground cursor-not-allowed"
                : "bg-foreground text-background hover:bg-foreground/90"
            )}
          >
            <RefreshCw className={cn("h-3.5 w-3.5", syncing && "animate-spin")} />
            {syncing ? "Sincronizando…" : "Sincronizar"}
          </button>
        </div>
        {result && (
          <div className={cn(
            "flex items-center gap-2 rounded-md px-3 py-2 text-[12px]",
            result.ok
              ? "bg-success-soft border border-success/30 text-success"
              : "bg-danger-soft border border-danger/30 text-danger"
          )}>
            {result.ok
              ? <CheckCircle className="h-3.5 w-3.5 shrink-0" />
              : <AlertCircle className="h-3.5 w-3.5 shrink-0" />}
            {result.message}
          </div>
        )}
      </div>

      {/* ── Exportar do Hostly → Airbnb ── */}
      <div className="rounded-lg border border-border p-4 space-y-3">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-[11px] font-semibold text-foreground">Exportar para o Airbnb</span>
          <span className="rounded-full bg-info-soft text-info text-[10px] font-semibold px-2 py-0.5">Etapa 2</span>
        </div>
        <p className="text-[11.5px] text-muted-foreground leading-relaxed">
          Copie este link e cole no Airbnb (Etapa 2 → "Link para outro site"). O Airbnb vai bloquear automaticamente as datas das reservas do Hostly.
        </p>
        <div className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <input
              readOnly
              value={exportUrl}
              className="w-full rounded-md border border-border bg-muted/40 px-3 py-2 text-[11.5px] text-muted-foreground focus:outline-none cursor-default truncate"
            />
          </div>
          <button
            onClick={handleCopy}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-2 text-[12px] font-medium transition-colors shrink-0",
              copied
                ? "bg-success text-white"
                : "bg-foreground text-background hover:bg-foreground/90"
            )}
          >
            {copied
              ? <><CheckCircle className="h-3.5 w-3.5" /> Copiado!</>
              : <><ExternalLink className="h-3.5 w-3.5" /> Copiar link</>}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Detail Panel ─────────────────────────────────────── */
function ImovelDetail({
  imovel,
  metricsMap,
  reservas,
  tarefas,
  despesas,
  proprietarios,
  onClose,
  onUpdate,
}: {
  imovel: ImoveiRow;
  metricsMap: MetricsMap;
  reservas: ReservaRow[];
  tarefas: TarefaRow[];
  despesas: DespesaRow[];
  proprietarios: ProprietarioRow[];
  onClose: () => void;
  onUpdate?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [editing,  setEditing]  = useState(false);

  const m = metricsMap[imovel.id];
  const st = statusConfig[imovel.status] ?? { label: imovel.status, dot: "bg-muted", badge: "" };
  const todayStr = today();
  const months = getLastNMonths(6);

  const TrendIcon = !m || m.tendencia === "neutral" ? Minus : m.tendencia === "up" ? TrendingUp : TrendingDown;
  const trendColor = !m ? "text-muted-foreground" : m.tendencia === "up" ? "text-[var(--color-chart-1)]" : m.tendencia === "down" ? "text-destructive" : "text-muted-foreground";

  const barData = (m?.sparkRevenue ?? []).map((s, i) => ({
    mes: months[i]?.label ?? "",
    v: s.v,
  }));

  const proximasReservas = reservas
    .filter((r) => r.imovelId === imovel.id && r.checkout >= todayStr && r.status !== "cancelada" && r.status !== "concluida")
    .sort((a, b) => a.checkin.localeCompare(b.checkin))
    .slice(0, 3);

  const tarefasImovel = tarefas.filter(
    (t) => t.imovelId === imovel.id && t.status === "pendente"
  );

  const proximaReserva = proximasReservas[0];
  let proximoEvento = "Sem reservas futuras";
  if (proximaReserva) {
    if (proximaReserva.status === "em_andamento") {
      proximoEvento = `Checkout em ${diffDays(todayStr, proximaReserva.checkout)} dias · ${fmtDate(proximaReserva.checkout)}`;
    } else {
      proximoEvento = `Check-in em ${diffDays(todayStr, proximaReserva.checkin)} dias · ${fmtDate(proximaReserva.checkin)}`;
    }
  }

  const plataformas: string[] = imovel.plataformas?.length
    ? imovel.plataformas
    : imovel.plataforma ? [imovel.plataforma] : [];

  /* ── Shared content blocks ── */
  const EventoBlock = (
    <div className="flex items-center gap-2.5 rounded-lg border border-border px-4 py-3">
      <CalendarDays className="h-4 w-4 text-muted-foreground shrink-0" />
      <div>
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-0.5">Próximo evento</p>
        <p className="text-[13px] font-medium text-foreground">{proximoEvento}</p>
      </div>
    </div>
  );

  const PerformanceBlock = m && (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-2.5">Performance</p>
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "ADR",             value: fmt(m.adr) },
          { label: "Ocupação",        value: `${m.occupancy}%` },
          { label: "RevPAR",          value: fmt(m.revpar) },
          { label: "Receita Bruta",   value: fmt(m.receitaBruta) },
          { label: "Receita Líquida", value: fmt(m.receitaLiquida) },
          { label: "Lead Time",       value: `${m.leadTime} dias` },
        ].map((item) => (
          <div key={item.label} className="rounded-lg border border-border px-3 py-2.5">
            <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-1">{item.label}</p>
            <p className="text-[14px] font-semibold text-foreground">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );

  const ChartBlock = (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-2.5">Receita — últimos 6 meses</p>
      <ResponsiveContainer width="100%" height={130}>
        <BarChart data={barData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
          <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-inter)" }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)", fontFamily: "var(--font-inter)" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v/1000}k`} />
          <Tooltip content={<BarTooltip />} />
          <Bar dataKey="v" fill="var(--color-chart-1)" radius={[3, 3, 0, 0]} opacity={0.85} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );

  const WatchBlock = (
    <ModoWatch
      imovelId={imovel.id ?? ""}
      imovelNome={imovel.nome}
      ownAdr={m?.adr ?? 0}
      ownOccupancy={m?.occupancy ?? 0}
    />
  );

  const ICalBlock = (
    <ICalSyncBlock imovel={imovel} onSynced={() => onUpdate?.()} />
  );

  const ReservasBlock = (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-2">
        Próximas Reservas
      </p>
      {proximasReservas.length === 0 ? (
        <p className="text-[12.5px] text-muted-foreground px-1">Nenhuma reserva futura</p>
      ) : (
        <div className="space-y-1.5">
          {proximasReservas.map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-md border border-border px-3 py-2.5">
              <div>
                <p className="text-[13px] font-medium text-foreground">{r.hospede}</p>
                <p className="text-[11.5px] text-muted-foreground mt-0.5">
                  {fmtDate(r.checkin)} → {fmtDate(r.checkout)} · {diffDays(r.checkin, r.checkout)} noites
                </p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <span className="text-[13px] font-semibold text-foreground">{fmt(r.valor)}</span>
                <Badge variant="outline" className={cn("text-[9.5px] font-medium capitalize", reservaStatusCfg[r.status] ?? "")}>
                  {r.status.replace("_", " ")}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const CalendarBlock = <OccupancyCalendar imovelId={imovel.id} reservas={reservas} />;

  const TarefasBlock = (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-2">
        Tarefas Pendentes · {tarefasImovel.length}
      </p>
      {tarefasImovel.length === 0 ? (
        <div className="flex items-center gap-2 px-1">
          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-chart-1)]" />
          <p className="text-[12.5px] text-muted-foreground">Tudo em dia</p>
        </div>
      ) : (
        <div className="space-y-0.5">
          {tarefasImovel.map((t) => (
            <div key={t.id} className="flex items-center gap-2.5 rounded-md px-2 py-2 hover:bg-muted/50 transition-colors">
              <Circle className="h-3.5 w-3.5 text-muted-foreground/40 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-[12.5px] font-medium text-foreground truncate">{t.nome}</p>
                <p className="text-[11px] text-muted-foreground">{fmtDate(t.data)} · {t.responsavel.split(" ")[0]}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const imovelDespesas = despesas
    .filter((d) => d.imovelId === imovel.id)
    .sort((a, b) => b.data.localeCompare(a.data))
    .slice(0, 5);

  const DespesasBlock = (
    <div>
      <div className="flex items-center justify-between mb-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60">
          Despesas Recentes
        </p>
        <NovaDespesaDialog
          imoveis={[imovel]}
          defaultImovelId={imovel.id}
          onSuccess={() => onUpdate?.()}
        />
      </div>
      {imovelDespesas.length === 0 ? (
        <p className="text-[12.5px] text-muted-foreground px-1">Nenhuma despesa registada</p>
      ) : (
        <div className="rounded-lg border border-border divide-y divide-border">
          {imovelDespesas.map((d) => (
            <div key={d.id} className="flex items-center justify-between px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-medium text-foreground truncate">{d.descricao}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {new Date(d.data + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "2-digit" })}
                  {" · "}{d.categoria}
                </p>
              </div>
              <span className="text-[12.5px] font-semibold text-danger ml-3 shrink-0">{fmt(d.valor)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const InfoBlock = (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-2.5">Informações</p>
      <div className="rounded-lg border border-border divide-y divide-border">
        <div className="flex items-center justify-between px-4 py-2.5">
          <span className="text-[12.5px] text-muted-foreground">Proprietário</span>
          <span className="text-[12.5px] font-medium text-foreground">{imovel.proprietario ?? "—"}</span>
        </div>
        <div className="flex items-center justify-between px-4 py-2.5">
          <span className="text-[12.5px] text-muted-foreground">Diária base</span>
          <span className="text-[12.5px] font-medium text-foreground">{imovel.diaria != null ? fmt(imovel.diaria) : "—"}</span>
        </div>
        <div className="flex items-center justify-between px-4 py-2.5">
          <span className="text-[12.5px] text-muted-foreground">Valor do imóvel</span>
          <span className="text-[12.5px] font-medium text-foreground">{imovel.valorImovel != null ? fmt(imovel.valorImovel) : "—"}</span>
        </div>
        <div className="flex items-center justify-between px-4 py-2.5">
          <span className="text-[12.5px] text-muted-foreground">Total de reservas</span>
          <span className="text-[12.5px] font-medium text-foreground">{imovel.totalReservas}</span>
        </div>
        <div className="flex items-center justify-between px-4 py-2.5">
          <span className="text-[12.5px] text-muted-foreground">Avaliação</span>
          <div className="flex items-center gap-1">
            <Star className="h-3 w-3 text-[var(--color-chart-2)] fill-[var(--color-chart-2)]" />
            <span className="text-[12.5px] font-semibold text-foreground">
              {imovel.avaliacao != null ? imovel.avaliacao.toFixed(2) : "—"}
            </span>
          </div>
        </div>
        {m && (
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-[12.5px] text-muted-foreground">Tendência</span>
            <div className="flex items-center gap-1">
              <TrendIcon className={cn("h-3.5 w-3.5", trendColor)} />
              <span className={cn("text-[12.5px] font-medium", trendColor)}>
                {m.tendencia === "up" ? "Alta" : m.tendencia === "down" ? "Queda" : "Estável"}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Edit dialog (controlled) */}
      <AdicionarImovelDialog
        proprietarios={proprietarios}
        imovel={imovel}
        open={editing}
        onOpenChange={setEditing}
        onSuccess={() => { setEditing(false); onUpdate?.(); }}
      />

      <div className="fixed inset-0 z-50 flex">
        <div className="flex-1 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />

        <div className={cn(
          "bg-background border-l border-border flex flex-col overflow-hidden shadow-2xl transition-[width] duration-300",
          expanded ? "w-screen" : "w-[500px] max-w-full"
        )}>
          {/* Cover photo header */}
          <div className="relative h-52 w-full shrink-0 overflow-hidden bg-muted">
            {imovel.foto ? (
              <img src={imovel.foto} alt={imovel.nome} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Building2 className="h-10 w-10 text-muted-foreground/30" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/20" />
            {/* Top-right action buttons */}
            <div className="absolute top-3 right-3 flex items-center gap-1.5">
              <button
                onClick={() => setEditing(true)}
                className="p-1.5 rounded-full bg-black/40 backdrop-blur-sm hover:bg-black/60 transition-colors text-white"
                title="Editar imóvel"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setExpanded((v) => !v)}
                className="p-1.5 rounded-full bg-black/40 backdrop-blur-sm hover:bg-black/60 transition-colors text-white"
                title={expanded ? "Recolher" : "Expandir"}
              >
                {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
              <button onClick={onClose} className="p-1.5 rounded-full bg-black/40 backdrop-blur-sm hover:bg-black/60 transition-colors text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="absolute bottom-0 left-0 right-0 px-5 pb-4">
              <h2 className="text-[17px] font-semibold text-white leading-tight">{imovel.nome}</h2>
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <div className="flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-white/70" />
                  <span className="text-[11.5px] text-white/80">{imovel.bairro}, {imovel.cidade}</span>
                </div>
                <Badge variant="outline" className={cn("text-[10px] font-medium backdrop-blur-sm bg-white/15 border-white/25 text-white")}>
                  <span className={cn("h-1.5 w-1.5 rounded-full mr-1.5", st.dot)} />
                  {st.label}
                </Badge>
                {plataformas.map((p) => (
                  <Badge key={p} variant="outline" className={cn("text-[10px] font-medium", plataformaCfg[p] ?? "bg-muted text-muted-foreground border-border")}>
                    {p}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {/* Body */}
          {expanded ? (
            /* ── 2-column expanded layout ── */
            <div className="flex-1 overflow-y-auto">
              <div className="grid grid-cols-2 gap-0 h-full divide-x divide-border">
                {/* Left col */}
                <div className="px-6 py-5 space-y-5 overflow-y-auto">
                  {EventoBlock}
                  {PerformanceBlock}
                  {InfoBlock}
                  {DespesasBlock}
                  {TarefasBlock}
                  {ICalBlock}
                  {WatchBlock}
                </div>
                {/* Right col */}
                <div className="px-6 py-5 space-y-5 overflow-y-auto">
                  {ChartBlock}
                  {ReservasBlock}
                  {CalendarBlock}
                </div>
              </div>
            </div>
          ) : (
            /* ── Single-column collapsed layout ── */
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {EventoBlock}
              {PerformanceBlock}
              {ChartBlock}
              {ICalBlock}
              {WatchBlock}
              {ReservasBlock}
              {CalendarBlock}
              {TarefasBlock}
              {DespesasBlock}
              {InfoBlock}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/* ─── Property Card ───────────────────────────────────── */
function PropertyCard({
  imovel,
  metricsMap,
  onClick,
}: {
  imovel: ImoveiRow;
  metricsMap: MetricsMap;
  onClick: () => void;
}) {
  const m = metricsMap[imovel.id];
  const st = statusConfig[imovel.status] ?? { label: imovel.status, dot: "bg-muted", badge: "", overlay: "" };
  const TrendIcon = !m || m.tendencia === "neutral" ? Minus : m.tendencia === "up" ? TrendingUp : TrendingDown;
  const trendColor = !m ? "text-muted-foreground" : m.tendencia === "up" ? "text-[var(--color-chart-1)]" : m.tendencia === "down" ? "text-destructive" : "text-muted-foreground";

  return (
    <Card
      className="border-border shadow-none overflow-hidden group hover:border-foreground/20 transition-colors cursor-pointer !pt-0"
      onClick={onClick}
    >
      <CardContent className="p-0">
        <div className="relative h-44 w-full overflow-hidden bg-muted">
          {imovel.foto ? (
            <img
              src={imovel.foto}
              alt={imovel.nome}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Building2 className="h-8 w-8 text-muted-foreground/30" />
            </div>
          )}
          <div className="absolute top-3 right-3">
            <Badge variant="outline" className={cn("text-[10.5px] font-semibold shadow-sm", st.overlay)}>
              <span className={cn("h-1.5 w-1.5 rounded-full mr-1.5 bg-white/60")} />
              {st.label}
            </Badge>
          </div>
          {(() => {
            const plats: string[] = imovel.plataformas?.length
              ? imovel.plataformas
              : imovel.plataforma ? [imovel.plataforma] : [];
            return plats.length > 0 ? (
              <div className="absolute bottom-3 left-3 flex gap-1 flex-wrap">
                {plats.map((p) => (
                  <Badge key={p} variant="outline" className={cn("text-[10px] font-semibold shadow-sm", plataformaCfg[p] ?? "bg-muted text-muted-foreground border-border")}>
                    {p}
                  </Badge>
                ))}
              </div>
            ) : null;
          })()}
        </div>

        <div className="flex items-start justify-between px-4 pt-3 pb-2.5">
          <div>
            <p className="text-[13.5px] font-semibold text-foreground leading-tight group-hover:underline underline-offset-2">
              {imovel.nome}
            </p>
            <div className="flex items-center gap-1 mt-0.5">
              <MapPin className="h-3 w-3 text-muted-foreground/50" />
              <span className="text-[11.5px] text-muted-foreground">{imovel.bairro}, {imovel.cidade}</span>
            </div>
          </div>
        </div>

        <div className="h-px bg-border mx-4" />

        {m ? (
          <>
            <div className="grid grid-cols-4 gap-0 divide-x divide-border px-4 py-3">
              <div className="pr-3"><Metric label="ADR"      value={fmt(m.adr)} /></div>
              <div className="px-3"><Metric label="Ocupação" value={`${m.occupancy}%`} /></div>
              <div className="px-3"><Metric label="RevPAR"   value={fmt(m.revpar)} /></div>
              <div className="pl-3"><Metric label="Receita"  value={fmt(m.receitaBruta)} /></div>
            </div>

            <div className="h-px bg-border mx-4" />

            <div className="px-4 pt-2 pb-3">
              <div className="flex items-end justify-between">
                <div className="flex-1">
                  <p className="text-[10.5px] text-muted-foreground/60 font-medium uppercase tracking-wide mb-1">Receita — 6 meses</p>
                  <ResponsiveContainer width="100%" height={40}>
                    <LineChart data={m.sparkRevenue} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
                      <Line
                        type="monotone" dataKey="v"
                        stroke={m.tendencia === "up" ? "var(--color-chart-1)" : m.tendencia === "down" ? "var(--color-chart-5)" : "var(--color-chart-3)"}
                        strokeWidth={1.5} dot={false} activeDot={{ r: 3, strokeWidth: 0 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-col items-end gap-2 pl-4 shrink-0">
                  {imovel.avaliacao != null && (
                    <div className="flex items-center gap-1">
                      <Star className="h-3 w-3 text-[var(--color-chart-2)] fill-[var(--color-chart-2)]" />
                      <span className="text-[12px] font-semibold text-foreground">{imovel.avaliacao.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <TrendIcon className={cn("h-3 w-3", trendColor)} />
                    <span className={cn("text-[11px] font-medium", trendColor)}>
                      {m.tendencia === "up" ? "Alta" : m.tendencia === "down" ? "Queda" : "Estável"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="px-4 py-4">
            <p className="text-[12px] text-muted-foreground">Sem dados suficientes</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/* ─── List View ────────────────────────────────────────── */
function ListView({
  list,
  metricsMap,
  onSelect,
}: {
  list: ImoveiRow[];
  metricsMap: MetricsMap;
  onSelect: (i: ImoveiRow) => void;
}) {
  const cols = "grid-cols-[minmax(0,2fr)_100px_80px_80px_80px_100px_90px]";
  const headers = ["Imóvel", "Status", "ADR", "Ocupação", "RevPAR", "Receita", "Avaliação"];

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <div className={cn("grid gap-0 border-b border-border bg-muted/40 px-4 py-2", cols)}>
        {headers.map((h) => (
          <span key={h} className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground/55">{h}</span>
        ))}
      </div>
      {list.map((imovel) => {
        const m  = metricsMap[imovel.id];
        const st = statusConfig[imovel.status] ?? { label: imovel.status, dot: "bg-muted", badge: "" };
        const TrendIcon  = !m || m.tendencia === "neutral" ? Minus : m.tendencia === "up" ? TrendingUp : TrendingDown;
        const trendColor = !m ? "text-muted-foreground" : m.tendencia === "up" ? "text-[var(--color-chart-1)]" : m.tendencia === "down" ? "text-destructive" : "text-muted-foreground";

        return (
          <div
            key={imovel.id}
            onClick={() => onSelect(imovel)}
            className={cn(
              "grid gap-0 px-4 py-3 border-b last:border-0 border-border items-center cursor-pointer hover:bg-muted/30 transition-colors group",
              cols
            )}
          >
            <div className="flex items-center gap-3 min-w-0">
              {imovel.foto && (
                <img src={imovel.foto} alt={imovel.nome} className="h-9 w-14 rounded-md object-cover shrink-0" />
              )}
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-foreground truncate group-hover:underline underline-offset-2">{imovel.nome}</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <MapPin className="h-2.5 w-2.5 text-muted-foreground/40 shrink-0" />
                  <span className="text-[11px] text-muted-foreground truncate">{imovel.bairro}, {imovel.cidade}</span>
                </div>
              </div>
            </div>
            <Badge variant="outline" className={cn("text-[10px] font-medium w-fit", st.badge)}>
              <span className={cn("h-1.5 w-1.5 rounded-full mr-1.5", st.dot)} />
              {st.label}
            </Badge>
            <span className="text-[13px] font-medium text-foreground">{m ? fmt(m.adr) : "—"}</span>
            <span className="text-[13px] font-medium text-foreground">{m ? `${m.occupancy}%` : "—"}</span>
            <span className="text-[13px] font-medium text-foreground">{m ? fmt(m.revpar) : "—"}</span>
            <span className="text-[13px] font-medium text-foreground">{m ? fmt(m.receitaBruta) : "—"}</span>
            <div className="flex items-center gap-1.5">
              {imovel.avaliacao != null && (
                <>
                  <Star className="h-3 w-3 text-[var(--color-chart-2)] fill-[var(--color-chart-2)]" />
                  <span className="text-[12.5px] font-semibold text-foreground">{imovel.avaliacao.toFixed(2)}</span>
                </>
              )}
              {m && <TrendIcon className={cn("h-3 w-3 ml-0.5", trendColor)} />}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Summary KPI bar ─────────────────────────────────── */
function SummaryBar({ metricsMap, count }: { metricsMap: MetricsMap; count: number }) {
  const metricas = Object.values(metricsMap);
  const n = metricas.length || 1;
  const totalBruto   = metricas.reduce((a, m) => a + m.receitaBruta, 0);
  const avgAdr       = Math.round(metricas.reduce((a, m) => a + m.adr, 0) / n);
  const avgOccupancy = Math.round(metricas.reduce((a, m) => a + m.occupancy, 0) / n);
  const avgRevpar    = Math.round(metricas.reduce((a, m) => a + m.revpar, 0) / n);
  const avgLeadTime  = Math.round(metricas.reduce((a, m) => a + m.leadTime, 0) / n);

  const stats = [
    { label: "Receita Total (mês)", value: fmt(totalBruto) },
    { label: "ADR Médio",           value: fmt(avgAdr) },
    { label: "Ocupação Média",      value: `${avgOccupancy}%` },
    { label: "RevPAR Médio",        value: fmt(avgRevpar) },
    { label: "Lead Time Médio",     value: `${avgLeadTime} dias` },
    { label: "Total de Imóveis",    value: `${count}` },
  ];

  return (
    <div className="grid grid-cols-3 gap-0 divide-x divide-border rounded-lg border border-border bg-card lg:grid-cols-6">
      {stats.map((s, i) => (
        <div key={i} className="flex flex-col px-4 py-3">
          <span className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-1">{s.label}</span>
          <span className="text-[15px] font-semibold text-foreground">{s.value}</span>
        </div>
      ))}
    </div>
  );
}

/* ─── Page ─────────────────────────────────────────────── */
type SortKey = "receita" | "ocupacao" | "adr" | "avaliacao";
type ViewMode = "grid" | "list";

const sortLabels: Record<SortKey, string> = {
  receita:   "Receita",
  ocupacao:  "Ocupação",
  adr:       "ADR",
  avaliacao: "Avaliação",
};

export default function ImoveisPage() {
  const [status,     setStatus]     = useState("Todos");
  const [sort,       setSort]       = useState<SortKey>("receita");
  const [view,       setView]       = useState<ViewMode>("grid");
  const [selected,   setSelected]   = useState<ImoveiRow | null>(null);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState<string | null>(null);
  const [imoveis,       setImoveis]       = useState<ImoveiRow[]>([]);
  const [reservas,      setReservas]      = useState<ReservaRow[]>([]);
  const [tarefas,       setTarefas]       = useState<TarefaRow[]>([]);
  const [despesas,      setDespesas]      = useState<DespesaRow[]>([]);
  const [proprietarios, setProprietarios] = useState<ProprietarioRow[]>([]);
  const [metricsMap,    setMetricsMap]    = useState<MetricsMap>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [imoveisData, reservasData, tarefasData, despesasData, propData] = await Promise.all([
        fetchImoveis(), fetchReservas(), fetchTarefas(), fetchDespesas(), fetchProprietarios(),
      ]);
      setProprietarios(propData);
      setImoveis(imoveisData);
      setReservas(reservasData);
      setTarefas(tarefasData);
      setDespesas(despesasData);
      const map: MetricsMap = {};
      for (const im of imoveisData) {
        map[im.id] = computeImovelMetricas(im.id, reservasData, despesasData);
      }
      setMetricsMap(map);
    } catch (err: any) {
      setError(err?.message ?? "Erro ao carregar imóveis");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Keep selected in sync after a reload (e.g. after editing)
  useEffect(() => {
    if (selected) {
      const updated = imoveis.find((i) => i.id === selected.id);
      if (updated) setSelected(updated);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imoveis]);

  const filtered = imoveis.filter((i) => status === "Todos" || i.status === status);

  const sorted = [...filtered].sort((a, b) => {
    const ma = metricsMap[a.id];
    const mb = metricsMap[b.id];
    if (!ma || !mb) return 0;
    if (sort === "receita")   return mb.receitaBruta - ma.receitaBruta;
    if (sort === "ocupacao")  return mb.occupancy    - ma.occupancy;
    if (sort === "adr")       return mb.adr          - ma.adr;
    if (sort === "avaliacao") return (b.avaliacao ?? 0) - (a.avaliacao ?? 0);
    return 0;
  });

  if (loading) {
    return (
      <div className="flex flex-col flex-1">
        <PageHeader
          breadcrumb="Admin"
          title="Portfólio de Imóveis"
          description="Visão consolidada de todos os ativos"
        />
        <main className="flex-1 flex items-center justify-center">
          <p className="text-[13px] text-muted-foreground">Carregando imóveis...</p>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col flex-1">
        <PageHeader
          breadcrumb="Admin"
          title="Portfólio de Imóveis"
          description="Visão consolidada de todos os ativos"
        />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-2">
            <p className="text-[13px] text-destructive font-medium">Erro ao carregar dados</p>
            <p className="text-[12px] text-muted-foreground">{error}</p>
            <button onClick={load} className="mt-2 text-[12px] underline text-muted-foreground hover:text-foreground">Tentar novamente</button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        breadcrumb="Admin"
        title="Portfólio de Imóveis"
        description="Visão consolidada de todos os ativos"
        actions={<AdicionarImovelDialog proprietarios={proprietarios} onSuccess={load} />}
      />

      <main className="flex-1 overflow-auto p-6 space-y-5">
        <SummaryBar metricsMap={metricsMap} count={imoveis.length} />

        {/* Filters bar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-[11.5px] text-muted-foreground font-medium">Status:</span>
            <div className="relative">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="appearance-none cursor-pointer rounded-md border border-border bg-background pl-3 pr-7 py-1.5 text-[12px] font-medium text-foreground hover:bg-muted transition-colors focus:outline-none"
              >
                {STATUS.map((s) => (
                  <option key={s} value={s}>{s === "Todos" ? "Todos" : statusConfig[s]?.label ?? s}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11.5px] text-muted-foreground font-medium">Ordenar:</span>
            <div className="relative">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="appearance-none cursor-pointer rounded-md border border-border bg-background pl-3 pr-7 py-1.5 text-[12px] font-medium text-foreground hover:bg-muted transition-colors focus:outline-none"
              >
                {(Object.keys(sortLabels) as SortKey[]).map((key) => (
                  <option key={key} value={key}>{sortLabels[key]}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <span className="text-[12px] text-muted-foreground">
              {sorted.length} imóvel{sorted.length !== 1 ? "is" : ""}
            </span>
            <div className="flex rounded-md border border-border overflow-hidden">
              <button
                onClick={() => setView("grid")}
                className={cn(
                  "p-1.5 transition-colors",
                  view === "grid" ? "bg-foreground text-background" : "bg-background text-muted-foreground hover:bg-muted"
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setView("list")}
                className={cn(
                  "p-1.5 transition-colors",
                  view === "list" ? "bg-foreground text-background" : "bg-background text-muted-foreground hover:bg-muted"
                )}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        {sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Building2 className="h-10 w-10 text-muted-foreground/30 mb-3" />
            <p className="text-[14px] font-medium text-muted-foreground">Nenhum imóvel encontrado</p>
            <p className="text-[12px] text-muted-foreground/60 mt-1">Ajuste os filtros acima</p>
          </div>
        ) : view === "grid" ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {sorted.map((imovel) => (
              <PropertyCard key={imovel.id} imovel={imovel} metricsMap={metricsMap} onClick={() => setSelected(imovel)} />
            ))}
          </div>
        ) : (
          <ListView list={sorted} metricsMap={metricsMap} onSelect={(i) => setSelected(i)} />
        )}
      </main>

      {selected && (
        <ImovelDetail
          imovel={selected}
          metricsMap={metricsMap}
          reservas={reservas}
          tarefas={tarefas}
          despesas={despesas}
          proprietarios={proprietarios}
          onClose={() => setSelected(null)}
          onUpdate={load}
        />
      )}
    </div>
  );
}
