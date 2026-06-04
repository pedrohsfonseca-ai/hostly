"use client";

import { useState, useMemo, useEffect } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import {
  fetchTarefas, fetchReservas, fetchImoveis, fetchProprietarios, fetchManutencoes,
  insertTarefa, deleteTarefa, updateTarefaStatus, fetchProprietarioTarefaTemplates,
  type TarefaRow, type ReservaRow, type ImoveiRow, type ProprietarioRow, type ManutencaoRow,
} from "@/lib/queries";
import { today } from "@/lib/queries";
import { cn } from "@/lib/utils";
import {
  X, Plus, CheckCircle2, Circle, Trash2, ChevronDown,
  CalendarDays, Wrench, LogOut, LogIn, AlertTriangle, Clock,
} from "lucide-react";

/* ─── Platform config ─────────────────────────────────── */
const plataformaCfg: Record<string, string> = {
  Airbnb:  "bg-highlight-soft text-foreground border border-highlight/40",
  Booking: "bg-info-soft text-foreground border border-info/40",
  Direto:  "bg-muted text-muted-foreground border border-border",
};

/* ─── Criticidade / status configs (Manutenção) ───────── */
type TarefaCategoria = "gestao" | "limpeza" | "manutencao";

const criticidadeCfg: Record<
  ManutencaoRow["criticidade"],
  { label: string; badge: string; dot: string }
> = {
  urgente:    { label: "Urgente",    badge: "bg-danger-soft text-danger border-danger/30",       dot: "bg-danger"    },
  programada: { label: "Programada", badge: "bg-warning-soft text-warning border-warning/30",   dot: "bg-warning"   },
  baixa:      { label: "Baixa",      badge: "bg-muted text-muted-foreground border-border",      dot: "bg-muted-foreground/40" },
};

const statusManutencaoCfg: Record<
  ManutencaoRow["status"],
  { label: string; badge: string }
> = {
  aberta:       { label: "Aberta",       badge: "bg-muted text-muted-foreground border-border" },
  em_andamento: { label: "Em andamento", badge: "bg-info-soft text-info border-info/30"        },
  concluida:    { label: "Concluída",    badge: "bg-success-soft text-success border-success/30" },
};

/* ─── Helpers ─────────────────────────────────────────── */
function fmt(v: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0 }).format(v);
}
function fmtDate(d: string) {
  return new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}
