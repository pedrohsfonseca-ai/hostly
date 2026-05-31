"use client";

import { useState, useMemo, useEffect } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  FileText, FileCheck2, File, Download, Building2,
  ChevronDown, Clock, CheckCircle2, AlertCircle, DollarSign,
  FolderOpen,
} from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { getMesOptions, mesLabel, proximoMesLabel } from "@/lib/owner-data";
import {
  fetchProprietarios, fetchRepassesMensais, fetchImoveis, fetchDocumentos,
  type ProprietarioRow, type RepasseRow, type ImoveiRow, type DocumentoRow,
} from "@/lib/queries";
import { cn } from "@/lib/utils";

/* ─── Helpers ───────────────────────────────────────────────── */
function fmt(v: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency", currency: "BRL", minimumFractionDigits: 0,
  }).format(v);
}

function fmtBytes(bytes: number | null) {
  if (!bytes) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fmtDataCurta(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

/* ─── Config tipos ──────────────────────────────────────────── */
const TIPO_CONFIG = {
  contrato:     { label: "Contrato",     Icon: FileCheck2, className: "bg-blue-100 text-blue-700" },
  comprovante:  { label: "Comprovante",  Icon: FileCheck2, className: "bg-emerald-100 text-emerald-700" },
  outro:        { label: "Documento",    Icon: File,       className: "bg-muted text-muted-foreground" },
} as const;

const STATUS_CONFIG = {
  pago:     { label: "Pago",     Icon: CheckCircle2, className: "bg-emerald-100 text-emerald-700" },
  pendente: { label: "Pendente", Icon: Clock,        className: "bg-amber-100 text-amber-700" },
  atrasado: { label: "Atrasado", Icon: AlertCircle,  className: "bg-red-100 text-red-700" },
};

/* ─── Tab "Documentos" ──────────────────────────────────────── */
function TabDocumentos({ docs }: { docs: DocumentoRow[] }) {
  const [filtroTipo, setFiltroTipo] = useState<string>("todos");

  const filtrados = useMemo(
    () => filtroTipo === "todos" ? docs : docs.filter((d) => d.tipo === filtroTipo),
    [docs, filtroTipo]
  );

  if (docs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-muted">
          <FolderOpen className="h-7 w-7 text-muted-foreground/50" />
        </div>
        <p className="text-sm font-medium text-foreground">Nenhum documento disponível</p>
        <p className="text-xs text-muted-foreground max-w-xs leading-relaxed">
          Contratos, comprovantes e outros documentos enviados pela gestora aparecerão aqui.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filtro de tipo */}
      <div className="flex gap-2 flex-wrap">
        {[
          { key: "todos",      label: "Todos" },
          { key: "contrato",   label: "Contratos" },
          { key: "comprovante",label: "Comprovantes" },
          { key: "outro",      label: "Outros" },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFiltroTipo(f.key)}
            className={cn(
              "rounded-full px-3 py-1 text-[12px] font-medium transition-colors border",
              filtroTipo === f.key
                ? "bg-foreground text-background border-foreground"
                : "bg-background text-muted-foreground border-border hover:border-foreground/30 hover:text-foreground"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtrados.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">
          Nenhum documento deste tipo.
        </p>
      ) : (
        <div className="space-y-2">
          {filtrados.map((doc) => {
            const cfg = TIPO_CONFIG[doc.tipo] ?? TIPO_CONFIG.outro;
            const tamanho = fmtBytes(doc.tamanhoBytes);

            return (
              <div
                key={doc.id}
                className="flex items-center gap-4 rounded-xl border border-border bg-background px-4 py-3.5 hover:bg-muted/30 transition-colors"
              >
                {/* Ícone */}
                <div className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                  doc.tipo === "contrato"    && "bg-blue-50",
                  doc.tipo === "comprovante" && "bg-emerald-50",
                  doc.tipo === "outro"       && "bg-muted",
                )}>
                  <FileText className={cn(
                    "h-5 w-5",
                    doc.tipo === "contrato"    && "text-blue-600",
                    doc.tipo === "comprovante" && "text-emerald-600",
                    doc.tipo === "outro"       && "text-muted-foreground",
                  )} />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-[13px] font-medium text-foreground truncate">{doc.nome}</p>
                    <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0", cfg.className)}>
                      {cfg.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 text-[11px] text-muted-foreground flex-wrap">
                    {doc.imovelNome && (
                      <>
                        <div className="flex items-center gap-1">
                          <Building2 className="h-3 w-3" />
                          <span>{doc.imovelNome}</span>
                        </div>
                        <span className="text-border">·</span>
                      </>
                    )}
                    <span>{fmtDataCurta(doc.createdAt)}</span>
                    {tamanho && (
                      <>
                        <span className="text-border">·</span>
                        <span>{tamanho}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Download */}
                {doc.arquivoUrl && (
                  <a
                    href={doc.arquivoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 shrink-0 rounded-md border border-border bg-background px-3 py-1.5 text-[12px] font-medium text-foreground hover:bg-muted/50 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Baixar
                  </a>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─── Tab "Extratos" ────────────────────────────────────────── */
function TabExtratos({
  repasses, imoveis, owner,
}: {
  repasses: RepasseRow[];
  imoveis: ImoveiRow[];
  owner: ProprietarioRow;
}) {
  const mesOptions = getMesOptions();

  const statements = useMemo(() => {
    return mesOptions.map((opt) => {
      const monthRepasses = repasses.filter(
        (r) => owner.imoveisIds.includes(r.imovelId) && r.mes === opt.value
      );
      const receitaTotal     = monthRepasses.reduce((s, r) => s + r.receitaBruta, 0);
      const repasseTotal     = monthRepasses.reduce((s, r) => s + r.repasse, 0);
      const despesasTotal    = monthRepasses.reduce((s, r) => s + r.despesasImovel + r.despesasFixas, 0);
      const taxaGestoraTotal = monthRepasses.reduce((s, r) => s + r.taxaGestora, 0);

      const statusCounts = { pago: 0, pendente: 0, atrasado: 0 };
      for (const r of monthRepasses) statusCounts[r.repasseStatus] = (statusCounts[r.repasseStatus] ?? 0) + 1;
      const status: "pago" | "pendente" | "atrasado" =
        statusCounts.atrasado > 0 ? "atrasado"
        : monthRepasses.length > 0 && statusCounts.pago === monthRepasses.length ? "pago"
        : "pendente";

      const imovelBreakdown = monthRepasses.map((r) => ({
        id: r.imovelId,
        nome: imoveis.find((i) => i.id === r.imovelId)?.nome ?? r.imovel,
        receitaBruta: r.receitaBruta,
        despesasImovel: r.despesasImovel,
        despesasFixas: r.despesasFixas,
        taxaGestora: r.taxaGestora,
        repasse: r.repasse,
        noitesOcupadas: r.noitesOcupadas,
        ocupacao: r.ocupacao,
        adr: r.adr,
      }));

      return {
        mesKey: opt.value, mesLabel: opt.label,
        dataDeposito: `10 de ${proximoMesLabel(opt.value)}`,
        receitaTotal, repasseTotal, despesasTotal, taxaGestoraTotal,
        status, hasData: monthRepasses.length > 0, imovelBreakdown,
      };
    });
  }, [repasses, imoveis, owner, mesOptions]);

  const statementsWithData = statements.filter((s) => s.hasData);

  const [expandedMes, setExpandedMes] = useState<string | null>(null);
  useEffect(() => {
    const first = statementsWithData[0]?.mesKey ?? null;
    if (first && expandedMes === null) setExpandedMes(first);
  }, [statementsWithData.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (statementsWithData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
          <DollarSign className="h-6 w-6 text-muted-foreground" />
        </div>
        <p className="text-sm font-medium text-foreground">Sem extratos disponíveis</p>
        <p className="text-xs text-muted-foreground max-w-xs">
          Os extratos aparecem aqui após o fecho mensal de cada imóvel.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {statementsWithData.map((stmt) => {
        const cfg = STATUS_CONFIG[stmt.status];
        const StatusIcon = cfg.Icon;
        const isExpanded = expandedMes === stmt.mesKey;

        return (
          <Card key={stmt.mesKey} className="border-border shadow-none overflow-hidden">
            <button className="w-full text-left" onClick={() => setExpandedMes(isExpanded ? null : stmt.mesKey)}>
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-foreground capitalize">{mesLabel(stmt.mesKey)}</p>
                      <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold", cfg.className)}>
                        <StatusIcon className="h-3 w-3" />
                        {cfg.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">Depósito previsto: {stmt.dataDeposito}</p>
                  </div>
                  <div className="hidden sm:flex items-center gap-6 text-xs shrink-0">
                    <div className="text-center">
                      <p className="text-muted-foreground">Receita</p>
                      <p className="font-semibold text-foreground">{fmt(stmt.receitaTotal)}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-muted-foreground">Repasse</p>
                      <p className="font-semibold text-emerald-600">{fmt(stmt.repasseTotal)}</p>
                    </div>
                  </div>
                  <div className="sm:hidden text-right shrink-0">
                    <p className="text-sm font-semibold text-emerald-600">{fmt(stmt.repasseTotal)}</p>
                    <p className="text-[11px] text-muted-foreground">repasse</p>
                  </div>
                  <ChevronDown className={cn("h-4 w-4 text-muted-foreground shrink-0 transition-transform", isExpanded && "rotate-180")} />
                </div>
              </CardContent>
            </button>

            {isExpanded && (
              <div className="border-t border-border">
                <div className="p-4 space-y-4">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      { label: "Receita Bruta",   value: fmt(stmt.receitaTotal),                          color: "text-foreground" },
                      { label: "Despesas",         value: fmt(stmt.despesasTotal + stmt.taxaGestoraTotal), color: "text-muted-foreground" },
                      { label: "Taxa Gestora",     value: fmt(stmt.taxaGestoraTotal),                     color: "text-muted-foreground" },
                      { label: "Repasse",          value: fmt(stmt.repasseTotal),                         color: "text-emerald-600 font-bold" },
                    ].map(({ label, value, color }) => (
                      <div key={label} className="rounded-lg bg-muted/50 p-3 text-center">
                        <p className="text-[10px] text-muted-foreground">{label}</p>
                        <p className={cn("text-sm font-semibold mt-0.5", color)}>{value}</p>
                      </div>
                    ))}
                  </div>

                  {stmt.imovelBreakdown.length > 1 && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Por Imóvel</p>
                      <div className="divide-y divide-border rounded-lg border border-border overflow-hidden">
                        {stmt.imovelBreakdown.map((prop) => (
                          <div key={prop.id} className="flex items-center gap-3 px-3 py-2.5 bg-background">
                            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-muted shrink-0">
                              <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-foreground truncate">{prop.nome}</p>
                              <p className="text-[10px] text-muted-foreground">
                                {prop.noitesOcupadas} noites · {prop.ocupacao}% ocupação · ADR {fmt(prop.adr)}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-xs font-semibold text-foreground">{fmt(prop.receitaBruta)}</p>
                              <p className="text-[10px] text-emerald-600 font-medium">{fmt(prop.repasse)} repasse</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <Separator />
                    {[
                      { label: "Receita Bruta",              valor: stmt.receitaTotal,           tipo: "receita" as const },
                      { label: "(-) Despesas do Imóvel",     valor: -stmt.despesasTotal,          tipo: "despesa" as const },
                      { label: "(-) Taxa Gestora",           valor: -stmt.taxaGestoraTotal,       tipo: "despesa" as const },
                      { label: "(=) Repasse ao Proprietário",valor: stmt.repasseTotal,            tipo: "repasse" as const },
                    ].map((linha, idx) => (
                      <div key={idx} className={cn(
                        "flex justify-between px-3 py-1.5 rounded-md text-xs",
                        linha.tipo === "repasse" && "bg-emerald-500/6 border border-emerald-500/15 font-semibold text-emerald-700"
                      )}>
                        <span className={cn(
                          linha.tipo === "receita" && "font-medium text-foreground",
                          linha.tipo === "despesa" && "text-muted-foreground",
                        )}>{linha.label}</span>
                        <span className={cn(
                          "font-semibold tabular-nums",
                          linha.valor > 0 ? "text-foreground" : "text-muted-foreground",
                          linha.tipo === "repasse" && "text-emerald-700",
                        )}>{fmt(Math.abs(linha.valor))}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}

/* ─── Page ──────────────────────────────────────────────────── */
type Tab = "documentos" | "extratos";

export default function DocumentosPage() {
  const { currentOwner } = useAuth();
  const [tab, setTab] = useState<Tab>("documentos");

  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState<string | null>(null);
  const [proprietarios, setProprietarios] = useState<ProprietarioRow[]>([]);
  const [repasses, setRepasses]           = useState<RepasseRow[]>([]);
  const [imoveis, setImoveis]             = useState<ImoveiRow[]>([]);
  const [docs, setDocs]                   = useState<DocumentoRow[]>([]);

  const owner = useMemo(
    () => proprietarios.find((p) => p.id === currentOwner?.id) ?? currentOwner,
    [proprietarios, currentOwner]
  );

  useEffect(() => {
    if (!currentOwner?.id) return;
    Promise.all([
      fetchProprietarios(),
      fetchRepassesMensais(),
      fetchImoveis(),
      fetchDocumentos(currentOwner.id),
    ])
      .then(([props, reps, ims, d]) => {
        setProprietarios(props);
        setRepasses(reps);
        setImoveis(ims);
        setDocs(d);
      })
      .catch(() => setError("Erro ao carregar dados"))
      .finally(() => setLoading(false));
  }, [currentOwner?.id]);

  if (loading) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error || !owner) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center">
        <p className="text-sm text-destructive">{error ?? "Erro ao carregar dados"}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        title="Documentos"
        description="Contratos, extratos e documentos do seu imóvel"
      />

      <main className="flex-1 overflow-auto p-5 space-y-5">
        {/* Tabs */}
        <div className="flex gap-1 rounded-lg border border-border bg-muted/40 p-1 w-fit">
          {([
            { key: "documentos", label: "Documentos" },
            { key: "extratos",   label: "Extratos" },
          ] as { key: Tab; label: string }[]).map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "rounded-md px-4 py-1.5 text-[13px] font-medium transition-colors",
                tab === t.key
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        {tab === "documentos" && <TabDocumentos docs={docs} />}
        {tab === "extratos"   && <TabExtratos repasses={repasses} imoveis={imoveis} owner={owner} />}
      </main>
    </div>
  );
}
