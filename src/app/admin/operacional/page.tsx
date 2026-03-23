"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  Circle,
  LogOut,
  LogIn,
  ClipboardList,
  Wrench,
  AlertTriangle,
  Clock,
  CalendarDays,
  Sparkles,
  Settings2,
  ChevronDown,
} from "lucide-react";
import {
  reservas,
  imoveis,
  tarefasProximas,
  manutencoes,
  categoriaLabels,
  type TarefaCategoria,
  type Manutencao,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";

/* ─── Constants ───────────────────────────────────────── */
const TODAY = "2026-03-22";

/* ─── Tabs ────────────────────────────────────────────── */
type Tab = "hoje" | "tarefas" | "limpeza" | "manutencao";

const TAB_LABELS: Record<Tab, string> = {
  hoje:       "Hoje",
  tarefas:    "Tarefas",
  limpeza:    "Limpeza",
  manutencao: "Manutenção",
};

/* ─── Platform config ─────────────────────────────────── */
const plataformaCfg: Record<string, string> = {
  Airbnb:  "bg-[#FF5A5F] text-white",
  Booking: "bg-[#003580] text-white",
  Direto:  "bg-foreground text-background",
};

/* ─── Categoria config ────────────────────────────────── */
const categoriaCfg: Record<
  TarefaCategoria,
  { label: string; badge: string; dot: string }
> = {
  gestao:    { label: "Gestão",     badge: "bg-blue-50 text-blue-700 border-blue-200",   dot: "bg-blue-500"   },
  limpeza:   { label: "Limpeza",    badge: "bg-green-50 text-green-700 border-green-200", dot: "bg-green-500" },
  manutencao:{ label: "Manutenção", badge: "bg-amber-50 text-amber-700 border-amber-200", dot: "bg-amber-500" },
};

/* ─── Criticidade config ──────────────────────────────── */
const criticidadeCfg: Record<
  Manutencao["criticidade"],
  { label: string; badge: string; dot: string }
> = {
  urgente:   { label: "Urgente",    badge: "bg-red-50 text-red-700 border-red-200",       dot: "bg-red-500"    },
  programada:{ label: "Programada", badge: "bg-amber-50 text-amber-700 border-amber-200", dot: "bg-amber-500"  },
  baixa:     { label: "Baixa",      badge: "bg-muted text-muted-foreground border-border", dot: "bg-muted-foreground/40" },
};

const statusManutencaoCfg: Record<
  Manutencao["status"],
  { label: string; badge: string }
> = {
  aberta:       { label: "Aberta",       badge: "bg-muted text-muted-foreground border-border" },
  em_andamento: { label: "Em andamento", badge: "bg-blue-50 text-blue-700 border-blue-200"      },
  concluida:    { label: "Concluída",    badge: "bg-green-50 text-green-700 border-green-200"   },
};

/* ─── 7-day range ─────────────────────────────────────── */
const WEEK_DAYS = Array.from({ length: 7 }, (_, i) => {
  const d = new Date(TODAY + "T12:00:00");
  d.setDate(d.getDate() + i);
  return d.toISOString().slice(0, 10);
});

const DAY_NAMES = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];

function dayLabel(dateStr: string) {
  const d = new Date(dateStr + "T12:00:00");
  return DAY_NAMES[d.getDay()];
}

function dayNum(dateStr: string) {
  return new Date(dateStr + "T12:00:00").getDate();
}