function diffDays(a: string, b: string) {
  return Math.round((new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / 86400000);
}

/* ─────────────────────────────────────────────────────── */
/*  RESERVA TAREFAS LIST (drawer inner)                    */
/* ─────────────────────────────────────────────────────── */
const CATEGORIAS_RESERVA: { value: TarefaCategoria; label: string }[] = [
  { value: "limpeza",    label: "Limpeza"    },
  { value: "gestao",     label: "Gestão"     },
  { value: "manutencao", label: "Manutenção" },
];

const categoriaCfg: Record<TarefaCategoria, { label: string; badge: string }> = {
  gestao:     { label: "Gestão",     badge: "bg-info-soft text-info border-info/30" },
  limpeza:    { label: "Limpeza",    badge: "bg-success-soft text-success border-success/30" },
  manutencao: { label: "Manutenção", badge: "bg-warning-soft text-warning border-warning/30" },
};

interface ReservaTarefasListProps {
  reservaId: string;
  tarefas: TarefaRow[];
  todayStr: string;
  onToggle: (id: string, current: "pendente" | "feita") => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onAdd: (payload: { nome: string; responsavel: string; data: string; categoria: TarefaCategoria }) => Promise<void>;
}

function ReservaTarefasList({ reservaId, tarefas, todayStr, onToggle, onDelete, onAdd }: ReservaTarefasListProps) {
  const tasks = tarefas.filter((t) => t.reservaId === reservaId);
  const [showForm, setShowForm] = useState(false);
  const [nome, setNome] = useState("");
  const [responsavel, setResponsavel] = useState("");
  const [data, setData] = useState(todayStr);
  const [categoria, setCategoria] = useState<TarefaCategoria>("limpeza");
  const [saving, setSaving] = useState(false);

  const grouped = CATEGORIAS_RESERVA.map((c) => ({
    ...c,
    items: tasks.filter((t) => t.categoria === c.value),
  })).filter((g) => g.items.length > 0);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    setSaving(true);
    try {
      await onAdd({ nome: nome.trim(), responsavel: responsavel.trim(), data, categoria });
      setNome(""); setResponsavel(""); setData(todayStr); setCategoria("limpeza");
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {grouped.length === 0 && !showForm && (
        <p className="text-[12px] text-muted-foreground italic text-center py-4">Nenhuma tarefa para esta reserva.</p>
      )}

      {grouped.map((g) => (
        <div key={g.value}>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground/60">{g.label}</span>
            <div className="flex-1 h-px bg-border" />
          </div>
          <div className="space-y-1">
            {g.items.map((t) => {
              const feita = t.status === "feita";
              return (
                <div key={t.id} className="group flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-muted/40 transition-colors">
                  <button onClick={() => onToggle(t.id, t.status)} className="shrink-0">
                    {feita
                      ? <CheckCircle2 className="h-4 w-4 text-success" />
                      : <Circle className="h-4 w-4 text-muted-foreground/40" />}
                  </button>
                  <span className={cn("flex-1 text-[13px]", feita ? "line-through text-muted-foreground" : "text-foreground")}>
                    {t.nome}
                  </span>
                  {t.responsavel && (
                    <span className="shrink-0 rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {t.responsavel}
                    </span>
                  )}
                  <button
                    onClick={() => onDelete(t.id)}
                    className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {showForm ? (
        <form onSubmit={handleAdd} className="rounded-lg border border-border bg-muted/20 p-3 space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60">Nova tarefa</p>
          <input
            autoFocus
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Nome da tarefa"
            className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-[13px] text-foreground outline-none focus:border-foreground/30"
          />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-1 block">Categoria</label>
              <div className="relative">
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value as TarefaCategoria)}
                  className="w-full appearance-none rounded-md border border-border bg-background px-2 pr-6 py-1.5 text-[12px] text-foreground outline-none"
                >
                  {CATEGORIAS_RESERVA.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-1 block">Responsável</label>
              <input
                value={responsavel}
                onChange={(e) => setResponsavel(e.target.value)}
                placeholder="—"
                className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground outline-none focus:border-foreground/30"
              />
            </div>
          </div>
          <div>
            <label className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-1 block">Data</label>
            <input
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground outline-none focus:border-foreground/30"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="flex items-center gap-1 rounded-md px-3 py-1.5 text-[12px] font-medium text-muted-foreground hover:bg-muted transition-colors">
              <X className="h-3 w-3" /> Cancelar
            </button>
            <button type="submit" disabled={saving || !nome.trim()} className="flex items-center gap-1 rounded-md bg-foreground px-3 py-1.5 text-[12px] font-medium text-background hover:opacity-80 transition-opacity disabled:opacity-50">
              {saving ? "Salvando…" : "Adicionar"}
            </button>
          </div>
        </form>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border py-2.5 text-[12px] font-medium text-muted-foreground hover:bg-muted/30 hover:text-foreground transition-colors"
        >
          <Plus className="h-3.5 w-3.5" /> Adicionar tarefa
        </button>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────── */
/*  PROPRIETÁRIO TAREFAS LIST (drawer inner)               */
/* ─────────────────────────────────────────────────────── */
interface PropTarefasListProps {
  propId: string;
  tarefas: TarefaRow[];
  todayStr: string;
  onToggle: (id: string, current: "pendente" | "feita") => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onAdd: (payload: { nome: string; responsavel: string; data: string; categoria: TarefaCategoria }) => Promise<void>;
  onApplyTemplate: () => Promise<void>;
}

function PropTarefasList({ propId, tarefas, todayStr, onToggle, onDelete, onAdd, onApplyTemplate }: PropTarefasListProps) {
  const tasks = tarefas.filter((t) => t.proprietarioId === propId);
  const [showForm, setShowForm] = useState(false);
  const [nome, setNome] = useState("");
  const [responsavel, setResponsavel] = useState("");
  const [data, setData] = useState(todayStr);
  const [categoria, setCategoria] = useState<TarefaCategoria>("gestao");
  const [saving, setSaving] = useState(false);
  const [applyingTemplate, setApplyingTemplate] = useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    setSaving(true);
    try {
      await onAdd({ nome: nome.trim(), responsavel: responsavel.trim(), data, categoria });
      setNome(""); setResponsavel(""); setData(todayStr); setCategoria("gestao");
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleApply() {
    setApplyingTemplate(true);
    try { await onApplyTemplate(); } finally { setApplyingTemplate(false); }
  }

  return (
    <div className="space-y-4">
      {tasks.length === 0 && !showForm && (
        <div className="rounded-lg border border-border bg-muted/30 p-5 text-center space-y-3">
          <p className="text-[12px] text-muted-foreground">Nenhuma tarefa para este proprietário.</p>
          <button
            onClick={handleApply}
            disabled={applyingTemplate}
            className="rounded-full bg-primary px-4 py-2 text-[12px] font-medium text-primary-foreground disabled:opacity-50 hover:bg-primary/90 transition-colors"
          >
            {applyingTemplate ? "Aplicando…" : "Usar template de onboarding"}
          </button>
        </div>
      )}

      {tasks.length > 0 && (
        <div className="space-y-1">
          {tasks.map((t) => {
            const feita = t.status === "feita";
            return (
              <div key={t.id} className="group flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-muted/40 transition-colors">
                <button onClick={() => onToggle(t.id, t.status)} className="shrink-0">
                  {feita
                    ? <CheckCircle2 className="h-4 w-4 text-success" />
                    : <Circle className="h-4 w-4 text-muted-foreground/40" />}
                </button>
                <span className={cn("flex-1 text-[13px]", feita ? "line-through text-muted-foreground" : "text-foreground")}>
                  {t.nome}
                </span>
                <span className="shrink-0 text-[10px] text-muted-foreground">{fmtDate(t.data)}</span>
                {t.responsavel && (
                  <span className="shrink-0 rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {t.responsavel}
                  </span>
                )}
                <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium", categoriaCfg[t.categoria].badge)}>
                  {categoriaCfg[t.categoria].label}
                </span>
                <button
                  onClick={() => onDelete(t.id)}
                  className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {showForm ? (
        <form onSubmit={handleAdd} className="rounded-lg border border-border bg-muted/20 p-3 space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60">Nova tarefa</p>
          <input
            autoFocus
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Nome da tarefa"
            className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-[13px] text-foreground outline-none focus:border-foreground/30"
          />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-1 block">Categoria</label>
              <div className="relative">
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value as TarefaCategoria)}
                  className="w-full appearance-none rounded-md border border-border bg-background px-2 pr-6 py-1.5 text-[12px] text-foreground outline-none"
                >
                  {CATEGORIAS_RESERVA.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-1 block">Responsável</label>
              <input
                value={responsavel}
                onChange={(e) => setResponsavel(e.target.value)}
                placeholder="—"
                className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground outline-none focus:border-foreground/30"
              />
            </div>
          </div>
          <div>
            <label className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-1 block">Data</label>
            <input
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground outline-none focus:border-foreground/30"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="flex items-center gap-1 rounded-md px-3 py-1.5 text-[12px] font-medium text-muted-foreground hover:bg-muted transition-colors">
              <X className="h-3 w-3" /> Cancelar
            </button>
            <button type="submit" disabled={saving || !nome.trim()} className="flex items-center gap-1 rounded-md bg-foreground px-3 py-1.5 text-[12px] font-medium text-background hover:opacity-80 transition-opacity disabled:opacity-50">
              {saving ? "Salvando…" : "Adicionar"}
            </button>
          </div>
        </form>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border py-2.5 text-[12px] font-medium text-muted-foreground hover:bg-muted/30 hover:text-foreground transition-colors"
        >
          <Plus className="h-3.5 w-3.5" /> Adicionar tarefa
        </button>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────── */
/*  TAB MANUTENÇÃO (kept exactly as original)             */
/* ─────────────────────────────────────────────────────── */
/* TabManutencao foi substituído pelo tab Imóveis — ver TabImoveis abaixo */

/* ─────────────────────────────────────────────────────── */
/*  PAGE                                                  */
/* ─────────────────────────────────────────────────────── */
export default function OperacionalPage() {
  const [tab, setTab] = useState<"reservas" | "imoveis" | "proprietarios">("reservas");
  const [selectedImovelId, setSelectedImovelId] = useState<string | null>(null);
  const [tarefas, setTarefas] = useState<TarefaRow[]>([]);
  const [reservas, setReservas] = useState<ReservaRow[]>([]);
  const [imoveis, setImoveis] = useState<ImoveiRow[]>([]);
  const [proprietarios, setProprietarios] = useState<ProprietarioRow[]>([]);
  const [manutencoes, setManutencoes] = useState<ManutencaoRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReservaId, setSelectedReservaId] = useState<string | null>(null);
  const [selectedPropId, setSelectedPropId] = useState<string | null>(null);
  const [reservaFilter, setReservaFilter] = useState<"hoje" | "semana" | "mes" | "todas">("semana");

  const todayStr = today();

  function loadData() {
    Promise.all([fetchTarefas(), fetchReservas(), fetchImoveis(), fetchProprietarios(), fetchManutencoes()])
      .then(([t, r, i, p, m]) => {
        setTarefas(t);
        setReservas(r);
        setImoveis(i);
        setProprietarios(p);
        setManutencoes(m);
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => { loadData(); }, []);

  /* ── Filtered reservas ── */
  const filteredReservas = useMemo(() => {
    const nonCancelled = reservas.filter((r) => r.status !== "cancelada" && r.tipo !== "bloqueio");
    if (reservaFilter === "hoje") {
      return nonCancelled.filter((r) => r.checkin === todayStr || r.checkout === todayStr);
    }
    if (reservaFilter === "semana") {
      const weekEnd = (() => {
        const d = new Date(todayStr + "T12:00:00");
        d.setDate(d.getDate() + 7);
        return d.toISOString().slice(0, 10);
      })();
      return nonCancelled.filter((r) => (r.checkin >= todayStr && r.checkin <= weekEnd) || (r.checkout >= todayStr && r.checkout <= weekEnd));
    }
    if (reservaFilter === "mes") {
      const mesKey = todayStr.slice(0, 7);
      return nonCancelled.filter((r) => r.checkin.startsWith(mesKey));
    }
    return nonCancelled;
  }, [reservas, reservaFilter, todayStr]);

  /* ── Task progress helpers ── */
  function taskProgress(reservaId: string) {
    const t = tarefas.filter((x) => x.reservaId === reservaId);
    return { total: t.length, done: t.filter((x) => x.status === "feita").length };
  }
  function ownerProgress(propId: string) {
    const t = tarefas.filter((x) => x.proprietarioId === propId);
    return { total: t.length, done: t.filter((x) => x.status === "feita").length };
  }

  /* ── Selected entities ── */
  const selectedReserva = reservas.find((r) => r.id === selectedReservaId) ?? null;
  const selectedImovel = selectedReserva ? imoveis.find((im) => im.id === selectedReserva.imovelId) ?? null : null;
  const selectedProp = proprietarios.find((p) => p.id === selectedPropId) ?? null;

  /* ── Tarefa actions ── */
  async function handleToggleTarefa(id: string, current: "pendente" | "feita") {
    const next = current === "feita" ? "pendente" : "feita";
    await updateTarefaStatus(id, next);
    setTarefas((prev) => prev.map((t) => t.id === id ? { ...t, status: next } : t));
  }

  async function handleDeleteTarefa(id: string) {
    await deleteTarefa(id);
    setTarefas((prev) => prev.filter((t) => t.id !== id));
  }

  async function handleAddReservaTarefa(reservaId: string, payload: { nome: string; responsavel: string; data: string; categoria: TarefaCategoria }) {
    await insertTarefa({
      nome: payload.nome,
      responsavel: payload.responsavel,
      data: payload.data,
      categoria: payload.categoria,
      reserva_id: reservaId,
      imovel_id: selectedReserva?.imovelId ?? null,
    });
    const updated = await fetchTarefas();
    setTarefas(updated);
  }

  async function handleAddPropTarefa(propId: string, payload: { nome: string; responsavel: string; data: string; categoria: TarefaCategoria }) {
    await insertTarefa({
      nome: payload.nome,
      responsavel: payload.responsavel,
      data: payload.data,
      categoria: payload.categoria,
      proprietario_id: propId,
      imovel_id: null,
    });
    const updated = await fetchTarefas();
    setTarefas(updated);
  }

  async function handleApplyOnboardingTemplate(propId: string) {
    const templates = await fetchProprietarioTarefaTemplates();
    const active = templates.filter((t) => t.ativo);
    await Promise.all(active.map((t) =>
      insertTarefa({
        nome: t.nome,
        responsavel: t.responsavel || "",
        data: todayStr,
        categoria: "gestao",
        proprietario_id: propId,
        imovel_id: null,
      })
    ));
    const updated = await fetchTarefas();
    setTarefas(updated);
  }

  /* ── Filter labels ── */
  const FILTER_LABELS: Record<"hoje" | "semana" | "mes" | "todas", string> = {
    hoje: "Hoje",
    semana: "Esta semana",
    mes: "Este mês",
    todas: "Todas",
  };

  if (loading) {
    return (
      <div className="flex flex-col min-h-full">
        <PageHeader title="Operacional" description="Reservas, proprietários e manutenção" breadcrumb="Admin" />
        <div className="flex-1 flex items-center justify-center p-6">
          <p className="text-[13px] text-muted-foreground">Carregando dados operacionais...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="Operacional"
        description="Reservas, imóveis e proprietários"
        breadcrumb="Admin"
      />

      <div className="flex-1 p-6">
        {/* ── Tabs ── */}
        <div className="flex items-center gap-1 border-b border-border mb-5">
          {(["reservas", "imoveis", "proprietarios"] as const).map((t) => (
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
              {t === "reservas" ? "Reservas" : t === "imoveis" ? "Imóveis" : "Proprietários"}
            </button>
          ))}
        </div>

        {/* ─── TAB RESERVAS ─── */}
        {tab === "reservas" && (
          <div>
            {/* Filter row */}
            <div className="flex items-center gap-2 mb-4 flex-wrap">
              {(["hoje", "semana", "mes", "todas"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setReservaFilter(f)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors",
                    reservaFilter === f
                      ? "bg-foreground text-background"
                      : "border border-border text-muted-foreground hover:text-foreground hover:bg-muted",
                  )}
                >
                  {FILTER_LABELS[f]}
                </button>
              ))}
              <span className="ml-auto text-[12px] text-muted-foreground">
                {filteredReservas.length} reserva{filteredReservas.length !== 1 ? "s" : ""}
              </span>
            </div>

            {filteredReservas.length === 0 ? (
              <div className="rounded-xl border border-border px-5 py-12 text-center">
                <LogIn className="mx-auto h-7 w-7 text-muted-foreground/30 mb-2" />
                <p className="text-[13px] text-muted-foreground">Nenhuma reserva para este período</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredReservas.map((r) => {
                  const imovel = imoveis.find((im) => im.id === r.imovelId);
                  const prog = taskProgress(r.id);
                  const pct = prog.total > 0 ? Math.round((prog.done / prog.total) * 100) : 0;
                  return (
                    <div
                      key={r.id}
                      onClick={() => setSelectedReservaId(r.id)}
                      className="cursor-pointer rounded-xl border border-border bg-background overflow-hidden hover:shadow-md hover:border-foreground/20 transition-all"
                    >
                      {imovel?.foto && (
                        <img src={imovel.foto} alt={imovel.nome} className="h-24 w-full object-cover" />
                      )}
                      <div className="p-4">
                        <div className="flex items-start justify-between mb-1.5">
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-foreground truncate">{r.hospede}</p>
                            <p className="text-[11px] text-muted-foreground truncate">{imovel?.nome ?? r.imovel}</p>
                          </div>
                          <Badge
                            variant="outline"
                            className={cn("shrink-0 ml-2 text-[10px]", plataformaCfg[r.plataforma] ?? "bg-muted text-muted-foreground border-border")}
                          >
                            {r.plataforma}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground mb-3">
                          {fmtDate(r.checkin)} → {fmtDate(r.checkout)} · {diffDays(r.checkin, r.checkout)}n
                        </p>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                            <div className="h-full bg-highlight rounded-full transition-all" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-[11px] text-muted-foreground shrink-0">{prog.done}/{prog.total}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ─── TAB PROPRIETÁRIOS ─── */}
        {tab === "proprietarios" && (
          <div>
            {proprietarios.length === 0 ? (
              <div className="rounded-xl border border-border px-5 py-12 text-center">
                <p className="text-[13px] text-muted-foreground">Nenhum proprietário cadastrado.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {proprietarios.map((p) => {
                  const prog = ownerProgress(p.id);
                  const pct = prog.total > 0 ? Math.round((prog.done / prog.total) * 100) : 0;
                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedPropId(p.id)}
                      className="cursor-pointer rounded-xl border border-border bg-background overflow-hidden hover:shadow-md hover:border-foreground/20 transition-all"
                    >
                      <div className="p-4">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-[13px] font-bold text-primary shrink-0">
                            {p.avatar}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-foreground truncate">{p.nome}</p>
                            <p className="text-[11px] text-muted-foreground">
                              {p.imoveisIds.length} imóvel{p.imoveisIds.length !== 1 ? "is" : ""}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                            <div className="h-full bg-highlight rounded-full transition-all" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-[11px] text-muted-foreground shrink-0">{prog.done}/{prog.total} tarefas</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ─── TAB IMÓVEIS ─── */}
        {tab === "imoveis" && (
          <div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {imoveis.map((im) => {
                // Tarefas ligadas ao imóvel (não a uma reserva específica)
                const imTarefas = tarefas.filter((t) => t.imovelId === im.id && !t.reservaId);
                const prog = { total: imTarefas.length, done: imTarefas.filter((t) => t.status === "feita").length };
                const pct = prog.total > 0 ? Math.round((prog.done / prog.total) * 100) : 0;
                const openManutencoes = manutencoes.filter((m) => m.imovelId === im.id && m.status !== "concluida");
                return (
                  <div
                    key={im.id}
                    onClick={() => setSelectedImovelId(im.id)}
                    className="rounded-xl border border-border bg-card cursor-pointer hover:shadow-md transition-all overflow-hidden"
                  >
                    {im.foto && <img src={im.foto} alt={im.nome} className="h-28 w-full object-cover" />}
                    <div className="p-4">
                      <p className="text-[13px] font-semibold text-foreground mb-0.5">{im.nome}</p>
                      <p className="text-[11px] text-muted-foreground mb-3">{im.bairro}{im.cidade ? ` · ${im.cidade}` : ""}</p>
                      {openManutencoes.length > 0 && (
                        <p className="text-[11px] text-warning font-medium mb-2">
                          {openManutencoes.length} manutenção{openManutencoes.length !== 1 ? "ões" : ""} em aberto
                        </p>
                      )}
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                          <div className="h-full bg-highlight rounded-full transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-[11px] text-muted-foreground shrink-0">{prog.done}/{prog.total} tarefas</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {imoveis.length === 0 && (
              <div className="rounded-xl border border-border px-5 py-12 text-center">
                <Wrench className="mx-auto h-7 w-7 text-muted-foreground/30 mb-2" />
                <p className="text-[13px] text-muted-foreground">Nenhum imóvel cadastrado.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ─── DRAWER RESERVA ─── */}
      {selectedReservaId && selectedReserva && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="flex-1 bg-foreground/20 backdrop-blur-sm"
            onClick={() => setSelectedReservaId(null)}
          />
          <div className="w-[480px] max-w-full bg-background border-l border-border flex flex-col overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-border shrink-0">
              <div className="min-w-0 flex-1">
                <h2 className="text-[15px] font-semibold text-foreground">{selectedReserva.hospede}</h2>
                <p className="text-[12px] text-muted-foreground mt-0.5">
                  {selectedImovel?.nome ?? selectedReserva.imovel} · {fmtDate(selectedReserva.checkin)} → {fmtDate(selectedReserva.checkout)}
                </p>
                <p className="text-[12px] text-muted-foreground">
                  {fmt(selectedReserva.valor)} · {selectedReserva.plataforma}
                </p>
              </div>
              <button onClick={() => setSelectedReservaId(null)} className="shrink-0 ml-3 p-1.5 rounded-md hover:bg-muted transition-colors">
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>
            {/* Stats row */}
            <div className="flex items-center gap-4 px-6 py-3 border-b border-border bg-muted/20 shrink-0">
              <div className="flex items-center gap-1.5">
                <LogOut className="h-3.5 w-3.5 text-warning" />
                <span className="text-[12px] text-muted-foreground">Checkout: <span className="font-medium text-foreground">{fmtDate(selectedReserva.checkout)}</span></span>
              </div>
              <div className="flex items-center gap-1.5">
                <LogIn className="h-3.5 w-3.5 text-success" />
                <span className="text-[12px] text-muted-foreground">Check-in: <span className="font-medium text-foreground">{fmtDate(selectedReserva.checkin)}</span></span>
              </div>
            </div>
            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              <ReservaTarefasList
                reservaId={selectedReservaId}
                tarefas={tarefas}
                todayStr={todayStr}
                onToggle={handleToggleTarefa}
                onDelete={handleDeleteTarefa}
                onAdd={(payload) => handleAddReservaTarefa(selectedReservaId, payload)}
              />
            </div>
          </div>
        </div>
      )}

      {/* ─── DRAWER PROPRIETÁRIO ─── */}
      {selectedPropId && selectedProp && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="flex-1 bg-foreground/20 backdrop-blur-sm"
            onClick={() => setSelectedPropId(null)}
          />
          <div className="w-[480px] max-w-full bg-background border-l border-border flex flex-col overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-border shrink-0">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-[13px] font-bold text-primary shrink-0">
                  {selectedProp.avatar}
                </div>
                <div className="min-w-0">
                  <h2 className="text-[15px] font-semibold text-foreground">{selectedProp.nome}</h2>
                  <p className="text-[12px] text-muted-foreground mt-0.5">
                    {selectedProp.imoveisIds.length} imóvel{selectedProp.imoveisIds.length !== 1 ? "is" : ""} · Taxa: {selectedProp.taxaGestora}%
                  </p>
                  {selectedProp.contaBancaria && (
                    <p className="text-[12px] text-muted-foreground">{selectedProp.contaBancaria}</p>
                  )}
                </div>
              </div>
              <button onClick={() => setSelectedPropId(null)} className="shrink-0 ml-3 p-1.5 rounded-md hover:bg-muted transition-colors">
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>
            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              <PropTarefasList
                propId={selectedPropId}
                tarefas={tarefas}
                todayStr={todayStr}
                onToggle={handleToggleTarefa}
                onDelete={handleDeleteTarefa}
                onAdd={(payload) => handleAddPropTarefa(selectedPropId, payload)}
                onApplyTemplate={() => handleApplyOnboardingTemplate(selectedPropId)}
              />
            </div>
          </div>
        </div>
      )}

      {/* ─── DRAWER IMÓVEL ─── */}
      {selectedImovelId && (() => {
        const im = imoveis.find((x) => x.id === selectedImovelId);
        const imTarefas = tarefas.filter((t) => t.imovelId === selectedImovelId && !t.reservaId);
        const imManutencoes = manutencoes.filter((m) => m.imovelId === selectedImovelId);
        return (
          <div className="fixed inset-0 z-50 flex">
            <div className="flex-1 bg-foreground/20 backdrop-blur-sm" onClick={() => setSelectedImovelId(null)} />
            <div className="w-[480px] max-w-full bg-background border-l border-border flex flex-col overflow-hidden shadow-2xl">
              <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-border shrink-0">
                <div>
                  <h2 className="text-[15px] font-semibold text-foreground">{im?.nome}</h2>
                  <p className="text-[12px] text-muted-foreground mt-0.5">{im?.bairro}{im?.cidade ? ` · ${im.cidade}` : ""}</p>
                </div>
                <button onClick={() => setSelectedImovelId(null)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
                <ReservaTarefasList
                  reservaId={selectedImovelId}
                  tarefas={imTarefas}
                  todayStr={todayStr}
                  onToggle={handleToggleTarefa}
                  onDelete={handleDeleteTarefa}
                  onAdd={async (payload) => {
                    await insertTarefa({ ...payload, imovel_id: selectedImovelId, reserva_id: null });
                    setTarefas(await fetchTarefas());
                  }}
                />
                {imManutencoes.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-3">Manutenção</p>
                    <div className="space-y-2">
                      {imManutencoes.map((m) => {
                        const critCfg = criticidadeCfg[m.criticidade];
                        const statusCfg = statusManutencaoCfg[m.status];
                        return (
                          <div key={m.id} className="rounded-lg border border-border p-3">
                            <div className="flex items-start gap-2">
                              <div className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", critCfg.dot)} />
                              <div className="flex-1 min-w-0">
                                <p className="text-[12px] font-medium text-foreground">{m.titulo}</p>
                                {m.descricao && <p className="text-[11px] text-muted-foreground mt-0.5">{m.descricao}</p>}
                                <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                                  <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-medium", statusCfg.badge)}>{statusCfg.label}</span>
                                  <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-medium", critCfg.badge)}>{critCfg.label}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
