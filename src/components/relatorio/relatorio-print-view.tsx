"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  computeOwnerKPIs,
  computeOwnerDRE,
  computeOwnerPropertyBreakdown,
  computeOwnerNextRepasse,
  computeOwnerUpcomingReservations,
  computeOwnerHistory,
  computeMonthDelta,
} from "@/lib/owner-data";
import type { DespesaOwnerRow, ReservaRow } from "@/lib/queries";
import { fmt, fmtDate } from "@/lib/format-utils";

type KPIs         = ReturnType<typeof computeOwnerKPIs>
type DRELine      = ReturnType<typeof computeOwnerDRE>[number]
type Property     = ReturnType<typeof computeOwnerPropertyBreakdown>[number]
type NextRepasse  = ReturnType<typeof computeOwnerNextRepasse>
type Upcoming     = ReturnType<typeof computeOwnerUpcomingReservations>[number]
type HistoryEntry = ReturnType<typeof computeOwnerHistory>[number]
type Delta        = ReturnType<typeof computeMonthDelta>

interface Props {
  ownerNome: string
  mes: string
  mesLabel: string
  kpis: KPIs
  delta: Delta
  properties: Property[]
  dre: DRELine[]
  history: HistoryEntry[]
  nextRepasse: NextRepasse
  upcoming: Upcoming[]
  despesas: DespesaOwnerRow[]
  reservas: ReservaRow[]
  onClose: () => void
  /**
   * O campo "Observações do mês" é edição do gestor. Quando o proprietário
   * abre a mesma peça, ela vira somente-leitura.
   */
  editable?: boolean
  observacoes?: string
}


function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-4 mt-8 first:mt-0">
      <div className="w-1 h-5 rounded-full bg-highlight shrink-0" />
      <h2 className="font-heading text-[13px] font-semibold uppercase tracking-[0.12em] text-primary">
        {children}
      </h2>
      <div className="flex-1 h-px bg-border" />
    </div>
  );
}

function KPIBox({ label, value, delta, highlight }: {
  label: string; value: string; delta?: number | null; highlight?: boolean
}) {
  return (
    <div className={cn(
      "rounded-lg p-4 flex flex-col gap-1",
      highlight ? "bg-primary text-primary-foreground" : "bg-background border border-border"
    )}>
      <span className={cn("text-[10px] font-semibold uppercase tracking-wide",
        highlight ? "text-highlight/70" : "text-muted-foreground")}>{label}</span>
      <span className={cn("text-[20px] font-bold font-heading",
        highlight ? "text-highlight" : "text-primary")}>{value}</span>
      {delta != null && (
        <span className={cn("text-[10px] font-medium",
          delta >= 0 ? (highlight ? "text-success/80 brightness-150" : "text-success") : (highlight ? "text-danger/80 brightness-150" : "text-danger"))}>
          {delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}% vs mês anterior
        </span>
      )}
    </div>
  );
}

