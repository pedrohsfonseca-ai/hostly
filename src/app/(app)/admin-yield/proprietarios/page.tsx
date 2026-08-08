"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from "recharts";
import {
  ChevronDown, TrendingUp, 
   Plus, X, Pencil, Phone, Mail, Percent, CreditCard,
  FileText, Trash2, Download, Upload, FolderOpen, AlertTriangle,
} from "lucide-react";
import {
  fetchProprietarios, fetchImoveis, fetchRepassesMensais, fetchReservas,
  fetchDocumentos, fetchDespesasByImoveis, insertDocumento, deleteDocumento,
  createProprietario, updateProprietario,
  fetchProprietarioTarefaTemplates, insertTarefa,
  getLastNMonths, today,
  type ProprietarioRow, type ReservaRow, type RepasseRow, type ImoveiRow,
  type DocumentoRow, type DespesaOwnerRow,
} from "@/lib/queries";
import {
  computeOwnerKPIs, computeOwnerDRE, computeOwnerPropertyBreakdown,
  computeOwnerNextRepasse, computeOwnerUpcomingReservations,
  computeOwnerHistory, computeMonthDelta, mesLabel as ownerMesLabel,
} from "@/lib/owner-data";
import { RelatorioPrintView } from "@/components/relatorio/relatorio-print-view";

const RelatorioDownloadButton = dynamic(
  () => import("@/components/relatorio/relatorio-download-button"),
  { ssr: false, loading: () => (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/50 px-3 py-1.5 text-[12px] font-medium text-primary-foreground cursor-not-allowed">
      A preparar…
    </span>
  )}
);
import { supabase } from "@/lib/supabase";
import { Stat, StatGrid } from "@/components/ui/stat";
import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/ui/loader";
import { cn } from "@/lib/utils";
import { fmt } from "@/lib/format-utils";

/* ─── helpers ─────────────────────────────────────────────── */
function fmtAxis(v: number) {
  if (v >= 1000) return `${(v / 1000).toFixed(0)}k`;
  return String(v);
}

function getMesOptions() {
  return getLastNMonths(6)
    .map((m) => ({ value: m.key, label: mesLabel(m.key) }))
    .reverse();
}

function mesLabel(key: string) {
  const [year, month] = key.split("-").map(Number);
  const d = new Date(year, month - 1, 1);
  return d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
}

function proximoMesLabel(key: string) {
  const [year, month] = key.split("-").map(Number);
  const d = new Date(year, month, 1);
  return d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
}

/* ─── Constants ───────────────────────────────────────────── */
const IMOVEL_COLORS = [
  "var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)",
];