/* ─── Helpers ─────────────────────────────────────────── */
function diffDays(a: string, b: string) {
  return Math.round(
    (new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / 86400000,
  );
}

function imovelFoto(id: string | undefined) {
  if (!id) return undefined;
  return imoveis.find((im) => im.id === id)?.foto;
}

function shortName(fullName: string) {
  // "Studio Manaíra 101" → "Manaíra 101"
  return fullName.replace(/^Studio\s+/i, "");
}

/* ─── Cleaning type detection ─────────────────────────── */
function limpezaType(nome: string): "pos-checkout" | "pre-checkin" | "outra" {
  const n = nome.toLowerCase();
  if (n.includes("pós checkout") || n.includes("pos checkout")) return "pos-checkout";
  if (n.includes("pré check-in") || n.includes("pre check-in") || n.includes("pré checkin")) return "pre-checkin";
  return "outra";
}

/* ─────────────────────────────────────────────────────── */
/*  TAB 1 — HOJE                                          */
/* ─────────────────────────────────────────────────────── */
function TabHoje() {
  const checkouts = reservas.filter((r) => r.checkout === TODAY);
  const checkins  = reservas.filter((r) => r.checkin  === TODAY);
  const tarefasHoje = tarefasProximas.filter(
    (t) => t.data === TODAY && t.status === "pendente",
  );

  return (
    <div className="space-y-5">
      {/* ── KPI chips ── */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3.5 py-1.5 text-[12.5px] font-medium text-foreground">
          <LogOut className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="font-semibold">{checkouts.length}</span> checkouts
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3.5 py-1.5 text-[12.5px] font-medium text-foreground">
          <LogIn className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="font-semibold">{checkins.length}</span> check-ins
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3.5 py-1.5 text-[12.5px] font-medium text-foreground">
          <ClipboardList className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="font-semibold">{tarefasHoje.length}</span> tarefas pendentes
        </div>
      </div>

      {/* ── Movimentação do Dia ── */}
      <div>
        <h2 className="mb-3 text-[13px] font-semibold text-foreground">
          Movimentação do Dia
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Checkouts */}
          <Card className="border-border shadow-none">
            <CardHeader className="px-5 pt-4 pb-2">
              <CardTitle className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
                <LogOut className="h-4 w-4 text-muted-foreground" />
                Checkouts Hoje
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-4">
              {checkouts.length === 0 ? (
                <p className="text-[12px] text-muted-foreground italic">
                  Nenhum checkout hoje.
                </p>
              ) : (
                <ul className="space-y-3">
                  {checkouts.map((r) => {
                    const foto = imovelFoto(r.imovelId);
                    const noites = diffDays(r.checkin, r.checkout);
                    return (
                      <li key={r.id} className="flex items-center gap-3">
                        {foto ? (
                          <img
                            src={foto}
                            alt={r.imovel}
                            className="h-10 w-14 rounded-md object-cover shrink-0"
                          />
                        ) : (
                          <div className="h-10 w-14 rounded-md bg-muted shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium text-foreground">
                            {r.hospede}
                          </p>
                          <p className="text-[11.5px] text-muted-foreground">
                            {shortName(r.imovel)}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span
                            className={cn(
                              "rounded px-1.5 py-0.5 text-[10.5px] font-semibold",
                              plataformaCfg[r.plataforma] ?? "bg-muted text-muted-foreground",
                            )}
                          >
                            {r.plataforma}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {noites} noite{noites !== 1 ? "s" : ""}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Check-ins */}
          <Card className="border-border shadow-none">
            <CardHeader className="px-5 pt-4 pb-2">
              <CardTitle className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
                <LogIn className="h-4 w-4 text-muted-foreground" />
                Check-ins Hoje
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-4">
              {checkins.length === 0 ? (
                <p className="text-[12px] text-muted-foreground italic">
                  Nenhum check-in hoje.
                </p>
              ) : (
                <ul className="space-y-3">
                  {checkins.map((r) => {
                    const foto = imovelFoto(r.imovelId);
                    const noites = diffDays(r.checkin, r.checkout);
                    return (
                      <li key={r.id} className="flex items-center gap-3">
                        {foto ? (
                          <img
                            src={foto}
                            alt={r.imovel}
                            className="h-10 w-14 rounded-md object-cover shrink-0"
                          />
                        ) : (
                          <div className="h-10 w-14 rounded-md bg-muted shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium text-foreground">
                            {r.hospede}
                          </p>
                          <p className="text-[11.5px] text-muted-foreground">
                            {shortName(r.imovel)}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span
                            className={cn(
                              "rounded px-1.5 py-0.5 text-[10.5px] font-semibold",
                              plataformaCfg[r.plataforma] ?? "bg-muted text-muted-foreground",
                            )}
                          >
                            {r.plataforma}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {noites} noite{noites !== 1 ? "s" : ""}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Tarefas do Dia ── */}
      <div>
        <h2 className="mb-3 text-[13px] font-semibold text-foreground">
          Tarefas do Dia
        </h2>
        <Card className="border-border shadow-none">
          <CardContent className="px-5 py-4">
            {tarefasProximas.filter((t) => t.data === TODAY).length === 0 ? (
              <p className="text-[12px] text-muted-foreground italic">
                Nenhuma tarefa para hoje.
              </p>
            ) : (
              <ul className="space-y-2">
                {tarefasProximas
                  .filter((t) => t.data === TODAY)
                  .map((t) => {
                    const cfg = categoriaCfg[t.categoria];
                    const feita = t.status === "feita";
                    return (
                      <li
                        key={t.id}
                        className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted/50 transition-colors"
                      >
                        {feita ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-green-500" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-muted-foreground/50" />
                        )}
                        <span
                          className={cn(
                            "flex-1 text-[13px]",
                            feita
                              ? "line-through text-muted-foreground"
                              : "text-foreground",
                          )}
                        >
                          {t.nome}
                        </span>
                        <span className="text-[11.5px] text-muted-foreground shrink-0">
                          {shortName(t.imovel)}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10.5px] font-medium border shrink-0",
                            "bg-muted text-muted-foreground border-border",
                          )}
                        >
                          {t.responsavel}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10.5px] font-medium border shrink-0",
                            cfg.badge,
                          )}
                        >
                          {cfg.label}
                        </span>
                      </li>
                    );
                  })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────── */
/*  TAB 2 — TAREFAS                                       */
/* ─────────────────────────────────────────────────────── */
function TabTarefas() {
  const [periodo, setPeriodo]   = useState<"hoje" | "7dias">("7dias");
  const [resp, setResp]         = useState<"todos" | "Pedro" | "Maria">("todos");
  const [cat, setCat]           = useState<"todas" | TarefaCategoria>("todas");
  const [status, setStatus]     = useState<"todas" | "pendente" | "feita">("todas");

  const filteredTarefas = tarefasProximas.filter((t) => {
    if (periodo === "hoje" && t.data !== TODAY) return false;
    if (periodo === "7dias" && (t.data < TODAY || t.data > WEEK_DAYS[6])) return false;
    if (resp !== "todos" && t.responsavel !== resp) return false;
    if (cat !== "todas" && t.categoria !== cat) return false;
    if (status !== "todas" && t.status !== status) return false;
    return true;
  });

  // Group by date
  const byDate: Record<string, typeof filteredTarefas> = {};
  for (const t of filteredTarefas) {
    if (!byDate[t.data]) byDate[t.data] = [];
    byDate[t.data].push(t);
  }
  const sortedDates = Object.keys(byDate).sort();

  function formatDayHeader(dateStr: string) {
    const d = new Date(dateStr + "T12:00:00");
    const dayNames = [
      "Domingo", "Segunda-feira", "Terça-feira",
      "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado",
    ];
    const months = [
      "jan", "fev", "mar", "abr", "mai", "jun",
      "jul", "ago", "set", "out", "nov", "dez",
    ];
    if (dateStr === TODAY) return "Hoje";
    return `${dayNames[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]}`;
  }

  return (
    <div className="space-y-4">
      {/* ── Filter bar ── */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Período */}
        <div className="relative">
          <select
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value as "hoje" | "7dias")}
            className="appearance-none cursor-pointer rounded-md border border-border bg-background pl-3 pr-7 py-1.5 text-[12px] font-medium text-foreground hover:bg-muted transition-colors focus:outline-none"
          >
            <option value="hoje">Hoje</option>
            <option value="7dias">Próx. 7 dias</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        </div>

        {/* Responsável */}
        <div className="relative">
          <select
            value={resp}
            onChange={(e) => setResp(e.target.value as "todos" | "Pedro" | "Maria")}
            className="appearance-none cursor-pointer rounded-md border border-border bg-background pl-3 pr-7 py-1.5 text-[12px] font-medium text-foreground hover:bg-muted transition-colors focus:outline-none"
          >
            <option value="todos">Todos responsáveis</option>
            <option value="Pedro">Pedro</option>
            <option value="Maria">Maria</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        </div>

        {/* Categoria */}
        <div className="relative">
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value as "todas" | TarefaCategoria)}
            className="appearance-none cursor-pointer rounded-md border border-border bg-background pl-3 pr-7 py-1.5 text-[12px] font-medium text-foreground hover:bg-muted transition-colors focus:outline-none"
          >
            <option value="todas">Todas categorias</option>
            <option value="gestao">Gestão</option>
            <option value="limpeza">Limpeza</option>
            <option value="manutencao">Manutenção</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        </div>

        {/* Status */}
        <div className="relative ml-auto">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "todas" | "pendente" | "feita")}
            className="appearance-none cursor-pointer rounded-md border border-border bg-background pl-3 pr-7 py-1.5 text-[12px] font-medium text-foreground hover:bg-muted transition-colors focus:outline-none"
          >
            <option value="todas">Todas</option>
            <option value="pendente">Pendente</option>
            <option value="feita">Feita</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        </div>
      </div>

      {/* ── Task list grouped by day ── */}
      {sortedDates.length === 0 ? (
        <div className="rounded-xl border border-border px-5 py-8 text-center">
          <p className="text-[13px] text-muted-foreground">
            Nenhuma tarefa encontrada com os filtros selecionados.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedDates.map((date) => {
            const tasks = byDate[date];
            const pendentes = tasks.filter((t) => t.status === "pendente").length;
            return (
              <div key={date}>
                {/* Day divider */}
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-[12px] font-semibold text-foreground">
                    {formatDayHeader(date)}
                  </span>
                  <div className="flex-1 h-px bg-border" />
                  {pendentes > 0 && (
                    <span className="text-[11px] text-muted-foreground">
                      {pendentes} pendente{pendentes !== 1 ? "s" : ""}
                    </span>
                  )}
                </div>

                {/* Tasks */}
                <div className="rounded-xl border border-border overflow-hidden">
                  {tasks.map((t, idx) => {
                    const cfg = categoriaCfg[t.categoria];
                    const feita = t.status === "feita";
                    return (
                      <div
                        key={t.id}
                        className={cn(
                          "flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors",
                          idx !== 0 && "border-t border-border",
                        )}
                      >
                        {/* Status indicator */}
                        <div
                          className={cn(
                            "h-2 w-2 shrink-0 rounded-full",
                            feita ? "bg-green-500" : "ring-1 ring-muted-foreground/40",
                          )}
                        />

                        {/* Task name */}
                        <span
                          className={cn(
                            "flex-1 text-[13px]",
                            feita
                              ? "line-through text-muted-foreground"
                              : "text-foreground",
                          )}
                        >
                          {t.nome}
                        </span>

                        {/* Property */}
                        <span className="text-[11.5px] text-muted-foreground shrink-0 hidden sm:inline">
                          {shortName(t.imovel)}
                        </span>

                        {/* Responsável */}
                        <span className="rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground shrink-0">
                          {t.responsavel}
                        </span>

                        {/* Categoria */}
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[10.5px] font-medium shrink-0",
                            cfg.badge,
                          )}
                        >
                          {cfg.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────── */
/*  TAB 3 — LIMPEZA                                       */
/* ─────────────────────────────────────────────────────── */
function TabLimpeza() {
  const limpezasTarefas = tarefasProximas.filter(
    (t) => t.categoria === "limpeza",
  );

  // Build per-day data with cross-reference to reservas
  function getTasksForDay(dateStr: string) {
    return limpezasTarefas.filter((t) => t.data === dateStr);
  }

  function getCheckoutsForDay(dateStr: string) {
    return reservas.filter((r) => r.checkout === dateStr);
  }

  function getCheckinsForDay(dateStr: string) {
    return reservas.filter((r) => r.checkin === dateStr);
  }

  return (
    <div>
      <div className="overflow-x-auto pb-2">
        <div className="flex gap-3 min-w-max">
          {WEEK_DAYS.map((dateStr) => {
            const tasks = getTasksForDay(dateStr);
            const dayCheckouts = getCheckoutsForDay(dateStr);
            const dayCheckins  = getCheckinsForDay(dateStr);
            const isToday = dateStr === TODAY;

            return (
              <div
                key={dateStr}
                className="flex w-[185px] shrink-0 flex-col rounded-xl border border-border overflow-hidden"
              >
                {/* Column header */}
                <div
                  className={cn(
                    "px-3 py-2.5 text-center",
                    isToday
                      ? "bg-foreground text-background"
                      : "bg-muted/40",
                  )}
                >
                  <p
                    className={cn(
                      "text-[11px] font-semibold tracking-wide",
                      isToday ? "text-background/70" : "text-muted-foreground",
                    )}
                  >
                    {dayLabel(dateStr)}
                  </p>
                  <p
                    className={cn(
                      "text-[18px] font-bold leading-none mt-0.5",
                      isToday ? "text-background" : "text-foreground",
                    )}
                  >
                    {dayNum(dateStr)}
                  </p>
                </div>

                {/* Column body */}
                <div className="flex flex-1 flex-col gap-2 p-2">
                  {/* Cross-reference: checkout/checkin guests */}
                  {dayCheckouts.length > 0 && (
                    <div className="rounded-md bg-orange-50 border border-orange-100 px-2 py-1.5">
                      <p className="text-[10px] font-semibold text-orange-700 mb-0.5 flex items-center gap-1">
                        <LogOut className="h-3 w-3" /> Checkout
                      </p>
                      {dayCheckouts.map((r) => (
                        <p key={r.id} className="text-[10.5px] text-orange-600 truncate">
                          {r.hospede}
                        </p>
                      ))}
                    </div>
                  )}
                  {dayCheckins.length > 0 && (
                    <div className="rounded-md bg-green-50 border border-green-100 px-2 py-1.5">
                      <p className="text-[10px] font-semibold text-green-700 mb-0.5 flex items-center gap-1">
                        <LogIn className="h-3 w-3" /> Check-in
                      </p>
                      {dayCheckins.map((r) => (
                        <p key={r.id} className="text-[10.5px] text-green-600 truncate">
                          {r.hospede}
                        </p>
                      ))}
                    </div>
                  )}

                  {/* Limpeza tasks */}
                  {tasks.length === 0 ? (
                    <div className="mt-1 flex h-16 items-center justify-center rounded-lg border border-dashed border-border">
                      <span className="text-[11px] text-muted-foreground">
                        Sem limpezas
                      </span>
                    </div>
                  ) : (
                    tasks.map((t) => {
                      const tipo = limpezaType(t.nome);
                      const feita = t.status === "feita";
                      return (
                        <div
                          key={t.id}
                          className="rounded-lg border border-border bg-background px-2.5 py-2"
                        >
                          <div className="flex items-start justify-between gap-1 mb-1">
                            <p className="text-[11px] font-bold text-foreground leading-tight">
                              {shortName(t.imovel)}
                            </p>
                            <div
                              className={cn(
                                "h-2 w-2 shrink-0 mt-0.5 rounded-full",
                                feita ? "bg-green-500" : "bg-amber-400",
                              )}
                            />
                          </div>
                          <span
                            className={cn(
                              "inline-block rounded px-1.5 py-0.5 text-[9.5px] font-semibold border mb-1",
                              tipo === "pos-checkout"
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : tipo === "pre-checkin"
                                ? "bg-green-50 text-green-700 border-green-200"
                                : "bg-muted text-muted-foreground border-border",
                            )}
                          >
                            {tipo === "pos-checkout"
                              ? "Pós-checkout"
                              : tipo === "pre-checkin"
                              ? "Pré check-in"
                              : "Limpeza"}
                          </span>
                          <p className="text-[10.5px] text-muted-foreground">
                            {t.responsavel}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────── */
/*  TAB 4 — MANUTENÇÃO                                    */
/* ─────────────────────────────────────────────────────── */
function TabManutencao() {
  const urgentes     = manutencoes.filter((m) => m.criticidade === "urgente").length;
  const emAndamento  = manutencoes.filter((m) => m.status === "em_andamento").length;
  const programadas  = manutencoes.filter((m) => m.criticidade === "programada").length;

  function formatDate(dateStr: string) {
    const d = new Date(dateStr + "T12:00:00");
    return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
  }

  return (
    <div className="space-y-5">
      {/* ── KPI chips ── */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5">
          <AlertTriangle className="h-4 w-4 text-red-500" />
          <div>
            <p className="text-[20px] font-bold leading-none text-red-600">{urgentes}</p>
            <p className="text-[11px] text-red-500 mt-0.5">urgente{urgentes !== 1 ? "s" : ""}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5">
          <Clock className="h-4 w-4 text-blue-500" />
          <div>
            <p className="text-[20px] font-bold leading-none text-blue-600">{emAndamento}</p>
            <p className="text-[11px] text-blue-500 mt-0.5">em andamento</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5">
          <CalendarDays className="h-4 w-4 text-amber-500" />
          <div>
            <p className="text-[20px] font-bold leading-none text-amber-600">{programadas}</p>
            <p className="text-[11px] text-amber-500 mt-0.5">programada{programadas !== 1 ? "s" : ""}</p>
          </div>
        </div>
      </div>

      {/* ── Manutencoes list ── */}
      {manutencoes.length === 0 ? (
        <div className="rounded-xl border border-border px-5 py-10 text-center">
          <Wrench className="mx-auto h-8 w-8 text-muted-foreground/30 mb-2" />
          <p className="text-[13px] text-muted-foreground">
            Nenhuma manutenção em aberto.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {manutencoes.map((m) => {
            const critCfg = criticidadeCfg[m.criticidade];
            const statusCfg = statusManutencaoCfg[m.status];
            return (
              <div
                key={m.id}
                className="rounded-xl border border-border p-4 hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-start gap-3">
                  {/* Criticidade dot */}
                  <div
                    className={cn(
                      "mt-1 h-2.5 w-2.5 shrink-0 rounded-full",
                      critCfg.dot,
                    )}
                  />

                  {/* Main content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-foreground leading-tight">
                          {m.imovel}
                        </p>
                        <p className="text-[13px] text-foreground mt-0.5">
                          {m.titulo}
                        </p>
                        <p className="text-[12px] text-muted-foreground mt-1 leading-relaxed">
                          {m.descricao}
                        </p>
                      </div>

                      {/* Right side */}
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <span
                          className={cn(
                            "rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium",
                            statusCfg.badge,
                          )}
                        >
                          {statusCfg.label}
                        </span>
                        <span
                          className={cn(
                            "rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium",
                            critCfg.badge,
                          )}
                        >
                          {critCfg.label}
                        </span>
                        <span className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-[10.5px] font-medium text-muted-foreground">
                          {m.responsavel}
                        </span>
                        {m.dataPrevista && (
                          <span className="text-[11px] text-muted-foreground">
                            Previsto: {formatDate(m.dataPrevista)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────── */
/*  PAGE                                                  */
/* ─────────────────────────────────────────────────────── */
export default function OperacionalPage() {
  const [tab, setTab] = useState<Tab>("hoje");

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="Operacional"
        description="Visão diária, tarefas, limpeza e manutenção"
        breadcrumb="Admin"
      />

      <div className="flex-1 p-6">
        {/* ── Tab bar ── */}
        <div className="flex items-center gap-1 border-b border-border mb-2">
          {(["hoje", "tarefas", "limpeza", "manutencao"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "px-4 py-2.5 text-[13px] font-medium border-b-2 transition-colors -mb-px",
                tab === t
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {TAB_LABELS[t]}
            </button>
          ))}
        </div>

        {/* ── Tab content ── */}
        <div className="mt-5">
          {tab === "hoje"       && <TabHoje />}
          {tab === "tarefas"    && <TabTarefas />}
          {tab === "limpeza"    && <TabLimpeza />}
          {tab === "manutencao" && <TabManutencao />}
        </div>
      </div>
    </div>
  );
}
