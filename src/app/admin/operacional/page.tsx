"use client";

import { useState, useEffect, useCallback } from "react";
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
  fetchReservas, fetchImoveis, fetchTarefas, fetchManutencoes, today,
  type ReservaRow, type ImoveiRow, type TarefaRow, type ManutencaoRow,
} from "@/lib/queries";
import { cn } from "@/lib/utils";

/* ─── Types ───────────────────────────────────────────── */
type TarefaCategoria = "gestao" | "limpeza" | "manutencao";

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
  Airbnb:  "bg-highlight-soft text-foreground border border-highlight/40",
  Booking: "bg-info-soft text-foreground border border-info/40",
  Direto:  "bg-muted text-muted-foreground border border-border",
};

/* ─── Categoria config ────────────────────────────────── */
const categoriaCfg: Record<
  TarefaCategoria,
  { label: string; badge: string; dot: string }
> = {
  gestao:    { label: "Gestão",     badge: "bg-info-soft text-info border-info/30",   dot: "bg-info"   },
  limpeza:   { label: "Limpeza",    badge: "bg-success-soft text-success border-success/30", dot: "bg-success" },
  manutencao:{ label: "Manutenção", badge: "bg-warning-soft text-warning border-warning/30", dot: "bg-warning" },
};

/* ─── Criticidade config ──────────────────────────────── */
const criticidadeCfg: Record<
  ManutencaoRow["criticidade"],
  { label: string; badge: string; dot: string }
> = {
  urgente:   { label: "Urgente",    badge: "bg-danger-soft text-danger border-danger/30",       dot: "bg-danger"    },
  programada:{ label: "Programada", badge: "bg-warning-soft text-warning border-warning/30", dot: "bg-warning"  },
  baixa:     { label: "Baixa",      badge: "bg-muted text-muted-foreground border-border", dot: "bg-muted-foreground/40" },
};

const statusManutencaoCfg: Record<
  ManutencaoRow["status"],
  { label: string; badge: string }
> = {
  aberta:       { label: "Aberta",       badge: "bg-muted text-muted-foreground border-border" },
  em_andamento: { label: "Em andamento", badge: "bg-info-soft text-info border-info/30"      },
  concluida:    { label: "Concluída",    badge: "bg-success-soft text-success border-success/30"   },
};

/* ─── Helpers ─────────────────────────────────────────── */
function diffDays(a: string, b: string) {
  return Math.round(
    (new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / 86400000,
  );
}

function shortName(fullName: string) {
  return fullName.replace(/^Studio\s+/i, "");
}

function limpezaType(nome: string): "pos-checkout" | "pre-checkin" | "outra" {
  const n = nome.toLowerCase();
  if (n.includes("pós checkout") || n.includes("pos checkout")) return "pos-checkout";
  if (n.includes("pré check-in") || n.includes("pre check-in") || n.includes("pré checkin")) return "pre-checkin";
  return "outra";
}

function buildWeekDays(todayStr: string) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(todayStr + "T12:00:00");
    d.setDate(d.getDate() + i);
    return d.toISOString().slice(0, 10);
  });
}

const DAY_NAMES = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];

function dayLabel(dateStr: string) {
  return DAY_NAMES[new Date(dateStr + "T12:00:00").getDay()];
}
function dayNum(dateStr: string) {
  return new Date(dateStr + "T12:00:00").getDate();
}