export function RelatorioPrintView({
  ownerNome, mes, mesLabel, kpis, delta, properties, dre, history,
  nextRepasse, upcoming, despesas, reservas, onClose,
  editable = true, observacoes: observacoesProp = "",
}: Props) {
  const [observacoesEdit, setObservacoesEdit] = useState(observacoesProp);
  const observacoes = editable ? observacoesEdit : observacoesProp;
  const [mounted, setMounted] = useState(false);
  const firstName = ownerNome.split(" ")[0];

  // Montar só no cliente (portal precisa de document.body)
  useEffect(() => { setMounted(true); }, []);

  /* Platform breakdown */
  const mesReservas = reservas.filter(r =>
    properties.some(p => p.id === r.imovelId) &&
    r.checkin.startsWith(mes) &&
    r.status !== "cancelada" &&
    r.tipo !== "bloqueio"
  );
  const totalPlatReceita = mesReservas.reduce((s, r) => s + r.valor, 0);
  const platforms = ["Airbnb", "Booking", "Direto"].map(plat => {
    const res = mesReservas.filter(r => r.plataforma === plat);
    return {
      plat,
      count: res.length,
      receita: res.reduce((s, r) => s + r.valor, 0),
      pct: totalPlatReceita > 0 ? Math.round((res.reduce((s, r) => s + r.valor, 0) / totalPlatReceita) * 100) : 0,
    };
  }).filter(p => p.count > 0);

  if (!mounted) return null;

  const content = (
    <div id="relatorio-print-overlay" className="force-light fixed inset-0 z-[9999] bg-white overflow-auto [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">

      {/* ── Controls (hidden on print) ── */}
      <div className="no-print sticky top-0 z-10 flex items-center justify-between bg-primary px-6 py-3 shadow-md">
        <button
          onClick={onClose}
          className="flex items-center gap-2 text-highlight hover:text-primary-foreground transition-colors text-sm font-medium"
        >
          <X className="h-4 w-4" />
          Fechar
        </button>
        <div className="flex items-center gap-3">
          <img src="/valora-logo-dark.png" alt="Valora" className="h-5 w-auto object-contain" />
          <span className="text-primary-foreground/40">|</span>
          <span className="text-primary-foreground/70 text-sm first-letter:uppercase">{mesLabel} — {ownerNome}</span>
        </div>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 rounded-full bg-highlight px-4 py-1.5 text-primary text-sm font-semibold hover:bg-highlight/90 transition-colors"
        >
          <Printer className="h-4 w-4" />
          Imprimir / Salvar PDF
        </button>
      </div>

      {/* ── Observações (hidden on print if empty) ── */}
      {editable && (
      <div className="no-print max-w-[794px] mx-auto px-10 pt-4">
        <label className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
          Observações do mês <span className="font-normal normal-case">(opcional — aparece no final do relatório)</span>
        </label>
        <textarea
          value={observacoes}
          onChange={e => setObservacoesEdit(e.target.value)}
          placeholder="Ex: Junho foi um mês positivo, com destaque para o Apto Vista Mar. Para julho, estamos optimizando a precificação..."
          rows={2}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] text-foreground placeholder:text-text-tertiary resize-none focus:outline-none focus:ring-1 focus:ring-highlight/50"
        />
      </div>
      )}

      {/* ── Report content ── */}
      <div className="max-w-[794px] mx-auto px-10 py-8 text-foreground">

        {/* CAPA */}
        <div className="rounded-xl overflow-hidden mb-8 shadow-sm border border-border">
          <div className="bg-primary px-8 py-8">
            {/* Logo PNG bege (para fundo escuro) */}
            <img
              src="/valora-logo-dark.png"
              alt="Valora"
              className="h-7 w-auto mb-5 object-contain"
              style={{ maxWidth: 160 }}
            />
            <h1 className="font-heading text-2xl font-bold text-primary-foreground mb-1">Relatório de Gestão</h1>
            <p className="text-highlight text-sm first-letter:uppercase">{mesLabel} · Confidencial</p>
          </div>
          <div className="bg-background px-8 py-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">Preparado para</p>
              <p className="font-heading text-xl font-semibold text-primary">{ownerNome}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-muted-foreground">{properties.length} imóvel{properties.length !== 1 ? "is" : ""} sob gestão</p>
            </div>
          </div>
        </div>

        {/* CARTA */}
        <div className="mb-8 border-l-4 border-highlight pl-5">
          <p className="font-heading text-[15px] font-semibold text-primary mb-3">Prezado(a) {firstName},</p>
          <p className="text-[13px] text-primary leading-relaxed mb-2">
            Segue o relatório de gestão referente ao mês de {mesLabel}. Neste período, os seus imóveis
            geraram uma receita bruta de <strong>{fmt(kpis.receitaBruta)}</strong>, com repasse líquido
            de <strong>{fmt(kpis.repasse)}</strong> e ocupação média de <strong>{kpis.avgOccupancy}%</strong>.
          </p>
          {delta && delta.receitaDelta != null && (
            <p className="text-[13px] text-muted-foreground leading-relaxed">
              {delta.receitaDelta > 0
                ? `A receita cresceu ${delta.receitaDelta}% em relação ao mês anterior — um resultado positivo que reflecte o bom desempenho operacional do portfólio.`
                : delta.receitaDelta < 0
                ? `A receita apresentou variação de ${delta.receitaDelta}% face ao mês anterior. Continuamos a monitorar o portfólio para maximizar a rentabilidade.`
                : "O desempenho manteve-se estável em relação ao mês anterior."}
            </p>
          )}
          <p className="text-[12px] text-muted-foreground mt-3">Com os melhores cumprimentos,<br /><span className="font-semibold text-primary">Equipa Valora</span></p>
        </div>

        {/* KPIs */}
        <SectionTitle>Resumo do Período</SectionTitle>
        <div className="grid grid-cols-3 gap-3 mb-3">
          <KPIBox label="Receita Bruta" value={fmt(kpis.receitaBruta)} delta={delta?.receitaDelta} highlight />
          <KPIBox label="Repasse Líquido" value={fmt(kpis.repasse)} delta={delta?.repasseDelta} highlight />
          <KPIBox label="Ocupação Média" value={`${kpis.avgOccupancy}%`} delta={delta?.occupancyDelta} highlight />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <KPIBox label="Diária Média (ADR)" value={fmt(kpis.avgADR)} delta={delta?.adrDelta} />
          <KPIBox label="RevPAR" value={fmt(kpis.avgRevPAR)} />
          <KPIBox label="Noites Ocupadas" value={String(kpis.noitesOcupadas)} />
        </div>

        {/* IMÓVEIS */}
        <SectionTitle>Desempenho por Imóvel</SectionTitle>
        <div className="rounded-lg border border-border overflow-hidden">
          <div className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr] bg-background px-4 py-2.5 border-b border-border">
            {["Imóvel", "Receita", "Repasse", "Ocupação", "ADR", "Noites"].map((h, i) => (
              <span key={h} className={cn("text-[10px] font-semibold uppercase tracking-wide text-muted-foreground", i > 0 && "text-right")}>{h}</span>
            ))}
          </div>
          {properties.map((p, i) => (
            <div key={p.id} className={cn("grid grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr] px-4 py-3 border-b border-border last:border-0", i % 2 === 1 && "bg-background/50")}>
              <div>
                <p className="text-[13px] font-semibold text-foreground">{p.nome}</p>
                <p className="text-[11px] text-muted-foreground">{p.bairro}</p>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-border overflow-hidden">
                  <div className="h-full rounded-full bg-highlight" style={{ width: `${Math.min(p.ocupacao, 100)}%` }} />
                </div>
              </div>
              {[fmt(p.receitaBruta), fmt(p.repasse), `${p.ocupacao}%`, fmt(p.adr), String(p.noitesOcupadas)].map((v, j) => (
                <span key={j} className={cn("text-right text-[12px] self-center", j === 0 ? "font-semibold text-foreground" : "text-primary")}>{v}</span>
              ))}
            </div>
          ))}
        </div>

        {/* PLATAFORMAS */}
        {platforms.length > 0 && (
          <>
            <SectionTitle>Análise por Plataforma</SectionTitle>
            <div className="rounded-lg border border-border overflow-hidden">
              <div className="grid grid-cols-[2fr_1fr_1fr_1fr] bg-background px-4 py-2.5 border-b border-border">
                {["Plataforma", "Reservas", "Receita", "% Total"].map((h, i) => (
                  <span key={h} className={cn("text-[10px] font-semibold uppercase tracking-wide text-muted-foreground", i > 0 && "text-right")}>{h}</span>
                ))}
              </div>
              {platforms.map((p, i) => (
                <div key={p.plat} className={cn("grid grid-cols-[2fr_1fr_1fr_1fr] px-4 py-3 border-b border-border last:border-0 items-center", i % 2 === 1 && "bg-background/50")}>
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-medium text-foreground">{p.plat}</span>
                    <div className="flex-1 h-1.5 rounded-full bg-border max-w-[80px]">
                      <div className="h-full rounded-full bg-highlight" style={{ width: `${p.pct}%` }} />
                    </div>
                  </div>
                  <span className="text-right text-[12px] text-primary">{p.count}</span>
                  <span className="text-right text-[12px] font-semibold text-primary">{fmt(p.receita)}</span>
                  <span className="text-right text-[12px] text-muted-foreground">{p.pct}%</span>
                </div>
              ))}
            </div>
          </>
        )}

        {/* DRE */}
        <SectionTitle>Demonstrativo Financeiro</SectionTitle>
        <div className="rounded-lg border border-border overflow-hidden">
          {dre.map((line, i) => (
            <div key={i} className={cn(
              "flex justify-between items-center px-5 py-3 border-b border-border last:border-0",
              line.tipo === "resultado" && "bg-background",
              line.tipo === "repasse" && "bg-primary",
            )}>
              <span className={cn("text-[13px]",
                line.tipo === "repasse" ? "font-semibold text-highlight" :
                line.tipo === "resultado" ? "font-semibold text-primary" :
                line.tipo === "receita" ? "font-medium text-foreground" :
                "text-muted-foreground"
              )}>{line.item}</span>
              <span className={cn("text-[13px] font-semibold tabular-nums",
                line.tipo === "repasse" ? "text-highlight text-base" :
                line.tipo === "resultado" ? "text-primary" :
                line.valor < 0 ? "text-danger" : "text-success"
              )}>
                {line.valor >= 0 ? fmt(line.valor) : `− ${fmt(Math.abs(line.valor))}`}
              </span>
            </div>
          ))}
        </div>

        {/* DESPESAS */}
        {despesas.length > 0 && (
          <>
            <SectionTitle>Despesas do Período</SectionTitle>
            <div className="rounded-lg border border-border overflow-hidden">
              <div className="grid grid-cols-[100px_1fr_100px] bg-background px-4 py-2.5 border-b border-border">
                {["Data", "Descrição", "Valor"].map((h, i) => (
                  <span key={h} className={cn("text-[10px] font-semibold uppercase tracking-wide text-muted-foreground", i === 2 && "text-right")}>{h}</span>
                ))}
              </div>
              {despesas.map((d, i) => (
                <div key={d.id} className={cn("grid grid-cols-[100px_1fr_100px] px-4 py-2.5 border-b border-border last:border-0 items-center", i % 2 === 1 && "bg-background/50")}>
                  <span className="text-[11px] text-muted-foreground">{new Date(d.data + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}</span>
                  <span className="text-[12px] text-foreground">{d.descricao}</span>
                  <span className="text-right text-[12px] font-semibold text-danger">{fmt(d.valor)}</span>
                </div>
              ))}
              <div className="grid grid-cols-[100px_1fr_100px] px-4 py-2.5 bg-background border-t border-border">
                <span className="col-span-2 text-[12px] font-semibold text-primary">Total</span>
                <span className="text-right text-[12px] font-bold text-primary">{fmt(despesas.reduce((s, d) => s + d.valor, 0))}</span>
              </div>
            </div>
          </>
        )}

        {/* PRÓXIMO REPASSE + UPCOMING */}
        <div className="grid grid-cols-2 gap-5">
          {nextRepasse && (
            <div>
              <SectionTitle>Próximo Repasse</SectionTitle>
              <div className="rounded-lg bg-primary px-6 py-5">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-highlight/70 mb-2">Valor previsto</p>
                <p className="font-heading text-[28px] font-bold text-highlight mb-1">{fmt(nextRepasse.valor)}</p>
                <p className="text-[12px] text-primary-foreground/70">{nextRepasse.dataLabel}</p>
                {nextRepasse.contaBancaria && <p className="text-[11px] text-primary-foreground/50 mt-1">{nextRepasse.contaBancaria}</p>}
              </div>
            </div>
          )}
          {upcoming.length > 0 && (
            <div>
              <SectionTitle>Próximas Entradas</SectionTitle>
              <div className="rounded-lg border border-border overflow-hidden">
                {upcoming.slice(0, 4).map((r, i) => (
                  <div key={r.id} className={cn("flex items-center justify-between px-4 py-2.5 border-b border-border last:border-0", i % 2 === 1 && "bg-background/50")}>
                    <div>
                      <p className="text-[12px] font-medium text-foreground">{r.hospede}</p>
                      <p className="text-[10px] text-muted-foreground">{r.imovelNome} · {r.checkin} · {r.noites}n</p>
                    </div>
                    <span className="text-[12px] font-semibold text-primary">{fmt(r.valor)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* HISTÓRICO */}
        <SectionTitle>Histórico — Últimos 6 Meses</SectionTitle>
        <div className="rounded-lg border border-border overflow-hidden">
          <div className="grid grid-cols-5 bg-background px-4 py-2.5 border-b border-border">
            {["Mês", "Receita Bruta", "Repasse", "Ocupação", "ADR"].map((h, i) => (
              <span key={h} className={cn("text-[10px] font-semibold uppercase tracking-wide text-muted-foreground", i > 0 && "text-right")}>{h}</span>
            ))}
          </div>
          {history.map((h, i) => (
            <div key={h.mesValue} className={cn("grid grid-cols-5 px-4 py-2.5 border-b border-border last:border-0", i % 2 === 1 && "bg-background/50")}>
              {[h.mes, fmt(h.bruto), fmt(h.repasse), `${h.ocupacao}%`, fmt(h.adr)].map((v, j) => (
                <span key={j} className={cn("text-[12px] text-primary", j > 0 && "text-right", j === 0 && "font-semibold")}>{v}</span>
              ))}
            </div>
          ))}
        </div>

        {/* OBSERVAÇÕES */}
        {observacoes.trim() && (
          <>
            <SectionTitle>Observações e Análise</SectionTitle>
            <div className="rounded-lg border border-border bg-background px-6 py-5">
              <p className="text-[13px] text-foreground leading-relaxed whitespace-pre-wrap">{observacoes}</p>
            </div>
          </>
        )}

        {/* RODAPÉ */}
        <div className="mt-10 pt-6 border-t border-border flex justify-between items-end">
          <div>
            <img src="/valora-logo-light.png" alt="Valora" className="h-5 w-auto object-contain mb-1" />
            <p className="text-[10px] text-muted-foreground">Gestão de Patrimônio Imobiliário</p>
          </div>
          <p className="text-[11px] text-muted-foreground first-letter:uppercase">{mesLabel} · Confidencial</p>
        </div>

      </div>
    </div>
  );

  return createPortal(content, document.body);
}
