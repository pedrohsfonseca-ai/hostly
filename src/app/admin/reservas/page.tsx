"use client";

import React, { useState, useEffect, useMemo } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { NovaReservaDialog } from "@/components/reservas/nova-reserva-dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  List, CalendarDays, Plus, ChevronLeft, ChevronRight, ChevronDown,
  CheckCircle2, Circle, Building2, MapPin, X, Star, Columns3, Phone, Mail,
} from "lucide-react";
import {
  fetchReservas, fetchImoveis, fetchTarefas, today,
  computeImovelMetricas, updateReserva,
  type ReservaRow, type ImoveiRow, type TarefaRow,
} from "@/lib/queries";
import { Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

/* ─── Extended Reserva type ────────────────────────────── */
type Reserva = ReservaRow & { tarefasFeitas: number; tarefasTotal: number };

/* ─── helpers ──────────────────────────────────────────── */
function fmt(v: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0 }).format(v);
}
function fmtDate(d: string) {
  return new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}
function fmtDateLong(d: string) {
  return new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" });
}
function diffDays(a: string, b: string) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
}
function initials(nome: string) {
  return nome.split(" ").slice(0, 2).map((n) => n[0]).join("").toUpperCase();
}

/* ─── Status config ────────────────────────────────────── */
const statusCfg: Record<string, { label: string; className: string; dot: string }> = {
  confirmada:   { label: "Confirmada",   dot: "bg-success",          className: "bg-success-soft text-success border-success/20" },
  em_andamento: { label: "Em andamento", dot: "bg-info",             className: "bg-info-soft text-info border-info/20" },
  pendente:     { label: "Pendente",     dot: "bg-warning",          className: "bg-warning-soft text-warning border-warning/20" },
  concluida:    { label: "Concluída",    dot: "bg-muted-foreground", className: "bg-muted text-muted-foreground border-border" },
  cancelada:    { label: "Cancelada",    dot: "bg-destructive",      className: "bg-destructive/10 text-destructive border-destructive/20" },
};

const plataformaCfg: Record<string, string> = {
  Airbnb:  "bg-highlight-soft text-foreground border-highlight/40",
  Booking: "bg-info-soft text-foreground border-info/40",
  Direto:  "bg-muted text-muted-foreground border-border",
};

const pagamentoCfg: Record<string, { label: string; className: string }> = {
  recebido: { label: "Recebido", className: "bg-success-soft text-success border-success/20" },
  pendente: { label: "Pendente", className: "bg-warning-soft text-warning border-warning/20" },
  atrasado: { label: "Atrasado", className: "bg-destructive/10 text-destructive border-destructive/20" },
};

const GROUP_ORDER = ["em_andamento", "confirmada", "pendente", "concluida", "cancelada"];
const GROUP_LABELS: Record<string, string> = {
  em_andamento: "Em Andamento",
  confirmada:   "Confirmadas",
  pendente:     "Pendentes",
  concluida:    "Concluídas",
  cancelada:    "Canceladas",
};

const KANBAN_COLS = [
  { key: "em_andamento", label: "Em Andamento", accent: "bg-info" },
  { key: "confirmada",   label: "Confirmada",   accent: "bg-success" },
  { key: "pendente",     label: "Pendente",     accent: "bg-warning" },
  { key: "concluida",    label: "Concluída",    accent: "bg-muted-foreground" },
];

/* ─── Calendar helpers ─────────────────────────────────── */
function datesInRange(checkin: string, checkout: string): Set<string> {
  const set = new Set<string>();
  const cur = new Date(checkin + "T12:00:00");
  const end = new Date(checkout + "T12:00:00");
  while (cur < end) {
    set.add(cur.toISOString().slice(0, 10));
    cur.setDate(cur.getDate() + 1);
  }
  return set;
}

const PLATFORM_BLOCK: Record<string, { bg: string; badge: string }> = {
  Airbnb:  { bg: "var(--highlight)", badge: "A" },
  Booking: { bg: "var(--info)", badge: "B" },
  Direto:  { bg: "var(--muted-foreground)", badge: "D" },
};