/* ─── Calendar helpers ────────────────────────────────────── */
function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}
function getFirstDayOfWeek(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

/* ─── Inline Dropdown ─────────────────────────────────────── */
interface DropdownOption { value: string; label: string; }
function Dropdown({
  options, value, onChange, renderSelected, className,
}: {
  options: DropdownOption[];
  value: string;
  onChange: (v: string) => void;
  renderSelected?: (opt: DropdownOption) => React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value) ?? options[0];
  if (!selected) return null;
  return (
    <div className={cn("relative", className)}>
      <button
        onClick={() => setOpen((p) => !p)}
        className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-accent transition-colors"
      >
        {renderSelected ? renderSelected(selected) : selected.label}
        <ChevronDown className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full z-20 mt-1 min-w-[200px] rounded-lg border border-border bg-popover shadow-lg py-1">
            {options.map((opt) => (
              <button
                key={opt.value}
                onClick={() => { onChange(opt.value); setOpen(false); }}
                className={cn(
                  "w-full px-3 py-2 text-left text-sm transition-colors hover:bg-accent",
                  opt.value === value && "bg-accent/60 font-medium"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ─── KPI Card ────────────────────────────────────────────── */
/**
 * Era o exemplar mais puro do clichê: label pequeno, número 2xl bold e o
 * ícone dentro de um quadrado colorido de 36px. E a página inteira usava
 * uma escala tipográfica própria (text-sm para títulos de seção, menor
 * que os valores) — invertendo a hierarquia.
 */
function KpiCard({ label, value, sub, highlight }: {
  label: string; value: string; sub?: string;
  icon?: React.ElementType; highlight?: boolean;
}) {
  return (
    <Stat
      label={label}
      value={value}
      size="sm"
      emphasis={highlight ? "inverted" : "default"}
      footer={sub ? <span className="text-xs text-muted-foreground">{sub}</span> : undefined}
    />
  );
}

/* ─── Bar Tooltip ─────────────────────────────────────────── */
const BarTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2.5 shadow-md text-xs">
      <p className="font-semibold text-foreground mb-1.5">{label}</p>
      {payload.map((e: any) => (
        <div key={e.dataKey} className="flex items-center gap-2">
          <div className="h-1.5 w-1.5 rounded-full shrink-0" style={{ background: e.fill }} />
          <span className="text-muted-foreground">{e.name}:</span>
          <span className="font-medium text-foreground">{fmt(e.value)}</span>
        </div>
      ))}
    </div>
  );
};

/* ─── Proprietário Form Modal ─────────────────────────────── */
interface PropForm {
  nome: string;
  email: string;
  telefone: string;
  taxa_gestora: string;
  conta_bancaria: string;
}

const EMPTY_FORM: PropForm = {
  nome: "", email: "", telefone: "", taxa_gestora: "20", conta_bancaria: "",
};

function ProprietarioModal({
  open, onClose, onSaved,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  editing: ProprietarioRow | null;
}) {
  const [form, setForm] = useState<PropForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [convidando, setConvidando] = useState(false);
  const [convite, setConvite] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  async function enviarConvite() {
    if (!editing) return;
    setConvidando(true);
    setConvite(null);
    try {
      const res = await fetch("/api/admin/convidar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proprietarioId: editing.id, email: form.email.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Falha ao enviar convite.");
      setConvite({
        tipo: "ok",
        texto: json.reenviado
          ? "Já existia conta — enviámos um link para redefinir a senha."
          : "Convite enviado. O proprietário recebe um email para criar a senha.",
      });
    } catch (err) {
      setConvite({ tipo: "erro", texto: err instanceof Error ? err.message : "Falha ao enviar convite." });
    } finally {
      setConvidando(false);
    }
  }

  useEffect(() => {
    if (editing) {
      setForm({
        nome: editing.nome,
        email: editing.email,
        telefone: editing.telefone ?? "",
        taxa_gestora: String(editing.taxaGestora),
        conta_bancaria: editing.contaBancaria ?? "",
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setError("");
    setConvite(null);
  }, [editing, open]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.nome.trim() || !form.email.trim()) {
      setError("Nome e email são obrigatórios.");
      return;
    }
    const taxa = parseFloat(form.taxa_gestora);
    if (isNaN(taxa) || taxa < 0 || taxa > 100) {
      setError("Taxa gestora deve ser entre 0 e 100.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        nome: form.nome.trim(),
        email: form.email.trim(),
        telefone: form.telefone.trim() || undefined,
        taxa_gestora: taxa,
        conta_bancaria: form.conta_bancaria.trim() || undefined,
      };
      if (editing) {
        await updateProprietario(editing.id, payload);
      } else {
        const newId = await createProprietario(payload);
        // Apply onboarding templates for new owner
        const templates = await fetchProprietarioTarefaTemplates();
        const activeTemplates = templates.filter((t) => t.ativo);
        await Promise.all(activeTemplates.map((t) =>
          insertTarefa({
            nome: t.nome,
            responsavel: t.responsavel || "",
            data: new Date().toISOString().split("T")[0],
            categoria: "gestao",
            proprietario_id: newId,
            imovel_id: null,
          })
        ));
      }
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err?.message ?? "Erro ao salvar. Verifique se o email já existe.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-foreground/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-xl bg-background border border-border shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-base font-semibold text-foreground">
            {editing ? "Editar Proprietário" : "Novo Proprietário"}
          </h2>
          <button onClick={onClose} className="rounded-md p-1.5 hover:bg-accent transition-colors">
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>
        {/* Form */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {/* Nome */}
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Nome completo *</label>
            <input
              value={form.nome}
              onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
              placeholder="Ex: João Silva"
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          {/* Email */}
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Email *</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="joao@email.com"
                className="w-full rounded-lg border border-border bg-background pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
          {/* Telefone */}
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Telefone</label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                value={form.telefone}
                onChange={(e) => setForm((f) => ({ ...f, telefone: e.target.value }))}
                placeholder="(83) 99999-9999"
                className="w-full rounded-lg border border-border bg-background pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
          {/* Taxa Gestora + Conta Bancária */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Taxa Gestora *</label>
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.5}
                  value={form.taxa_gestora}
                  onChange={(e) => setForm((f) => ({ ...f, taxa_gestora: e.target.value }))}
                  className="w-full rounded-lg border border-border bg-background pl-3 pr-8 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <Percent className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Conta Bancária</label>
              <div className="relative">
                <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  value={form.conta_bancaria}
                  onChange={(e) => setForm((f) => ({ ...f, conta_bancaria: e.target.value }))}
                  placeholder="Banco ....1234"
                  className="w-full rounded-lg border border-border bg-background pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
          </div>

          {/* Acesso ao painel.
              A gestora NÃO define a senha: envia um convite e o proprietário
              cria a dele. Uma senha inventada aqui teria de viajar por
              WhatsApp para chegar ao dono — deixando de ser secreta. */}
          <div className="rounded-lg border border-border bg-muted/30 p-4">
            <p className="mb-1 text-xs font-medium text-muted-foreground">Acesso ao painel</p>
            {editing ? (
              <>
                <p className="text-[13px] text-foreground">
                  Envie um convite para {form.email || "este proprietário"} criar a própria senha.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2.5"
                  disabled={convidando}
                  onClick={enviarConvite}
                >
                  {convidando ? "Enviando…" : "Enviar convite de acesso"}
                </Button>
                {convite && (
                  <p className={cn("mt-2 text-xs font-medium",
                    convite.tipo === "erro" ? "text-danger" : "text-success")}>
                    {convite.texto}
                  </p>
                )}
              </>
            ) : (
              <p className="text-[13px] text-muted-foreground">
                Depois de salvar, você poderá enviar o convite de acesso — o
                proprietário define a própria senha por email.
              </p>
            )}
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-accent transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-lg bg-foreground px-4 py-2.5 text-sm font-medium text-background hover:opacity-80 transition-opacity disabled:opacity-50"
            >
              {saving ? "Salvando..." : editing ? "Salvar alterações" : "Adicionar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── Main Page ───────────────────────────────────────────── */
export default function ProprietariosPage() {
  const MES_OPTIONS = useMemo(() => getMesOptions(), []);
  const currMes = useMemo(() => MES_OPTIONS[0]?.value ?? "", [MES_OPTIONS]);

  const [selectedPropId, setSelectedPropId] = useState<string>("");
  const [selectedMes, setSelectedMes] = useState(currMes);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProprietarioRow | null>(null);
  const [showRelatorio, setShowRelatorio] = useState(false);

  // Data
  const [proprietarios, setProprietarios] = useState<ProprietarioRow[]>([]);
  const [imoveis, setImoveis] = useState<ImoveiRow[]>([]);
  const [repasses, setRepasses] = useState<RepasseRow[]>([]);
  const [reservas, setReservas] = useState<ReservaRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Despesas (para PDF)
  const [despesas, setDespesas] = useState<DespesaOwnerRow[]>([]);

  // Documentos
  const [docs, setDocs]                     = useState<DocumentoRow[]>([]);
  const [uploadOpen, setUploadOpen]         = useState(false);
  const [uploadFile, setUploadFile]         = useState<File | null>(null);
  const [uploadNome, setUploadNome]         = useState("");
  const [uploadTipo, setUploadTipo]         = useState<"contrato"|"comprovante"|"outro">("contrato");
  const [uploadImovelId, setUploadImovelId] = useState("");
  const [uploading, setUploading]           = useState(false);
  const [uploadError, setUploadError]       = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [props, ims, reps, res] = await Promise.all([
        fetchProprietarios(),
        fetchImoveis(),
        fetchRepassesMensais(),
        fetchReservas(),
      ]);
      setProprietarios(props);
      setImoveis(ims);
      setRepasses(reps);
      setReservas(res);
      if (!selectedPropId && props.length > 0) {
        setSelectedPropId(props[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedPropId]);

  useEffect(() => { load(); }, []);

  // Carregar documentos quando muda o proprietário
  useEffect(() => {
    if (!selectedPropId) return;
    fetchDocumentos(selectedPropId).then(setDocs).catch(() => {});
  }, [selectedPropId]);

  // Carregar despesas para o PDF quando muda proprietário ou mês
  useEffect(() => {
    const p = proprietarios.find((x) => x.id === selectedPropId);
    if (!p || p.imoveisIds.length === 0) return;
    fetchDespesasByImoveis(p.imoveisIds, selectedMes).then(setDespesas).catch(() => {});
  }, [selectedPropId, selectedMes, proprietarios]);

  async function handleUpload() {
    if (!uploadFile || !uploadNome.trim() || !selectedPropId) return;
    setUploading(true);
    setUploadError("");
    try {
      const ext  = uploadFile.name.split(".").pop() ?? "pdf";
      const path = `${selectedPropId}/${Date.now()}_${uploadNome.trim().replace(/[^a-zA-Z0-9_-]/g, "_")}.${ext}`;

      const { error: storageErr } = await supabase.storage
        .from("documentos")
        .upload(path, uploadFile, { upsert: false });

      if (storageErr) throw storageErr;

      const { data: { publicUrl } } = supabase.storage.from("documentos").getPublicUrl(path);

      await insertDocumento({
        proprietario_id: selectedPropId,
        imovel_id:       uploadImovelId || null,
        nome:            uploadNome.trim(),
        tipo:            uploadTipo,
        arquivo_url:     publicUrl,
        tamanho_bytes:   uploadFile.size,
      });

      const updated = await fetchDocumentos(selectedPropId);
      setDocs(updated);
      setUploadOpen(false);
      setUploadFile(null);
      setUploadNome("");
      setUploadTipo("contrato");
      setUploadImovelId("");
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : "Erro ao enviar ficheiro");
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteDoc(docId: string) {
    await deleteDocumento(docId);
    setDocs((prev) => prev.filter((d) => d.id !== docId));
  }

  const prop = proprietarios.find((p) => p.id === selectedPropId);

  /* KPI totals for selected month */
  const propRepasses = useMemo(() => {
    if (!prop) return [];
    return repasses.filter((r) => prop.imoveisIds.includes(r.imovelId) && r.mes === selectedMes);
  }, [prop, repasses, selectedMes]);

  const totalBruto = propRepasses.reduce((s, r) => s + r.receitaBruta, 0);
  const totalDespesas = propRepasses.reduce((s, r) => s + r.despesasImovel + r.despesasFixas, 0);
  const totalTaxa = propRepasses.reduce((s, r) => s + r.taxaGestora, 0);
  const totalRepasse = propRepasses.reduce((s, r) => s + r.repasse, 0);

  /* History: MES_OPTIONS */
  const history = useMemo(() => {
    if (!prop) return [];
    return MES_OPTIONS.map((m) => {
      const reps = repasses.filter((r) => prop.imoveisIds.includes(r.imovelId) && r.mes === m.value);
      return {
        mes: m.label.split(" ")[0],
        mesValue: m.value,
        repasse: reps.reduce((s, r) => s + r.repasse, 0),
        bruto: reps.reduce((s, r) => s + r.receitaBruta, 0),
        despesas: reps.reduce((s, r) => s + r.despesasImovel + r.despesasFixas, 0),
        taxa: reps.reduce((s, r) => s + r.taxaGestora, 0),
        ocupacao: reps.length > 0 ? Math.round(reps.reduce((s, r) => s + r.ocupacao, 0) / reps.length) : 0,
      };
    }).reverse();
  }, [prop, repasses, MES_OPTIONS]);

  /* Imóveis for this proprietário */
  const propImoveis = useMemo(() => {
    if (!prop) return [];
    return prop.imoveisIds.map((id) => imoveis.find((im) => im.id === id)).filter(Boolean) as ImoveiRow[];
  }, [prop, imoveis]);

  /* PDF data */
  const pdfKpis       = useMemo(() => prop ? computeOwnerKPIs(repasses, prop, selectedMes) : null, [repasses, prop, selectedMes]);
  const pdfDelta      = useMemo(() => prop ? computeMonthDelta(repasses, prop, selectedMes) : null, [repasses, prop, selectedMes]);
  const pdfDre        = useMemo(() => prop ? computeOwnerDRE(repasses, prop, selectedMes) : [], [repasses, prop, selectedMes]);
  const pdfProperties = useMemo(() => prop ? computeOwnerPropertyBreakdown(repasses, imoveis, prop, selectedMes) : [], [repasses, imoveis, prop, selectedMes]);
  const pdfHistory    = useMemo(() => prop ? computeOwnerHistory(repasses, prop) : [], [repasses, prop]);
  const pdfNextRepasse = useMemo(() => prop ? computeOwnerNextRepasse(repasses, prop, selectedMes) : null, [repasses, prop, selectedMes]);
  const pdfUpcoming   = useMemo(() => prop ? computeOwnerUpcomingReservations(reservas, imoveis, prop, 8) : [], [reservas, imoveis, prop]);

  /* Calendar */
  const [year, monthIdx] = selectedMes ? selectedMes.split("-").map(Number) : [new Date().getFullYear(), new Date().getMonth() + 1];
  const todayStr = today();

  const monthReservas = useMemo(() => {
    if (!prop) return [];
    return reservas.filter((r) => {
      if (!prop.imoveisIds.includes(r.imovelId)) return false;
      const cin = new Date(r.checkin + "T12:00:00");
      const cout = new Date(r.checkout + "T12:00:00");
      const mStart = new Date(year, monthIdx - 1, 1);
      const mEnd = new Date(year, monthIdx, 0, 23, 59, 59);
      return cin <= mEnd && cout >= mStart;
    });
  }, [prop, reservas, year, monthIdx]);

  const daysInMonth = getDaysInMonth(year, monthIdx - 1);
  const firstDow = getFirstDayOfWeek(year, monthIdx - 1);

  function getDayInfo(day: number) {
    const dateStr = `${year}-${String(monthIdx).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const matches = monthReservas.filter((r) => dateStr >= r.checkin && dateStr < r.checkout);
    const checkins = monthReservas.filter((r) => r.checkin === dateStr);
    const checkouts = monthReservas.filter((r) => r.checkout === dateStr);
    return { dateStr, matches, checkins, checkouts };
  }

  const propOptions = proprietarios.map((p) => ({ value: p.id, label: p.nome }));
  const proximoMes = proximoMesLabel(selectedMes);

  if (loading) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <PageHeader breadcrumb="Gestão" title="Proprietários" description="Painel de performance e repasses" />
        <div className="flex-1 flex items-center justify-center">
          <PageLoader />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        breadcrumb="Gestão"
        title="Proprietários"
        description="Painel de performance e repasses"
        actions={
          <Button onClick={() => { setEditing(null); setModalOpen(true); }}>
            <Plus className="h-3.5 w-3.5" />
            Novo Proprietário
          </Button>
        }
      />

      <ProprietarioModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={load}
        editing={editing}
      />

      <main className="min-h-0 flex-1 overflow-auto p-6 space-y-6">

        {proprietarios.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4">
              <TrendingUp className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground mb-1">Nenhum proprietário cadastrado</p>
            <p className="text-xs text-muted-foreground mb-4">Adicione o primeiro proprietário para começar.</p>
            <button
              onClick={() => { setEditing(null); setModalOpen(true); }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-80"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar Proprietário
            </button>
          </div>
        ) : (
          <>
            {/* ── Selectors ── */}
            <div className="flex flex-wrap items-center gap-3">
              <Dropdown
                options={propOptions}
                value={selectedPropId}
                onChange={setSelectedPropId}
                renderSelected={(opt) => {
                  const p = proprietarios.find((x) => x.id === opt.value)!;
                  return (
                    <span className="flex items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-foreground text-background text-[10px] font-bold">
                        {p.avatar}
                      </span>
                      <span>{p.nome}</span>
                    </span>
                  );
                }}
              />
              <Dropdown options={MES_OPTIONS} value={selectedMes} onChange={setSelectedMes} />
              {prop && pdfKpis && (
                <button
                  onClick={() => setShowRelatorio(true)}
                  className="flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  Ver Relatório
                </button>
              )}
              {prop && pdfKpis && (
                <RelatorioDownloadButton
                  filename={`relatorio-${prop.nome.toLowerCase().replace(/\s+/g, "-")}-${selectedMes}.pdf`}
                  ownerNome={prop.nome}
                  mes={selectedMes}
                  mesLabel={ownerMesLabel(selectedMes)}
                  kpis={pdfKpis}
                  delta={pdfDelta}
                  properties={pdfProperties}
                  dre={pdfDre}
                  history={pdfHistory}
                  nextRepasse={pdfNextRepasse}
                  upcoming={pdfUpcoming}
                  despesas={despesas}
                  reservas={reservas}
                />
              )}
              {prop && (
                <span className="ml-auto flex items-center gap-2 text-xs text-muted-foreground hidden sm:flex">
                  <span>Taxa: <span className="font-semibold text-foreground">{prop.taxaGestora}%</span></span>
                  {prop.contaBancaria && <span>· {prop.contaBancaria}</span>}
                  <button
                    onClick={() => { setEditing(prop); setModalOpen(true); }}
                    className="ml-1 flex items-center gap-1 rounded-md px-2 py-1 hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                  >
                    <Pencil className="h-3 w-3" />
                    Editar
                  </button>
                </span>
              )}
            </div>

            {prop && (
              <>
                {/* ── KPIs ── */}
                <div>
                  <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Resumo do Mês — {mesLabel(selectedMes)}
                  </h2>
                  <div className="rounded-lg border border-border bg-card px-6 py-5">
                    <StatGrid cols={4}>
                      <KpiCard label="Receita Bruta" value={fmt(totalBruto)} sub={`${propImoveis.length} imóve${propImoveis.length > 1 ? "is" : "l"}`} />
                      <KpiCard label="Despesas" value={fmt(totalDespesas)} sub="limpeza + fixas" />
                      <KpiCard label="Taxa Gestora" value={fmt(totalTaxa)} sub={`${prop.taxaGestora}% sobre receita`} />
                      <KpiCard label="Repasse Líquido" value={fmt(totalRepasse)} sub={`Dia 10 de ${proximoMes}`} />
                    </StatGrid>
                  </div>
                </div>

                {/* ── Calendar + Extrato ── */}
                <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
                  {/* Calendar */}
                  <div className="xl:col-span-2">
                    <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.1em] text-muted-foreground">Calendário de Ocupação</h2>
                    <Card className="shadow-none border-border">
                      <CardContent className="p-4">
                        <div className="grid grid-cols-7 mb-1">
                          {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => (
                            <div key={d} className="text-center text-[10px] font-semibold text-muted-foreground py-1">{d}</div>
                          ))}
                        </div>
                        <div className="grid grid-cols-7 gap-0.5">
                          {Array.from({ length: firstDow }).map((_, i) => <div key={`e-${i}`} />)}
                          {Array.from({ length: daysInMonth }).map((_, i) => {
                            const day = i + 1;
                            const { dateStr, matches, checkins, checkouts } = getDayInfo(day);
                            const isToday = dateStr === todayStr;
                            const isOccupied = matches.length > 0;
                            const main = matches[0];
                            let bgClass = "", borderClass = "";
                            if (isOccupied && main) {
                              if (main.plataforma === "Airbnb") { bgClass = "bg-highlight-soft"; borderClass = "border border-highlight/40"; }
                              else if (main.plataforma === "Booking") { bgClass = "bg-info-soft"; borderClass = "border border-info/40"; }
                              else { bgClass = "bg-success-soft"; borderClass = "border border-success/30"; }
                            }
                            return (
                              <div key={day} className={cn("relative rounded-md p-1 min-h-[44px] flex flex-col", bgClass, borderClass, isToday && "ring-2 ring-foreground ring-offset-1", !isOccupied && "border border-transparent")}>
                                <span className={cn("text-[10px] font-semibold leading-none", isToday ? "text-foreground" : "text-muted-foreground")}>{day}</span>
                                {checkins.length > 0 && <span className="text-[8px] font-medium text-success leading-none mt-0.5">entrada</span>}
                                {checkouts.length > 0 && checkins.length === 0 && <span className="text-[8px] font-medium text-warning leading-none mt-0.5">saída</span>}
                                {isOccupied && main && <span className="text-[8px] font-medium text-foreground/70 leading-none truncate mt-auto">{main.hospede.split(" ")[0]}</span>}
                              </div>
                            );
                          })}
                        </div>
                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                          <div className="flex items-center gap-1.5"><div className="h-3 w-3 rounded-sm bg-highlight-soft border border-highlight/50" /><span className="text-[10px] text-muted-foreground">Airbnb</span></div>
                          <div className="flex items-center gap-1.5"><div className="h-3 w-3 rounded-sm bg-info-soft border border-info/40" /><span className="text-[10px] text-muted-foreground">Booking</span></div>
                          <div className="flex items-center gap-1.5"><div className="h-3 w-3 rounded-sm border border-border" /><span className="text-[10px] text-muted-foreground">Livre</span></div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Extrato */}
                  <div className="xl:col-span-3">
                    <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.1em] text-muted-foreground">Extrato do Mês</h2>
                    <Card className="shadow-none border-border">
                      <CardContent className="p-0">
                        <div className="divide-y divide-border">
                          {propImoveis.map((im, idx) => {
                            const rep = propRepasses.find((r) => r.imovelId === im.id);
                            if (!rep) return (
                              <div key={im.id} className="p-4 text-sm text-muted-foreground">
                                {im.nome} — sem repasse neste mês
                              </div>
                            );
                            return (
                              <div key={im.id} className="p-4">
                                <div className="flex items-center gap-3 mb-3">
                                  {im.foto ? (
                                    <img src={im.foto} alt={im.nome} className="h-8 w-12 rounded object-cover shrink-0" />
                                  ) : (
                                    <div className="h-8 w-12 rounded bg-muted shrink-0" />
                                  )}
                                  <div>
                                    <p className="text-sm font-semibold text-foreground">{im.nome}</p>
                                    <p className="text-[11px] text-muted-foreground">{im.bairro} · {im.cidade}</p>
                                  </div>
                                  <div className="ml-auto h-2 w-2 rounded-full" style={{ backgroundColor: IMOVEL_COLORS[idx % IMOVEL_COLORS.length] }} />
                                </div>
                                <div className="space-y-1.5 text-sm">
                                  <div className="flex justify-between"><span className="text-muted-foreground">Receita bruta</span><span className="font-medium text-foreground">{fmt(rep.receitaBruta)}</span></div>
                                  <div className="flex justify-between"><span className="text-muted-foreground">Taxa gestora ({prop.taxaGestora}%)</span><span className="font-medium text-destructive">− {fmt(rep.taxaGestora)}</span></div>
                                  <div className="flex justify-between"><span className="text-muted-foreground">Despesas (limpeza/manutenção)</span><span className="font-medium text-destructive">− {fmt(rep.despesasImovel)}</span></div>
                                  <div className="flex justify-between"><span className="text-muted-foreground">Despesas fixas (cond./internet)</span><span className="font-medium text-destructive">− {fmt(rep.despesasFixas)}</span></div>
                                  <div className="flex justify-between items-center pt-1.5 border-t border-border">
                                    <span className="font-semibold text-foreground">Repasse líquido</span>
                                    <span className="font-bold text-success">{fmt(rep.repasse)}</span>
                                  </div>
                                </div>
                                <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
                                  <span>{rep.noitesOcupadas} noites</span>
                                  <span>ADR {fmt(rep.adr)}</span>
                                  <span>{rep.ocupacao}% ocupação</span>
                                </div>
                                {/* Noites ocupadas acima dos dias do mês só
                                    acontece com reservas sobrepostas — o
                                    número exibido está limitado a 100% e não
                                    é de confiança. */}
                                {rep.sobreposicao && (
                                  <div className="mt-2 flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-soft px-3 py-2">
                                    <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0 text-warning" strokeWidth={1.5} />
                                    <p className="text-[11px] leading-snug text-foreground">
                                      <span className="font-semibold">Reservas sobrepostas neste mês.</span>{" "}
                                      {rep.noitesOcupadas} noites ocupadas num mês de{" "}
                                      {new Date(Number(rep.mes.slice(0, 4)), Number(rep.mes.slice(5, 7)), 0).getDate()} dias.
                                      A ocupação e a diária média deste imóvel não são confiáveis até corrigir as datas.
                                    </p>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                          {propImoveis.length === 0 && (
                            <div className="p-8 text-center text-sm text-muted-foreground">
                              Nenhum imóvel vinculado a este proprietário ainda.
                            </div>
                          )}
                          {propImoveis.length > 0 && (
                            <div className="px-4 py-3 bg-success-soft/50">
                              <div className="flex justify-between items-center">
                                <div>
                                  <p className="text-sm font-bold text-foreground">Total Repasse</p>
                                  <p className="text-[11px] text-muted-foreground mt-0.5">Previsão: dia 10 de {proximoMes}</p>
                                </div>
                                <p className="text-xl font-bold text-success">{fmt(totalRepasse)}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>

                {/* ── Histórico ── */}
                {history.length > 0 && (
                  <div>
                    <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.1em] text-muted-foreground">Histórico de Repasses</h2>
                    <Card className="shadow-none border-border mb-4">
                      <CardContent className="p-5">
                        <div className="h-52">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={history} barSize={36} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                              <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickFormatter={fmtAxis} width={40} />
                              <Tooltip content={<BarTooltip />} />
                              <Bar dataKey="repasse" name="Repasse líquido" radius={[4, 4, 0, 0]}>
                                {history.map((entry) => (
                                  <Cell key={entry.mesValue} fill={entry.mesValue === selectedMes ? "var(--color-chart-1)" : "var(--color-chart-2)"} opacity={entry.mesValue === selectedMes ? 1 : 0.55} />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="shadow-none border-border">
                      <CardContent className="p-0">
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b border-border">
                                {["Mês", "Receita Bruta", "Despesas", "Taxa Gestora", "Repasse", "Ocupação"].map((h) => (
                                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground first:text-left last:text-right [&:not(:first-child)]:text-right">{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {[...history].reverse().map((row) => (
                                <tr key={row.mesValue} className={cn("transition-colors hover:bg-accent/40", row.mesValue === selectedMes && "bg-accent/60")}>
                                  <td className="px-4 py-3 font-medium text-foreground">
                                    {row.mes}{" "}
                                    <span className="text-muted-foreground font-normal">{row.mesValue.split("-")[0].slice(2)}</span>
                                    {row.mesValue === selectedMes && <span className="ml-2 inline-flex items-center rounded-full bg-foreground/10 px-1.5 py-0.5 text-[10px] font-medium">atual</span>}
                                  </td>
                                  <td className="px-4 py-3 text-right text-foreground">{fmt(row.bruto)}</td>
                                  <td className="px-4 py-3 text-right text-destructive">− {fmt(row.despesas)}</td>
                                  <td className="px-4 py-3 text-right text-destructive">− {fmt(row.taxa)}</td>
                                  <td className="px-4 py-3 text-right font-semibold text-success">{fmt(row.repasse)}</td>
                                  <td className="px-4 py-3 text-right">
                                    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
                                      row.ocupacao >= 80 ? "bg-success-soft text-success"
                                        : row.ocupacao >= 60 ? "bg-warning-soft text-warning"
                                        : row.ocupacao > 0 ? "bg-danger-soft text-danger"
                                        : "bg-muted text-muted-foreground"
                                    )}>
                                      {row.ocupacao}%
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </>
            )}

            {/* ── Documentos ── */}
            {prop && (
              <div className="mt-2">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-muted-foreground">Documentos</h2>
                  <button
                    onClick={() => { setUploadOpen((v) => !v); setUploadError(""); }}
                    className="flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-[12px] font-medium text-foreground hover:bg-muted/50 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adicionar
                  </button>
                </div>

                {/* Upload form */}
                {uploadOpen && (
                  <Card className="shadow-none border-border mb-4">
                    <CardContent className="p-4 space-y-3">
                      <p className="text-[12px] font-semibold text-foreground">Enviar novo documento</p>

                      {/* File picker */}
                      <label className="flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border p-6 cursor-pointer hover:bg-muted/30 transition-colors">
                        <Upload className="h-5 w-5 text-muted-foreground" />
                        <span className="text-[12px] text-muted-foreground">
                          {uploadFile ? uploadFile.name : "Clique para selecionar o ficheiro"}
                        </span>
                        <input
                          type="file"
                          className="hidden"
                          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                          onChange={(e) => {
                            const f = e.target.files?.[0] ?? null;
                            setUploadFile(f);
                            if (f && !uploadNome) setUploadNome(f.name.replace(/\.[^.]+$/, ""));
                          }}
                        />
                      </label>

                      {/* Nome */}
                      <div>
                        <label className="text-[11px] font-medium text-muted-foreground mb-1 block">Nome do documento</label>
                        <input
                          type="text"
                          value={uploadNome}
                          onChange={(e) => setUploadNome(e.target.value)}
                          placeholder="Ex: Contrato de Gestão 2026"
                          className="w-full rounded-md border border-border bg-background px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-border"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {/* Tipo */}
                        <div>
                          <label className="text-[11px] font-medium text-muted-foreground mb-1 block">Tipo</label>
                          <select
                            value={uploadTipo}
                            onChange={(e) => setUploadTipo(e.target.value as "contrato"|"comprovante"|"outro")}
                            className="w-full rounded-md border border-border bg-background px-3 py-2 text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-border"
                          >
                            <option value="contrato">Contrato</option>
                            <option value="comprovante">Comprovante</option>
                            <option value="outro">Outro</option>
                          </select>
                        </div>

                        {/* Imóvel (opcional) */}
                        <div>
                          <label className="text-[11px] font-medium text-muted-foreground mb-1 block">Imóvel (opcional)</label>
                          <select
                            value={uploadImovelId}
                            onChange={(e) => setUploadImovelId(e.target.value)}
                            className="w-full rounded-md border border-border bg-background px-3 py-2 text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-border"
                          >
                            <option value="">Geral</option>
                            {(prop?.imoveisIds ?? []).map((id) => {
                              const im = imoveis.find((i) => i.id === id);
                              return im ? <option key={id} value={id}>{im.nome}</option> : null;
                            })}
                          </select>
                        </div>
                      </div>

                      {uploadError && (
                        <p className="text-[12px] text-destructive">{uploadError}</p>
                      )}

                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={handleUpload}
                          disabled={!uploadFile || !uploadNome.trim() || uploading}
                          className={cn(
                            "flex items-center gap-1.5 rounded-md px-4 py-2 text-[12px] font-medium transition-colors",
                            !uploadFile || !uploadNome.trim() || uploading
                              ? "bg-muted text-muted-foreground cursor-not-allowed"
                              : "bg-foreground text-background hover:bg-foreground/90"
                          )}
                        >
                          {uploading ? "Enviando…" : "Enviar documento"}
                        </button>
                        <button
                          onClick={() => { setUploadOpen(false); setUploadFile(null); setUploadNome(""); setUploadError(""); }}
                          className="rounded-md border border-border px-4 py-2 text-[12px] font-medium text-muted-foreground hover:text-foreground transition-colors"
                        >
                          Cancelar
                        </button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Document list */}
                {docs.length === 0 ? (
                  <Card className="shadow-none border-border">
                    <CardContent className="flex flex-col items-center justify-center py-8 gap-2">
                      <FolderOpen className="h-6 w-6 text-muted-foreground/30" />
                      <p className="text-[12px] text-muted-foreground">Nenhum documento enviado ainda</p>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="shadow-none border-border">
                    <CardContent className="p-0">
                      <div className="divide-y divide-border">
                        {docs.map((doc) => (
                          <div key={doc.id} className="flex items-center gap-3 px-4 py-3">
                            <div className={cn(
                              "flex h-8 w-8 shrink-0 items-center justify-center rounded-md",
                              doc.tipo === "contrato"    && "bg-info-soft",
                              doc.tipo === "comprovante" && "bg-success-soft",
                              doc.tipo === "outro"       && "bg-muted",
                            )}>
                              <FileText className={cn(
                                "h-4 w-4",
                                doc.tipo === "contrato"    && "text-info",
                                doc.tipo === "comprovante" && "text-success",
                                doc.tipo === "outro"       && "text-muted-foreground",
                              )} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[13px] font-medium text-foreground truncate">{doc.nome}</p>
                              <p className="text-[11px] text-muted-foreground">
                                {doc.tipo.charAt(0).toUpperCase() + doc.tipo.slice(1)}
                                {doc.imovelNome && ` · ${doc.imovelNome}`}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {doc.arquivoUrl && (
                                <a
                                  href={doc.arquivoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center justify-center h-7 w-7 rounded-md border border-border hover:bg-muted/50 transition-colors"
                                  title="Baixar"
                                >
                                  <Download className="h-3.5 w-3.5 text-muted-foreground" />
                                </a>
                              )}
                              <button
                                onClick={() => handleDeleteDoc(doc.id)}
                                className="flex items-center justify-center h-7 w-7 rounded-md border border-border hover:bg-danger-soft hover:border-danger/30 hover:text-danger transition-colors"
                                title="Remover"
                              >
                                <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* ── Overlay de relatório ── */}
      {showRelatorio && prop && pdfKpis && (
        <RelatorioPrintView
          ownerNome={prop.nome}
          mes={selectedMes}
          mesLabel={ownerMesLabel(selectedMes)}
          kpis={pdfKpis}
          delta={pdfDelta}
          properties={pdfProperties}
          dre={pdfDre}
          history={pdfHistory}
          nextRepasse={pdfNextRepasse}
          upcoming={pdfUpcoming}
          despesas={despesas}
          reservas={reservas}
          onClose={() => setShowRelatorio(false)}
        />
      )}
    </div>
  );
}