/* ─────────────────────────────────────────────────────── */
/*  TAB 1 — HOJE                                          */
/* ─────────────────────────────────────────────────────── */
function TabHoje({
  reservas, imoveis, tarefas, todayStr,
}: {
  reservas: ReservaRow[];
  imoveis: ImoveiRow[];
  tarefas: TarefaRow[];
  todayStr: string;
}) {
  const checkouts  = reservas.filter((r) => r.checkout === todayStr);
  const checkins   = reservas.filter((r) => r.checkin  === todayStr);
  const tarefasHoje = tarefas.filter((t) => t.data === todayStr && t.status === "pendente");

  function imovelFoto(id: string | undefined) {
    if (!id) return undefined;
    return imoveis.find((im) => im.id === id)?.foto ?? undefined;
  }

  return (
    <div className="space-y-5">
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

      <div>
        <h2 className="mb-3 text-[13px] font-semibold text-foreground">Movimentação do Dia</h2>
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
                <p className="text-[12px] text-muted-foreground italic">Nenhum checkout hoje.</p>
              ) : (
                <ul className="space-y-3">
                  {checkouts.map((r) => {
                    const foto = imovelFoto(r.imovelId);
                    const noites = diffDays(r.checkin, r.checkout);
                    return (
                      <li key={r.id} className="flex items-center gap-3">
                        {foto ? (
                          <img src={foto} alt={r.imovel} className="h-10 w-14 rounded-md object-cover shrink-0" />
                        ) : (
                          <div className="h-10 w-14 rounded-md bg-muted shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium text-foreground">{r.hospede}</p>
                          <p className="text-[11.5px] text-muted-foreground">{shortName(r.imovel)}</p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className={cn("rounded px-1.5 py-0.5 text-[10.5px] font-semibold", plataformaCfg[r.plataforma] ?? "bg-muted text-muted-foreground")}>
                            {r.plataforma}
                          </span>
                          <span className="text-[11px] text-muted-foreground">{noites} noite{noites !== 1 ? "s" : ""}</span>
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
                <p className="text-[12px] text-muted-foreground italic">Nenhum check-in hoje.</p>
              ) : (
                <ul className="space-y-3">
                  {checkins.map((r) => {
                    const foto = imovelFoto(r.imovelId);
                    const noites = diffDays(r.checkin, r.checkout);
                    return (
                      <li key={r.id} className="flex items-center gap-3">
                        {foto ? (
                          <img src={foto} alt={r.imovel} className="h-10 w-14 rounded-md object-cover shrink-0" />
                        ) : (
                          <div className="h-10 w-14 rounded-md bg-muted shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium text-foreground">{r.hospede}</p>
                          <p className="text-[11.5px] text-muted-foreground">{shortName(r.imovel)}</p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className={cn("rounded px-1.5 py-0.5 text-[10.5px] font-semibold", plataformaCfg[r.plataforma] ?? "bg-muted text-muted-foreground")}>
                            {r.plataforma}
                          </span>
                          <span className="text-[11px] text-muted-foreground">{noites} noite{noites !== 1 ? "s" : ""}</span>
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

      <div>
        <h2 className="mb-3 text-[13px] font-semibold text-foreground">Tarefas do Dia</h2>
        <Card className="border-border shadow-none">
          <CardContent className="px-5 py-4">
            {tarefas.filter((t) => t.data === todayStr).length === 0 ? (
              <p className="text-[12px] text-muted-foreground italic">Nenhuma tarefa para hoje.</p>
            ) : (
              <ul className="space-y-2">
                {tarefas
                  .filter((t) => t.data === todayStr)
                  .map((t) => {
                    const cfg = categoriaCfg[t.categoria];
                    const feita = t.status === "feita";
                    return (
                      <li key={t.id} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted/50 transition-colors">
                        {feita ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-muted-foreground/50" />
                        )}
                        <span className={cn("flex-1 text-[13px]", feita ? "line-through text-muted-foreground" : "text-foreground")}>
                          {t.nome}
                        </span>
                        <span className="text-[11.5px] text-muted-foreground shrink-0">{shortName(t.imovel)}</span>
                        <span className="rounded-full px-2 py-0.5 text-[10.5px] font-medium border bg-muted text-muted-foreground border-border shrink-0">
                          {t.responsavel}
                        </span>
                        {cfg && (
                          <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-medium border shrink-0", cfg.badge)}>
                            {cfg.label}
                          </span>
                        )}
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
function TabTarefas({
  tarefas, todayStr, weekDays,
}: {
  tarefas: TarefaRow[];
  todayStr: string;
  weekDays: string[];
}) {
  const [periodo, setPeriodo] = useState<"hoje" | "7dias">("7dias");
  const [resp,    setResp]    = useState<string>("todos");
  const [cat,     setCat]     = useState<"todas" | TarefaCategoria>("todas");
  const [status,  setStatus]  = useState<"todas" | "pendente" | "feita">("todas");

  // Unique responsaveis
  const responsaveis = Array.from(new Set(tarefas.map((t) => t.responsavel))).sort();

  const filteredTarefas = tarefas.filter((t) => {
    if (periodo === "hoje"  && t.data !== todayStr) return false;
    if (periodo === "7dias" && (t.data < todayStr || t.data > weekDays[6])) return false;
    if (resp !== "todos" && t.responsavel !== resp) return false;
    if (cat !== "todas" && t.categoria !== cat) return false;
    if (status !== "todas" && t.status !== status) return false;
    return true;
  });

  const byDate: Record<string, typeof filteredTarefas> = {};
  for (const t of filteredTarefas) {
    if (!byDate[t.data]) byDate[t.data] = [];
    byDate[t.data].push(t);
  }
  const sortedDates = Object.keys(byDate).sort();

  function formatDayHeader(dateStr: string) {
    const d = new Date(dateStr + "T12:00:00");
    const dayNames = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
    const months = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
    if (dateStr === todayStr) return "Hoje";
    return `${dayNames[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]}`;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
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

        <div className="relative">
          <select
            value={resp}
            onChange={(e) => setResp(e.target.value)}
            className="appearance-none cursor-pointer rounded-md border border-border bg-background pl-3 pr-7 py-1.5 text-[12px] font-medium text-foreground hover:bg-muted transition-colors focus:outline-none"
          >
            <option value="todos">Todos responsáveis</option>
            {responsaveis.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        </div>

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

      {sortedDates.length === 0 ? (
        <div className="rounded-xl border border-border px-5 py-8 text-center">
          <p className="text-[13px] text-muted-foreground">Nenhuma tarefa encontrada com os filtros selecionados.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedDates.map((date) => {
            const tasks = byDate[date];
            const pendentes = tasks.filter((t) => t.status === "pendente").length;
            return (
              <div key={date}>
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-[12px] font-semibold text-foreground">{formatDayHeader(date)}</span>
                  <div className="flex-1 h-px bg-border" />
                  {pendentes > 0 && (
                    <span className="text-[11px] text-muted-foreground">{pendentes} pendente{pendentes !== 1 ? "s" : ""}</span>
                  )}
                </div>
                <div className="rounded-xl border border-border overflow-hidden">
                  {tasks.map((t, idx) => {
                    const cfg = categoriaCfg[t.categoria];
                    const feita = t.status === "feita";
                    return (
                      <div
                        key={t.id}
                        className={cn("flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors", idx !== 0 && "border-t border-border")}
                      >
                        <div className={cn("h-2 w-2 shrink-0 rounded-full", feita ? "bg-success" : "ring-1 ring-muted-foreground/40")} />
                        <span className={cn("flex-1 text-[13px]", feita ? "line-through text-muted-foreground" : "text-foreground")}>
                          {t.nome}
                        </span>
                        <span className="text-[11.5px] text-muted-foreground shrink-0 hidden sm:inline">{shortName(t.imovel)}</span>
                        <span className="rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground shrink-0">
                          {t.responsavel}
                        </span>
                        {cfg && (
                          <span className={cn("rounded-full border px-2 py-0.5 text-[10.5px] font-medium shrink-0", cfg.badge)}>
                            {cfg.label}
                          </span>
                        )}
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
function TabLimpeza({
  tarefas, reservas, todayStr, weekDays,
}: {
  tarefas: TarefaRow[];
  reservas: ReservaRow[];
  todayStr: string;
  weekDays: string[];
}) {
  const limpezasTarefas = tarefas.filter((t) => t.categoria === "limpeza");

  return (
    <div>
      <div className="overflow-x-auto pb-2">
        <div className="flex gap-3 min-w-max">
          {weekDays.map((dateStr) => {
            const tasks       = limpezasTarefas.filter((t) => t.data === dateStr);
            const dayCheckouts = reservas.filter((r) => r.checkout === dateStr);
            const dayCheckins  = reservas.filter((r) => r.checkin  === dateStr);
            const isToday = dateStr === todayStr;

            return (
              <div
                key={dateStr}
                className="flex w-[185px] shrink-0 flex-col rounded-xl border border-border overflow-hidden"
              >
                <div className={cn("px-3 py-2.5 text-center", isToday ? "bg-foreground text-background" : "bg-muted/40")}>
                  <p className={cn("text-[11px] font-semibold tracking-wide", isToday ? "text-background/70" : "text-muted-foreground")}>
                    {dayLabel(dateStr)}
                  </p>
                  <p className={cn("text-[18px] font-bold leading-none mt-0.5", isToday ? "text-background" : "text-foreground")}>
                    {dayNum(dateStr)}
                  </p>
                </div>

                <div className="flex flex-1 flex-col gap-2 p-2">
                  {dayCheckouts.length > 0 && (
                    <div className="rounded-md bg-warning-soft border border-warning/30 px-2 py-1.5">
                      <p className="text-[10px] font-semibold text-warning mb-0.5 flex items-center gap-1">
                        <LogOut className="h-3 w-3" /> Checkout
                      </p>
                      {dayCheckouts.map((r) => (
                        <p key={r.id} className="text-[10.5px] text-warning truncate">{r.hospede}</p>
                      ))}
                    </div>
                  )}
                  {dayCheckins.length > 0 && (
                    <div className="rounded-md bg-success-soft border border-success/30 px-2 py-1.5">
                      <p className="text-[10px] font-semibold text-success mb-0.5 flex items-center gap-1">
                        <LogIn className="h-3 w-3" /> Check-in
                      </p>
                      {dayCheckins.map((r) => (
                        <p key={r.id} className="text-[10.5px] text-success truncate">{r.hospede}</p>
                      ))}
                    </div>
                  )}

                  {tasks.length === 0 ? (
                    <div className="mt-1 flex h-16 items-center justify-center rounded-lg border border-dashed border-border">
                      <span className="text-[11px] text-muted-foreground">Sem limpezas</span>
                    </div>
                  ) : (
                    tasks.map((t) => {
                      const tipo = limpezaType(t.nome);
                      const feita = t.status === "feita";
                      return (
                        <div key={t.id} className="rounded-lg border border-border bg-background px-2.5 py-2">
                          <div className="flex items-start justify-between gap-1 mb-1">
                            <p className="text-[11px] font-bold text-foreground leading-tight">{shortName(t.imovel)}</p>
                            <div className={cn("h-2 w-2 shrink-0 mt-0.5 rounded-full", feita ? "bg-success" : "bg-warning")} />
                          </div>
                          <span
                            className={cn(
                              "inline-block rounded px-1.5 py-0.5 text-[9.5px] font-semibold border mb-1",
                              tipo === "pos-checkout" ? "bg-warning-soft text-warning border-warning/30"
                                : tipo === "pre-checkin" ? "bg-success-soft text-success border-success/30"
                                : "bg-muted text-muted-foreground border-border",
                            )}
                          >
                            {tipo === "pos-checkout" ? "Pós-checkout" : tipo === "pre-checkin" ? "Pré check-in" : "Limpeza"}
                          </span>
                          <p className="text-[10.5px] text-muted-foreground">{t.responsavel}</p>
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
function TabManutencao({ manutencoes }: { manutencoes: ManutencaoRow[] }) {
  const urgentes    = manutencoes.filter((m) => m.criticidade === "urgente").length;
  const emAndamento = manutencoes.filter((m) => m.status === "em_andamento").length;
  const programadas = manutencoes.filter((m) => m.criticidade === "programada").length;

  function formatDate(dateStr: string) {
    return new Date(dateStr + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger-soft px-4 py-2.5">
          <AlertTriangle className="h-4 w-4 text-danger" />
          <div>
            <p className="text-[20px] font-bold leading-none text-danger">{urgentes}</p>
            <p className="text-[11px] text-danger mt-0.5">urgente{urgentes !== 1 ? "s" : ""}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-info/30 bg-info-soft px-4 py-2.5">
          <Clock className="h-4 w-4 text-info" />
          <div>
            <p className="text-[20px] font-bold leading-none text-info">{emAndamento}</p>
            <p className="text-[11px] text-info mt-0.5">em andamento</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-warning/30 bg-warning-soft px-4 py-2.5">
          <CalendarDays className="h-4 w-4 text-warning" />
          <div>
            <p className="text-[20px] font-bold leading-none text-warning">{programadas}</p>
            <p className="text-[11px] text-warning mt-0.5">programada{programadas !== 1 ? "s" : ""}</p>
          </div>
        </div>
      </div>

      {manutencoes.length === 0 ? (
        <div className="rounded-xl border border-border px-5 py-10 text-center">
          <Wrench className="mx-auto h-8 w-8 text-muted-foreground/30 mb-2" />
          <p className="text-[13px] text-muted-foreground">Nenhuma manutenção em aberto.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {manutencoes.map((m) => {
            const critCfg = criticidadeCfg[m.criticidade];
            const statusCfg = statusManutencaoCfg[m.status];
            return (
              <div key={m.id} className="rounded-xl border border-border p-4 hover:bg-muted/30 transition-colors">
                <div className="flex items-start gap-3">
                  <div className={cn("mt-1 h-2.5 w-2.5 shrink-0 rounded-full", critCfg.dot)} />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-foreground leading-tight">{m.imovel}</p>
                        <p className="text-[13px] text-foreground mt-0.5">{m.titulo}</p>
                        {m.descricao && (
                          <p className="text-[12px] text-muted-foreground mt-1 leading-relaxed">{m.descricao}</p>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <span className={cn("rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium", statusCfg.badge)}>
                          {statusCfg.label}
                        </span>
                        <span className={cn("rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium", critCfg.badge)}>
                          {critCfg.label}
                        </span>
                        <span className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-[10.5px] font-medium text-muted-foreground">
                          {m.responsavel}
                        </span>
                        {m.dataPrevista && (
                          <span className="text-[11px] text-muted-foreground">Previsto: {formatDate(m.dataPrevista)}</span>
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
  const [tab, setTab]             = useState<Tab>("hoje");
  const [loading, setLoading]     = useState(true);
  const [error,   setError]       = useState<string | null>(null);
  const [reservas,    setReservas]    = useState<ReservaRow[]>([]);
  const [imoveis,     setImoveis]     = useState<ImoveiRow[]>([]);
  const [tarefas,     setTarefas]     = useState<TarefaRow[]>([]);
  const [manutencoes, setManutencoes] = useState<ManutencaoRow[]>([]);

  const todayStr = today();
  const weekDays = buildWeekDays(todayStr);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, im, tar, man] = await Promise.all([
        fetchReservas(), fetchImoveis(), fetchTarefas(), fetchManutencoes(),
      ]);
      setReservas(res);
      setImoveis(im);
      setTarefas(tar);
      setManutencoes(man);
    } catch (err: any) {
      setError(err?.message ?? "Erro ao carregar dados operacionais");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <div className="flex flex-col min-h-full">
        <PageHeader title="Operacional" description="Visão diária, tarefas, limpeza e manutenção" breadcrumb="Admin" />
        <div className="flex-1 flex items-center justify-center p-6">
          <p className="text-[13px] text-muted-foreground">Carregando dados operacionais...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col min-h-full">
        <PageHeader title="Operacional" description="Visão diária, tarefas, limpeza e manutenção" breadcrumb="Admin" />
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center space-y-2">
            <p className="text-[13px] text-destructive font-medium">Erro ao carregar dados</p>
            <p className="text-[12px] text-muted-foreground">{error}</p>
            <button onClick={load} className="mt-2 text-[12px] underline text-muted-foreground hover:text-foreground">Tentar novamente</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="Operacional"
        description="Visão diária, tarefas, limpeza e manutenção"
        breadcrumb="Admin"
      />

      <div className="flex-1 p-6">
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

        <div className="mt-5">
          {tab === "hoje"       && <TabHoje       reservas={reservas} imoveis={imoveis} tarefas={tarefas} todayStr={todayStr} />}
          {tab === "tarefas"    && <TabTarefas    tarefas={tarefas} todayStr={todayStr} weekDays={weekDays} />}
          {tab === "limpeza"    && <TabLimpeza    tarefas={tarefas} reservas={reservas} todayStr={todayStr} weekDays={weekDays} />}
          {tab === "manutencao" && <TabManutencao manutencoes={manutencoes} />}
        </div>
      </div>
    </div>
  );
}