/* ─── Reserva Detail Panel ─────────────────────────────── */
function ReservaDetail({
  reserva, imovelData, imoveis, onClose, onUpdate,
}: {
  reserva: Reserva;
  imovelData: ImoveiRow | undefined;
  imoveis: ImoveiRow[];
  onClose: () => void;
  onUpdate: () => void;
}) {
  const [editing,    setEditing]    = useState(false);
  const [saving,     setSaving]     = useState(false);
  const [saveErr,    setSaveErr]    = useState("");
  const [confirming, setConfirming] = useState(false);
  const [deleting,   setDeleting]   = useState(false);
  const [form, setForm] = useState({
    hospede: reserva.hospede,
    imovel_id: reserva.imovelId,
    checkin: reserva.checkin,
    checkout: reserva.checkout,
    valor: String(reserva.valor),
    plataforma: reserva.plataforma,
    status: reserva.status,
    pagamento: reserva.pagamento,
    stay_code: reserva.stayCode ?? "",
    codigo_confirmacao: reserva.codigoConfirmacao ?? "",
    num_adultos: reserva.numAdultos != null ? String(reserva.numAdultos) : "",
    num_criancas: String(reserva.numCriancas ?? 0),
    comissao: reserva.comissao != null ? String(reserva.comissao) : "",
    hospede_telefone: reserva.hospedeTelefone ?? "",
    hospede_email: reserva.hospedeEmail ?? "",
  });

  function setF(k: keyof typeof form, v: string) { setForm(f => ({ ...f, [k]: v })); }

  async function handleSave() {
    if (!form.hospede.trim() || !form.checkin || !form.checkout || !form.valor) {
      setSaveErr("Hóspede, datas e valor são obrigatórios."); return;
    }
    if (form.checkout <= form.checkin) {
      setSaveErr("Check-out deve ser posterior ao check-in."); return;
    }
    setSaving(true); setSaveErr("");
    try {
      await updateReserva(reserva.id, {
        hospede: form.hospede.trim(),
        imovel_id: form.imovel_id,
        checkin: form.checkin,
        checkout: form.checkout,
        valor: parseFloat(form.valor),
        plataforma: form.plataforma,
        status: form.status,
        pagamento: form.pagamento,
        stay_code: form.stay_code || null,
        codigo_confirmacao: form.codigo_confirmacao || null,
        num_adultos: form.num_adultos ? parseInt(form.num_adultos) : null,
        num_criancas: parseInt(form.num_criancas) || 0,
        comissao: form.comissao ? parseFloat(form.comissao) : null,
        hospede_telefone: form.hospede_telefone || null,
        hospede_email: form.hospede_email || null,
      });
      onUpdate();
      setEditing(false);
    } catch (err: any) {
      setSaveErr(err?.message ?? "Erro ao guardar.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/reservas/${reserva.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      onUpdate();
      onClose();
    } catch (err: any) {
      setSaveErr(err?.message ?? "Erro ao eliminar.");
      setConfirming(false);
    } finally {
      setDeleting(false);
    }
  }

  const sc     = statusCfg[reserva.status] ?? statusCfg["pendente"];
  const noites = diffDays(reserva.checkin, reserva.checkout);

  const categoriaCfg: Record<string, string> = {
    gestao:     "bg-info-soft text-info border-info/20",
    limpeza:    "bg-success-soft text-success border-success/20",
    manutencao: "bg-warning-soft text-warning border-warning/20",
  };
  const categoriaLabel: Record<string, string> = {
    gestao: "Gestão", limpeza: "Limpeza", manutencao: "Manutenção",
  };

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
      <div className="w-[480px] max-w-full bg-background border-l border-border flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-border shrink-0">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-foreground text-background text-[14px] font-semibold">
              {initials(reserva.hospede)}
            </div>
            <div>
              <h2 className="text-[16px] font-semibold text-foreground leading-tight">{reserva.hospede}</h2>
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <Badge variant="outline" className={cn("text-[10px] font-medium", plataformaCfg[reserva.plataforma])}>
                  {reserva.plataforma}
                </Badge>
                <Badge variant="outline" className={cn("text-[10px] font-medium", sc.className)}>
                  <span className={cn("h-1.5 w-1.5 rounded-full mr-1.5", sc.dot)} />
                  {sc.label}
                </Badge>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!editing && !confirming && (
              <>
                <button onClick={() => { setEditing(true); setSaveErr(""); }}
                  className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
                  <Pencil className="h-3.5 w-3.5" /> Editar
                </button>
                <button onClick={() => setConfirming(true)}
                  className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            {confirming && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-muted-foreground">Eliminar reserva?</span>
                <button onClick={handleDelete} disabled={deleting}
                  className="rounded-md px-2.5 py-1.5 text-[12px] font-medium bg-destructive text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50 transition-colors">
                  {deleting ? "…" : "Sim"}
                </button>
                <button onClick={() => setConfirming(false)}
                  className="rounded-md px-2.5 py-1.5 text-[12px] font-medium text-muted-foreground hover:bg-muted transition-colors">
                  Não
                </button>
              </div>
            )}
            {!confirming && (
              <button onClick={onClose} className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* ── Edit form ── */}
        {editing && (
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            <p className="text-[12px] font-semibold text-foreground">Editar Reserva</p>

            {/* Imóvel */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Imóvel</label>
              <select value={form.imovel_id} onChange={e => setF("imovel_id", e.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30">
                {imoveis.map(im => <option key={im.id} value={im.id}>{im.nome}</option>)}
              </select>
            </div>

            {/* Hóspede */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Hóspede *</label>
              <input value={form.hospede} onChange={e => setF("hospede", e.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30" />
            </div>

            {/* Check-in / Check-out */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Check-in *</label>
                <input type="date" value={form.checkin} onChange={e => setF("checkin", e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Check-out *</label>
                <input type="date" value={form.checkout} onChange={e => setF("checkout", e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30" />
              </div>
            </div>

            {/* Valor */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Valor (R$) *</label>
              <input type="number" min="0" step="0.01" value={form.valor} onChange={e => setF("valor", e.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30" />
            </div>

            {/* Plataforma / Status / Pagamento */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Plataforma", key: "plataforma" as const, opts: [["Airbnb","Airbnb"],["Booking","Booking"],["Direto","Direto"]] },
                { label: "Status", key: "status" as const, opts: [["confirmada","Confirmada"],["pendente","Pendente"],["em_andamento","Em andamento"],["concluida","Concluída"],["cancelada","Cancelada"]] },
                { label: "Pagamento", key: "pagamento" as const, opts: [["pendente","Pendente"],["recebido","Recebido"],["atrasado","Atrasado"]] },
              ].map(({ label, key, opts }) => (
                <div key={key} className="space-y-1.5">
                  <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">{label}</label>
                  <select value={form[key]} onChange={e => setF(key, e.target.value)}
                    className="w-full rounded-md border border-border bg-background px-2 py-2 text-[12px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30">
                    {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
              ))}
            </div>

            {/* Detalhes opcionais */}
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3 space-y-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground/60">Detalhes adicionais</p>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground">Stay Code</label>
                  <input value={form.stay_code} onChange={e => setF("stay_code", e.target.value)} placeholder="ex: HMC49AP4HB"
                    className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30" />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground">Cód. Confirmação</label>
                  <input value={form.codigo_confirmacao} onChange={e => setF("codigo_confirmacao", e.target.value)}
                    className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30" />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground">Adultos</label>
                  <input type="number" min="0" value={form.num_adultos} onChange={e => setF("num_adultos", e.target.value)}
                    className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30" />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground">Crianças</label>
                  <input type="number" min="0" value={form.num_criancas} onChange={e => setF("num_criancas", e.target.value)}
                    className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30" />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground">Comissão (R$)</label>
                  <input type="number" min="0" step="0.01" value={form.comissao} onChange={e => setF("comissao", e.target.value)}
                    className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground">Telefone</label>
                  <input value={form.hospede_telefone} onChange={e => setF("hospede_telefone", e.target.value)} placeholder="+55 11 9..."
                    className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30" />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground">Email</label>
                  <input type="email" value={form.hospede_email} onChange={e => setF("hospede_email", e.target.value)}
                    className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30" />
                </div>
              </div>
            </div>

            {saveErr && <p className="text-[12px] text-destructive font-medium">{saveErr}</p>}

            <div className="flex gap-2 pt-1">
              <button onClick={handleSave} disabled={saving}
                className="flex-1 rounded-full bg-primary py-2 text-[13px] font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors">
                {saving ? "A guardar…" : "Guardar alterações"}
              </button>
              <button onClick={() => { setEditing(false); setSaveErr(""); }}
                className="rounded-full border border-border px-4 py-2 text-[13px] font-medium text-muted-foreground hover:bg-muted transition-colors">
                Cancelar
              </button>
            </div>
          </div>
        )}

        {!editing && (<div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {saveErr && <p className="text-[12px] text-destructive font-medium">{saveErr}</p>}
          {/* Imóvel */}
          <div className="flex items-center gap-3 rounded-lg border border-border px-4 py-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-[13.5px] font-semibold text-foreground">{reserva.imovel}</p>
              {imovelData && (
                <div className="flex items-center gap-1 mt-0.5">
                  <MapPin className="h-3 w-3 text-muted-foreground/50" />
                  <span className="text-[11.5px] text-muted-foreground">{imovelData.bairro}, {imovelData.cidade}</span>
                </div>
              )}
            </div>
          </div>

          {/* Datas + valor */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Check-in",    value: fmtDateLong(reserva.checkin) },
              { label: "Checkout",    value: fmtDateLong(reserva.checkout) },
              { label: "Noites",      value: `${noites} noite${noites !== 1 ? "s" : ""}` },
              { label: "Valor total", value: fmt(reserva.valor) },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-border px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-2">{item.label}</p>
                <p className="text-[14px] font-semibold text-foreground capitalize">{item.value}</p>
              </div>
            ))}
          </div>

          {/* Informações da reserva */}
          {(reserva.stayCode || reserva.codigoConfirmacao || reserva.numAdultos != null) && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-2.5">Informações da reserva</p>
              <div className="rounded-lg border border-border divide-y divide-border">
                {reserva.stayCode && (
                  <div className="flex justify-between items-center px-4 py-2.5">
                    <span className="text-[12.5px] text-muted-foreground">Stay Code</span>
                    <span className="font-mono text-[11.5px] text-foreground">{reserva.stayCode}</span>
                  </div>
                )}
                {reserva.codigoConfirmacao && (
                  <div className="flex justify-between items-center px-4 py-2.5">
                    <span className="text-[12.5px] text-muted-foreground">Código de confirmação</span>
                    <span className="font-mono text-[11.5px] text-foreground">{reserva.codigoConfirmacao}</span>
                  </div>
                )}
                {reserva.numAdultos != null && (
                  <div className="flex justify-between items-center px-4 py-2.5">
                    <span className="text-[12.5px] text-muted-foreground">Hóspedes</span>
                    <span className="text-[12.5px] font-semibold text-foreground">
                      {reserva.numAdultos} adulto{reserva.numAdultos !== 1 ? "s" : ""}, {reserva.numCriancas} criança{reserva.numCriancas !== 1 ? "s" : ""}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Checklist de tarefas */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60">Checklist de Tarefas</p>
              <span className="text-[11px] text-muted-foreground font-medium">{reserva.tarefasFeitas}/{reserva.tarefasTotal} concluídas</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden mb-3">
              <div
                className="h-full rounded-full bg-highlight transition-all"
                style={{ width: reserva.tarefasTotal > 0 ? `${Math.round((reserva.tarefasFeitas / reserva.tarefasTotal) * 100)}%` : "0%" }}
              />
            </div>
            {reserva.tarefasTotal === 0 && (
              <p className="text-[12px] text-muted-foreground/60 italic">Nenhuma tarefa criada para esta reserva.</p>
            )}
          </div>

          {/* Resumo financeiro */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-2.5">Resumo financeiro</p>
            <div className="rounded-lg border border-border divide-y divide-border">
              <div className="flex justify-between items-center px-4 py-2.5">
                <span className="text-[12.5px] text-muted-foreground">Diária média (ADR)</span>
                <span className="text-[12.5px] font-semibold text-foreground">{noites > 0 ? fmt(Math.round(reserva.valor / noites)) : "—"}</span>
              </div>
              <div className="flex justify-between items-center px-4 py-2.5">
                <span className="text-[12.5px] text-muted-foreground">Valor total</span>
                <span className="text-[12.5px] font-semibold text-foreground">{fmt(reserva.valor)}</span>
              </div>
              {reserva.comissao != null && (
                <div className="flex justify-between items-center px-4 py-2.5">
                  <span className="text-[12.5px] text-muted-foreground">Comissão</span>
                  <span className="text-[12.5px] font-semibold text-danger">{fmt(reserva.comissao)}</span>
                </div>
              )}
              {reserva.comissao != null && (
                <div className="flex justify-between items-center px-4 py-2.5">
                  <span className="text-[12.5px] text-muted-foreground">Valor líquido</span>
                  <span className="text-[12.5px] font-semibold text-foreground">{fmt(reserva.valor - reserva.comissao)}</span>
                </div>
              )}
              <div className="flex justify-between items-center px-4 py-2.5">
                <span className="text-[12.5px] text-muted-foreground">Status do pagamento</span>
                {(() => {
                  const pg = pagamentoCfg[reserva.pagamento];
                  return <Badge variant="outline" className={cn("text-[10.5px] font-medium", pg?.className)}>{pg?.label ?? reserva.pagamento}</Badge>;
                })()}
              </div>
              <div className="flex justify-between items-center px-4 py-2.5">
                <span className="text-[12.5px] text-muted-foreground">Plataforma</span>
                <span className="text-[12.5px] font-medium text-foreground">{reserva.plataforma}</span>
              </div>
              <div className="flex justify-between items-center px-4 py-2.5">
                <span className="text-[12.5px] text-muted-foreground">Imóvel</span>
                <span className="text-[12.5px] font-medium text-foreground">{reserva.imovel.replace("Studio ", "")}</span>
              </div>
              {reserva.status === "concluida" && (
                <div className="flex justify-between items-center px-4 py-2.5">
                  <span className="text-[12.5px] text-muted-foreground">Avaliação do hóspede</span>
                  {reserva.avaliacao != null ? (
                    <div className="flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-warning text-warning" />
                      <span className="text-[12.5px] font-semibold text-foreground">{reserva.avaliacao.toFixed(1)}</span>
                      <span className="text-[11px] text-muted-foreground">/ 5.0</span>
                    </div>
                  ) : (
                    <span className="text-[12px] text-muted-foreground/60 italic">Sem avaliação</span>
                  )}
                </div>
              )}
            </div>
          </div>
          {/* Contato do hóspede */}
          {(reserva.hospedeTelefone || reserva.hospedeEmail) && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-2.5">Contato do hóspede</p>
              <div className="rounded-lg border border-border divide-y divide-border">
                {reserva.hospedeTelefone && (
                  <div className="flex justify-between items-center px-4 py-2.5">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-3.5 w-3.5 shrink-0" />
                      <span className="text-[12.5px]">Telefone</span>
                    </div>
                    <span className="text-[12.5px] font-medium text-foreground">{reserva.hospedeTelefone}</span>
                  </div>
                )}
                {reserva.hospedeEmail && (
                  <div className="flex justify-between items-center px-4 py-2.5">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      <span className="text-[12.5px]">Email</span>
                    </div>
                    <span className="text-[12.5px] font-medium text-foreground">{reserva.hospedeEmail}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>)}
      </div>
    </div>
  );
}

/* ─── List View ────────────────────────────────────────── */
function ListView({ items, grouped, onSelect }: { items: Reserva[]; grouped: boolean; onSelect: (r: Reserva) => void }) {
  const cols = "grid-cols-[2fr_1.2fr_150px_85px_80px_105px_110px]";
  const headers = ["Hóspede", "Imóvel", "Período", "Valor", "Tarefas", "Pagamento", "Status"];

  function Row({ r }: { r: Reserva }) {
    const sc = statusCfg[r.status] ?? statusCfg["pendente"];
    const noites = diffDays(r.checkin, r.checkout);
    const pct = r.tarefasTotal > 0 ? Math.round((r.tarefasFeitas / r.tarefasTotal) * 100) : 0;
    return (
      <div onClick={() => onSelect(r)} className={cn("grid gap-4 items-center rounded-md px-3 py-2.5 hover:bg-muted/50 transition-colors cursor-pointer group", cols)}>
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground">{initials(r.hospede)}</div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-foreground group-hover:underline underline-offset-2">{r.hospede}</p>
            <Badge variant="outline" className={cn("text-[9.5px] font-medium mt-0.5", plataformaCfg[r.plataforma])}>{r.plataforma}</Badge>
          </div>
        </div>
        <p className="text-[12.5px] text-muted-foreground truncate">{r.imovel.replace("Studio ", "")}</p>
        <div className="flex flex-col">
          <p className="text-[12px] text-foreground font-medium whitespace-nowrap">{fmtDate(r.checkin)} → {fmtDate(r.checkout)}</p>
          <p className="text-[11px] text-muted-foreground">{noites} noite{noites !== 1 ? "s" : ""}</p>
        </div>
        <p className="text-[13px] font-semibold text-foreground">{fmt(r.valor)}</p>
        <div className="flex items-center gap-1.5">
          <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden max-w-[36px]">
            <div className="h-full rounded-full bg-highlight" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-[11px] text-muted-foreground shrink-0">{r.tarefasFeitas}/{r.tarefasTotal}</span>
        </div>
        {(() => {
          const pg = pagamentoCfg[r.pagamento];
          return <Badge variant="outline" className={cn("text-[10.5px] font-medium w-fit", pg?.className)}>{pg?.label ?? r.pagamento}</Badge>;
        })()}
        <div className="flex flex-col gap-1">
          <Badge variant="outline" className={cn("text-[10.5px] font-medium w-fit", sc.className)}>
            <span className={cn("h-1.5 w-1.5 rounded-full mr-1.5", sc.dot)} />
            {sc.label}
          </Badge>
          {r.status === "concluida" && (
            r.avaliacao != null
              ? <div className="flex items-center gap-0.5"><Star className="h-3 w-3 fill-warning text-warning" /><span className="text-[11px] font-medium text-muted-foreground">{r.avaliacao.toFixed(1)}</span></div>
              : <span className="text-[10.5px] text-muted-foreground/50">Sem avaliação</span>
          )}
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return <Card className="border-border shadow-none"><CardContent className="flex flex-col items-center py-16"><p className="text-[13px] text-muted-foreground">Nenhuma reserva encontrada</p></CardContent></Card>;
  }

  if (!grouped) {
    return (
      <Card className="border-border shadow-none">
        <CardContent className="px-3 pb-3 pt-3">
          <div className={cn("grid gap-4 px-3 pb-2 mb-1 border-b border-border", cols)}>
            {headers.map((h) => <p key={h} className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground/55">{h}</p>)}
          </div>
          <div className="space-y-0.5">{items.map((r) => <Row key={r.id} r={r} />)}</div>
        </CardContent>
      </Card>
    );
  }

  const groups: Record<string, Reserva[]> = {};
  GROUP_ORDER.forEach((s) => { groups[s] = []; });
  items.forEach((r) => { if (groups[r.status]) groups[r.status].push(r); });

  return (
    <div className="space-y-4">
      {GROUP_ORDER.map((status) => {
        const group = groups[status];
        if (!group || group.length === 0) return null;
        return (
          <div key={status}>
            <div className="flex items-center gap-2 mb-2">
              <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border", statusCfg[status]?.className)}>
                <span className={cn("h-1.5 w-1.5 rounded-full", statusCfg[status]?.dot)} />
                {GROUP_LABELS[status]}
              </span>
              <span className="text-[11px] text-muted-foreground">{group.length} reserva{group.length !== 1 ? "s" : ""}</span>
            </div>
            <Card className="border-border shadow-none">
              <CardContent className="px-3 pb-3 pt-3">
                <div className={cn("grid gap-4 px-3 pb-2 mb-1 border-b border-border", cols)}>
                  {headers.map((h) => <p key={h} className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground/55">{h}</p>)}
                </div>
                <div className="space-y-0.5">{group.map((r) => <Row key={r.id} r={r} />)}</div>
              </CardContent>
            </Card>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Calendar View ────────────────────────────────────── */
function CalendarView({
  year, month, reservas, imoveis,
}: {
  year: number; month: number;
  reservas: Reserva[]; imoveis: ImoveiRow[];
}) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days        = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const todayStr    = today();
  const monthStr    = `${year}-${String(month + 1).padStart(2, "0")}`;
  const monthStart  = `${monthStr}-01`;
  const monthEnd    = `${monthStr}-${daysInMonth}`;

  const monthReservas = reservas.filter(
    (r) => r.status !== "cancelada" && r.checkin <= monthEnd && r.checkout > monthStart
  );

  // Simple ADR per imovel from reservas
  const imoveisAdr: Record<string, number> = {};
  imoveis.forEach((im) => {
    const imRes = reservas.filter((r) => r.imovelId === im.id && r.status !== "cancelada" && r.tipo !== "bloqueio");
    const nights = imRes.reduce((s, r) => s + Math.max(1, diffDays(r.checkin, r.checkout)), 0);
    const revenue = imRes.reduce((s, r) => s + r.valor, 0);
    imoveisAdr[im.id] = nights > 0 ? Math.round(revenue / nights) : (im.diaria ?? 0);
  });

  const COL_W  = 46;
  const LEFT_W = 188;

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card shadow-none">
      <div className="overflow-x-auto">
        <table className="text-[11px] border-collapse" style={{ width: `${LEFT_W + daysInMonth * COL_W}px` }}>
          <thead>
            <tr className="border-b border-border">
              <th className="sticky left-0 z-20 bg-muted/40 border-r border-border px-3 py-3 text-left" style={{ width: LEFT_W, minWidth: LEFT_W }}>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50">Imóvel</span>
              </th>
              {days.map((d) => {
                const dateStr  = `${monthStr}-${String(d).padStart(2, "0")}`;
                const isToday  = dateStr === todayStr;
                const dow      = new Date(dateStr + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "").slice(0, 3);
                const isWeekend = [0, 6].includes(new Date(dateStr + "T12:00:00").getDay());
                return (
                  <th key={d} style={{ width: COL_W, minWidth: COL_W }}
                    className={cn("border-r border-border py-2 text-center font-medium relative", isToday ? "bg-foreground" : isWeekend ? "bg-muted/50" : "bg-muted/20")}>
                    <div className="flex flex-col items-center gap-[2px]">
                      <span className={cn("text-[8.5px] uppercase font-medium", isToday ? "text-background/60" : "text-muted-foreground/50")}>{dow}</span>
                      <span className={cn("text-[13px] font-bold leading-none", isToday ? "text-background" : "text-foreground")}>{d}</span>
                    </div>
                    {isToday && <div className="absolute bottom-1 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-danger" />}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {imoveis.map((imovel) => {
              const adr = imoveisAdr[imovel.id] ?? 0;
              const imvReservas = monthReservas.filter((r) => r.imovelId === imovel.id);
              const isBlocked   = imovel.status === "manutencao";

              type DayEntry = { reserva: Reserva; isStart: boolean; isEnd: boolean; nightRate: number };
              const dayMap: Record<number, DayEntry> = {};

              imvReservas.forEach((r) => {
                const nights    = Math.max(1, diffDays(r.checkin, r.checkout));
                const nightRate = Math.round(r.valor / nights);
                const occupied  = datesInRange(r.checkin, r.checkout);
                days.forEach((d) => {
                  const dateStr = `${monthStr}-${String(d).padStart(2, "0")}`;
                  if (!occupied.has(dateStr)) return;
                  const ciDay = r.checkin.startsWith(monthStr) ? parseInt(r.checkin.split("-")[2]) : 1;
                  const coDay = r.checkout.startsWith(monthStr) ? parseInt(r.checkout.split("-")[2]) : daysInMonth + 1;
                  dayMap[d] = { reserva: r, isStart: d === ciDay, isEnd: d === coDay - 1 || d === daysInMonth, nightRate };
                });
              });

              return (
                <tr key={imovel.id} className="group border-b border-border last:border-b-0">
                  <td className="sticky left-0 z-10 bg-background group-hover:bg-muted/20 border-r border-border transition-colors" style={{ width: LEFT_W, minWidth: LEFT_W }}>
                    <div className="flex items-center gap-2.5 px-3 py-2">
                      {imovel.foto && <img src={imovel.foto} alt={imovel.nome} className="h-9 w-[52px] object-cover rounded-md shrink-0" />}
                      <div className="min-w-0">
                        <p className="text-[11.5px] font-semibold text-foreground truncate leading-snug">{imovel.nome.replace("Studio ", "")}</p>
                        <p className="text-[10px] text-muted-foreground/70 truncate">{imovel.bairro}</p>
                      </div>
                    </div>
                  </td>
                  {days.map((d) => {
                    const dateStr    = `${monthStr}-${String(d).padStart(2, "0")}`;
                    const isToday    = dateStr === todayStr;
                    const entry      = dayMap[d];
                    const isCheckout = imvReservas.some((r) => r.checkout === dateStr);
                    const plCfg      = entry ? (PLATFORM_BLOCK[entry.reserva.plataforma] ?? PLATFORM_BLOCK["Direto"]) : null;
                    const isWeekend  = [0, 6].includes(new Date(dateStr + "T12:00:00").getDay());
                    return (
                      <td key={d} style={{ width: COL_W, minWidth: COL_W }} className={cn("border-r border-border p-0 relative", !entry && isWeekend && !isBlocked ? "bg-muted/10" : "")}>
                        {isToday && <div className="absolute inset-0 pointer-events-none z-10 border-l-[2px] border-danger/70" />}
                        <div className="relative h-9 overflow-hidden">
                          {entry ? (
                            <div
                              className={cn("absolute inset-y-[3px] flex items-center overflow-hidden", entry.isStart ? "left-[3px] rounded-l-[5px]" : "left-0", entry.isEnd ? "right-[3px] rounded-r-[5px]" : "right-0")}
                              style={{ background: plCfg?.bg }}
                              title={`${entry.reserva.hospede} · ${fmtDate(entry.reserva.checkin)} → ${fmtDate(entry.reserva.checkout)}`}
                            >
                              {entry.isStart && (
                                <div className="flex items-center gap-1 pl-2 pr-1.5 w-full overflow-hidden">
                                  <span className="text-[10px] font-semibold text-white truncate leading-none flex-1 min-w-0">{entry.reserva.hospede.split(" ")[0]}</span>
                                  <span className="shrink-0 flex h-[14px] w-[14px] items-center justify-center rounded-full bg-white/25 text-[7.5px] font-bold text-white leading-none">{plCfg?.badge}</span>
                                </div>
                              )}
                            </div>
                          ) : isCheckout ? (
                            <div className="absolute inset-y-[3px] inset-x-[3px] rounded-[5px] bg-warning-soft border border-warning/30 flex items-center justify-center">
                              <span className="text-[8.5px] font-semibold text-warning">Limp.</span>
                            </div>
                          ) : isBlocked ? (
                            <div className="absolute inset-0 flex items-center justify-center bg-muted/40">
                              <div className="h-px w-4 bg-muted-foreground/25 rotate-45" />
                            </div>
                          ) : null}
                        </div>
                        <div className={cn("h-[22px] flex items-center justify-center border-t border-border/30", isBlocked ? "bg-muted/30" : isCheckout ? "bg-warning-soft" : isToday ? "bg-foreground/[0.03]" : "")}>
                          {!isBlocked && (
                            <span className={cn("text-[9px] font-medium tabular-nums", entry ? "text-muted-foreground" : "text-muted-foreground/35")}>
                              {`R$\u00A0${entry ? entry.nightRate : adr}`}
                            </span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center gap-5 px-4 py-2.5 border-t border-border bg-muted/20">
        {Object.entries(PLATFORM_BLOCK).map(([name, cfg]) => (
          <span key={name} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: cfg.bg }} />
            <span className="text-[10.5px] text-muted-foreground">{name}</span>
          </span>
        ))}
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-warning-soft border border-warning/40" /><span className="text-[10.5px] text-muted-foreground">Checkout / Limpeza</span></span>
        <span className="flex items-center gap-1.5"><span className="h-[2px] w-3 bg-danger" /><span className="text-[10.5px] text-muted-foreground">Hoje</span></span>
      </div>
    </div>
  );
}

/* ─── Kanban View ──────────────────────────────────────── */
function KanbanView({ items, plataforma, onSelect }: { items: Reserva[]; plataforma: string; onSelect: (r: Reserva) => void }) {
  const base = items.filter((r) => r.status !== "cancelada" && (plataforma === "Todas" || r.plataforma === plataforma));
  const [kanbanItems, setKanbanItems] = useState<Reserva[]>(base);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);

  // Sync when base changes
  useEffect(() => { setKanbanItems(base); }, [items.length, plataforma]);

  function handleDragStart(e: React.DragEvent, id: string) { setDragId(id); e.dataTransfer.effectAllowed = "move"; }
  function handleDragOver(e: React.DragEvent, col: string) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; setOverCol(col); }
  async function handleDrop(e: React.DragEvent, col: string) {
    e.preventDefault();
    if (!dragId) return;
    const previous = kanbanItems.find((r) => r.id === dragId);
    if (!previous || previous.status === col) { setDragId(null); setOverCol(null); return; }
    // Optimistic update
    setKanbanItems((prev) => prev.map((r) => r.id === dragId ? { ...r, status: col } : r));
    setDragId(null); setOverCol(null);
    try {
      const res = await fetch(`/api/reservas/${previous.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: col }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      console.error("[Kanban] Failed to persist status change:", err);
      // Rollback
      setKanbanItems((prev) => prev.map((r) => r.id === previous.id ? { ...r, status: previous.status } : r));
    }
  }
  function handleDragEnd() { setDragId(null); setOverCol(null); }

  return (
    <div className="grid grid-cols-4 gap-3 items-start">
      {KANBAN_COLS.map((col) => {
        const colItems = kanbanItems.filter((r) => r.status === col.key);
        const total    = colItems.reduce((a, r) => a + r.valor, 0);
        const isOver   = overCol === col.key && dragId !== null;
        return (
          <div key={col.key} onDragOver={(e) => handleDragOver(e, col.key)} onDrop={(e) => handleDrop(e, col.key)} onDragLeave={() => setOverCol(null)}
            className={cn("rounded-xl border transition-all", isOver ? "border-foreground/30 bg-muted/60 scale-[1.01]" : "border-border bg-muted/20")}>
            <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
              <div className="flex items-center gap-2">
                <span className={cn("h-2 w-2 rounded-full shrink-0", col.accent)} />
                <span className="text-[12px] font-semibold text-foreground">{col.label}</span>
                <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-muted px-1 text-[10px] font-semibold text-muted-foreground">{colItems.length}</span>
              </div>
              {colItems.length > 0 && <span className="text-[10.5px] text-muted-foreground tabular-nums">{fmt(total)}</span>}
            </div>
            <div className="p-2 space-y-2 min-h-[100px]">
              {colItems.map((r) => {
                const noites = diffDays(r.checkin, r.checkout);
                const pg = pagamentoCfg[r.pagamento];
                const pct = r.tarefasTotal > 0 ? Math.round((r.tarefasFeitas / r.tarefasTotal) * 100) : 0;
                const isDragging = dragId === r.id;
                return (
                  <div key={r.id} draggable onDragStart={(e) => handleDragStart(e, r.id)} onDragEnd={handleDragEnd} onClick={() => onSelect(r)}
                    className={cn("bg-background rounded-lg border border-border p-3 cursor-grab active:cursor-grabbing hover:shadow-sm hover:border-foreground/15 transition-all select-none", isDragging && "opacity-40 scale-95 shadow-none")}>
                    <div className="flex items-start justify-between gap-1.5 mb-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-[10px] font-semibold text-muted-foreground shrink-0">{initials(r.hospede)}</div>
                        <p className="text-[12.5px] font-semibold text-foreground truncate leading-tight">{r.hospede.split(" ")[0]}{" "}<span className="text-muted-foreground font-normal">{r.hospede.split(" ").slice(-1)[0]}</span></p>
                      </div>
                      <Badge variant="outline" className={cn("text-[9px] font-semibold shrink-0", plataformaCfg[r.plataforma])}>{r.plataforma}</Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground mb-2 truncate">{r.imovel}</p>
                    <div className="flex items-center gap-1 mb-2.5">
                      <span className="text-[10.5px] text-muted-foreground/70">{fmtDate(r.checkin)}</span>
                      <span className="text-[9.5px] text-muted-foreground/40">→</span>
                      <span className="text-[10.5px] text-muted-foreground/70">{fmtDate(r.checkout)}</span>
                      <span className="text-[9.5px] text-muted-foreground/40 ml-0.5">· {noites}n</span>
                    </div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[13px] font-bold text-foreground">{fmt(r.valor)}</span>
                      <Badge variant="outline" className={cn("text-[9px] font-medium", pg?.className)}>{pg?.label}</Badge>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="flex-1 h-[3px] rounded-full bg-muted overflow-hidden"><div className="h-full rounded-full bg-highlight transition-all" style={{ width: `${pct}%` }} /></div>
                      <span className="text-[9.5px] text-muted-foreground/60 shrink-0 tabular-nums">{r.tarefasFeitas}/{r.tarefasTotal}</span>
                    </div>
                  </div>
                );
              })}
              {colItems.length === 0 && (
                <div className={cn("flex items-center justify-center h-16 rounded-lg border border-dashed transition-colors", isOver ? "border-foreground/20 bg-muted/40" : "border-border/40")}>
                  <p className="text-[11px] text-muted-foreground/40">{isOver ? "Soltar aqui" : "Sem reservas"}</p>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Page ─────────────────────────────────────────────── */
export default function ReservasPage() {
  const [view,             setView]            = useState<"list" | "kanban" | "calendar">("list");
  const [plataformaFilter, setPlataformaFilter] = useState("Todas");
  const now = new Date();
  const [calYear,   setCalYear]  = useState(now.getFullYear());
  const [calMonth,  setCalMonth] = useState(now.getMonth());
  const [selected,  setSelected] = useState<Reserva | null>(null);

  const [rawReservas, setRawReservas] = useState<ReservaRow[]>([]);
  const [imoveis,     setImoveis]     = useState<ImoveiRow[]>([]);
  const [tarefas,     setTarefas]     = useState<TarefaRow[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string | null>(null);

  function loadData() {
    setLoading(true);
    Promise.all([fetchReservas(), fetchImoveis(), fetchTarefas()])
      .then(([res, ims, tar]) => { setRawReservas(res); setImoveis(ims); setTarefas(tar); })
      .catch((err: any) => setError(err?.message ?? "Erro ao carregar reservas"))
      .finally(() => setLoading(false));
  }

  useEffect(() => { loadData(); }, []);

  // Enrich reservas with task counts
  const reservas: Reserva[] = useMemo(() => rawReservas.map((r) => {
    const rt = tarefas.filter((t) => t.reservaId === r.id);
    return {
      ...r,
      tarefasTotal:  rt.length || 0,
      tarefasFeitas: rt.filter((t) => t.status === "feita").length,
    };
  }), [rawReservas, tarefas]);

  const filtered = reservas
    .filter((r) => plataformaFilter === "Todas" || r.plataforma === plataformaFilter)
    .sort((a, b) => GROUP_ORDER.indexOf(a.status) - GROUP_ORDER.indexOf(b.status) || a.checkin.localeCompare(b.checkin));

  const mesLabel = new Date(calYear, calMonth, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const todayStr = today();
  const totalMes    = reservas.filter((r) => r.status !== "cancelada" && r.checkin.startsWith(todayStr.slice(0, 7))).reduce((a, r) => a + r.valor, 0);
  const ativas      = reservas.filter((r) => r.status === "em_andamento").length;
  const confirmadas = reservas.filter((r) => r.status === "confirmada").length;

  const selectedImovel = selected ? imoveis.find((i) => i.id === selected.imovelId) : undefined;

  if (loading) {
    return (
      <div className="flex flex-col flex-1">
        <PageHeader breadcrumb="Admin" title="Reservas" description="Gestão e acompanhamento de todas as reservas" />
        <div className="flex-1 flex items-center justify-center"><div className="text-sm text-muted-foreground">Carregando...</div></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col flex-1">
        <PageHeader breadcrumb="Admin" title="Reservas" description="Gestão e acompanhamento de todas as reservas" />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-2">
            <p className="text-[13px] text-destructive font-medium">Erro ao carregar dados</p>
            <p className="text-[12px] text-muted-foreground">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        breadcrumb="Admin"
        title="Reservas"
        description="Gestão e acompanhamento de todas as reservas"
        actions={<NovaReservaDialog imoveis={imoveis} onSuccess={loadData} />}
      />

      {selected && <ReservaDetail reserva={selected} imovelData={selectedImovel} imoveis={imoveis} onClose={() => setSelected(null)} onUpdate={loadData} />}

      <main className="flex-1 overflow-auto p-6 space-y-4">
        {/* Summary bar */}
        <div className="grid grid-cols-4 divide-x divide-border rounded-lg border border-border bg-card">
          {[
            { label: "Total de Reservas", value: String(reservas.length) },
            { label: "Em Andamento",      value: String(ativas) },
            { label: "Confirmadas",       value: String(confirmadas) },
            { label: "Receita do Mês",    value: fmt(totalMes) },
          ].map((s) => (
            <div key={s.label} className="flex flex-col px-4 py-3">
              <span className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-1">{s.label}</span>
              <span className="text-[15px] font-semibold text-foreground">{s.value}</span>
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex rounded-md border border-border overflow-hidden shrink-0">
            <button onClick={() => setView("list")} className={cn("flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium transition-colors", view === "list" ? "bg-foreground text-background" : "bg-background text-muted-foreground hover:bg-muted")}>
              <List className="h-3.5 w-3.5" /> Lista
            </button>
            <button onClick={() => setView("kanban")} className={cn("flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium transition-colors border-l border-border", view === "kanban" ? "bg-foreground text-background" : "bg-background text-muted-foreground hover:bg-muted")}>
              <Columns3 className="h-3.5 w-3.5" /> Kanban
            </button>
            <button onClick={() => setView("calendar")} className={cn("flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium transition-colors border-l border-border", view === "calendar" ? "bg-foreground text-background" : "bg-background text-muted-foreground hover:bg-muted")}>
              <CalendarDays className="h-3.5 w-3.5" /> Calendário
            </button>
          </div>

          {view !== "calendar" && (
            <div className="relative">
              <select value={plataformaFilter} onChange={(e) => setPlataformaFilter(e.target.value)}
                className="appearance-none cursor-pointer rounded-md border border-border bg-background pl-3 pr-7 py-1.5 text-[12px] font-medium text-foreground hover:bg-muted transition-colors focus:outline-none">
                <option value="Todas">Todas plataformas</option>
                <option value="Airbnb">Airbnb</option>
                <option value="Booking">Booking</option>
                <option value="Direto">Direto</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            </div>
          )}

          {view === "calendar" && (
            <div className="flex items-center gap-2">
              <button onClick={() => { if (calMonth === 0) { setCalMonth(11); setCalYear(y => y - 1); } else setCalMonth(m => m - 1); }}
                className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4" /></button>
              <span className="text-[13px] font-semibold text-foreground capitalize w-40 text-center">{mesLabel}</span>
              <button onClick={() => { if (calMonth === 11) { setCalMonth(0); setCalYear(y => y + 1); } else setCalMonth(m => m + 1); }}
                className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"><ChevronRight className="h-4 w-4" /></button>
            </div>
          )}

          {view === "list" && <span className="ml-auto text-[12px] text-muted-foreground">{filtered.length} reserva{filtered.length !== 1 ? "s" : ""}</span>}
        </div>

        {/* Content */}
        {view === "list"     && <ListView items={filtered} grouped onSelect={setSelected} />}
        {view === "kanban"   && <KanbanView items={reservas} plataforma={plataformaFilter} onSelect={setSelected} />}
        {view === "calendar" && <CalendarView year={calYear} month={calMonth} reservas={reservas} imoveis={imoveis} />}
      </main>
    </div>
  );
}
