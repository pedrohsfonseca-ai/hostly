"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Eye, RefreshCw, X, Plus, ExternalLink, AlertCircle } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Cell, ResponsiveContainer,
} from "recharts";
import {
  fetchWatchConcorrentes, fetchWatchSnapshots, fetchWatchCalendarDays,
  type WatchConcorrenteRow, type WatchSnapshotRow, type WatchCalendarDayRow,
} from "@/lib/queries";
import { extractListingId, computeRevenueEstimate } from "@/lib/watch-utils";
import { cn } from "@/lib/utils";

/* ─── helpers ─────────────────────────────────────────────── */
function fmt(v: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency", currency: "BRL", minimumFractionDigits: 0,
  }).format(v);
}

function deltaBadge(delta: number | null, suffix = "") {
  if (delta == null) return null;
  const pos  = delta > 0;
  const zero = delta === 0;
  return (
    <span className={cn(
      "inline-flex items-center rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold leading-none",
      pos  ? "bg-[var(--color-chart-1)]/10 text-[oklch(0.40_0.16_160)]" : "",
      !pos && !zero ? "bg-destructive/10 text-destructive" : "",
      zero ? "bg-muted text-muted-foreground" : "",
    )}>
      {pos ? "+" : ""}{delta.toFixed(0)}{suffix}
    </span>
  );
}

const PLAT_CFG: Record<string, string> = {
  Airbnb:  "bg-[#FF5A5F]/10 text-[#c0392b] border-[#FF5A5F]/30",
  Booking: "bg-[#003580]/10 text-[#003580] border-[#003580]/30",
};

/* ─── MetricCell ──────────────────────────────────────────── */
function MetricCell({ label, value, sub, subPositive }: {
  label: string;
  value: string;
  sub?: string;
  subPositive?: boolean | null;
}) {
  return (
    <div className="px-3 py-2.5">
      <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted-foreground/50 mb-0.5">{label}</p>
      <p className="text-[13px] font-semibold text-foreground leading-none">{value}</p>
      {sub && (
        <p className={cn(
          "text-[10.5px] mt-0.5 leading-tight",
          subPositive === true  ? "text-[oklch(0.40_0.16_160)]" :
          subPositive === false ? "text-destructive" :
          "text-muted-foreground"
        )}>{sub}</p>
      )}
    </div>
  );
}

/* ─── MiniCalendar ────────────────────────────────────────── */
function MiniCalendar({
  concorrenteId,
  calendarDays,
}: {
  concorrenteId: string;
  calendarDays: WatchCalendarDayRow[];
}) {
  const today = new Date();
  const days60 = Array.from({ length: 60 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    return d.toISOString().slice(0, 10);
  });

  const byDate = useMemo(() => {
    const map = new Map<string, WatchCalendarDayRow>();
    for (const d of calendarDays) {
      if (d.concorrenteId === concorrenteId) map.set(d.date, d);
    }
    return map;
  }, [calendarDays, concorrenteId]);

  const hasSomeData = days60.some((d) => byDate.has(d));
  if (!hasSomeData) return null;

  const occupied = days60.filter((d) => {
    const day = byDate.get(d);
    return day && !day.available;
  }).length;
  const occupancyPct = Math.round((occupied / 60) * 100);

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted-foreground/50">
          Próximos 60 dias
        </p>
        <span className="text-[9.5px] font-medium text-muted-foreground">
          {occupancyPct}% ocupado
        </span>
      </div>
      {/* 12 cols × 5 rows = 60 days */}
      <div className="grid grid-cols-[repeat(12,1fr)] gap-[3px]">
        {days60.map((date) => {
          const day = byDate.get(date);
          return (
            <div
              key={date}
              title={
                day
                  ? `${date}${day.price ? ` · ${fmt(Math.round(day.price))}` : ""} · ${day.available ? "Livre" : "Ocupado"}`
                  : `${date} · Sem dados`
              }
              className={cn(
                "h-4 rounded-[3px]",
                !day                  && "bg-muted/30",
                day?.available        && "bg-muted/60",
                day && !day.available && "bg-[var(--color-chart-1)]/65",
              )}
            />
          );
        })}
      </div>
      <div className="flex items-center gap-4 mt-1.5">
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 rounded-sm bg-[var(--color-chart-1)]/65" />
          <span className="text-[9.5px] text-muted-foreground/60">Ocupado</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 rounded-sm bg-muted/60" />
          <span className="text-[9.5px] text-muted-foreground/60">Livre</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 rounded-sm bg-muted/30" />
          <span className="text-[9.5px] text-muted-foreground/60">Sem dados</span>
        </div>
      </div>
    </div>
  );
}

/* ─── ComparisonBand ──────────────────────────────────────── */
function ComparisonBand({
  ownAdr, ownOccupancy, ownRevenue,
  avgAdr, avgOcupacao, avgRevenue,
}: {
  ownAdr: number;
  ownOccupancy: number;
  ownRevenue: number | null;
  avgAdr: number | null;
  avgOcupacao: number | null;
  avgRevenue: number | null;
}) {
  const adrDelta = avgAdr      != null ? Math.round(ownAdr - avgAdr)            : null;
  const ocpDelta = avgOcupacao != null ? Math.round(ownOccupancy - avgOcupacao)  : null;
  const revDelta = avgRevenue  != null && ownRevenue != null
    ? Math.round(((ownRevenue - avgRevenue) / avgRevenue) * 100)
    : null;

  return (
    <div className="grid grid-cols-3 gap-2">
      <div className="rounded-lg border border-border px-3 py-2.5">
        <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-1">ADR</p>
        <p className="text-[14px] font-semibold text-foreground leading-none mb-0.5">
          {ownAdr > 0 ? fmt(ownAdr) : "—"}
        </p>
        <p className="text-[10.5px] text-muted-foreground mb-1.5">
          vs {avgAdr != null ? fmt(Math.round(avgAdr)) : "—"}
        </p>
        {deltaBadge(adrDelta)}
      </div>

      <div className="rounded-lg border border-border px-3 py-2.5">
        <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-1">Ocupação</p>
        <p className="text-[14px] font-semibold text-foreground leading-none mb-0.5">
          {ownOccupancy > 0 ? `${ownOccupancy}%` : "—"}
        </p>
        <p className="text-[10.5px] text-muted-foreground mb-1.5">
          vs {avgOcupacao != null ? `${Math.round(avgOcupacao)}%` : "—"}
        </p>
        {deltaBadge(ocpDelta, "pp")}
      </div>

      <div className="rounded-lg border border-border px-3 py-2.5">
        <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-1">Receita Est.</p>
        <p className="text-[14px] font-semibold text-foreground leading-none mb-0.5">
          {ownRevenue != null ? fmt(ownRevenue) : "—"}
        </p>
        <p className="text-[10.5px] text-muted-foreground mb-1.5">
          vs {avgRevenue != null ? fmt(Math.round(avgRevenue)) : "—"}
        </p>
        {deltaBadge(revDelta, "%")}
      </div>
    </div>
  );
}

/* ─── RevenueChart ────────────────────────────────────────── */
function RevenueChart({ items }: {
  items: { name: string; revenue: number; isOwn: boolean }[];
}) {
  if (items.every((i) => i.revenue === 0)) return null;
  const sorted = [...items].sort((a, b) => b.revenue - a.revenue);

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="rounded-md border border-border bg-popover px-2.5 py-1.5 shadow-md text-xs">
        <p className="font-medium text-foreground">{payload[0].payload.name}</p>
        <p className="text-muted-foreground">{fmt(payload[0].value)}/mês est.</p>
      </div>
    );
  };

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-2.5">
        Ranking — Receita Estimada / Mês
      </p>
      <ResponsiveContainer width="100%" height={sorted.length * 34 + 16}>
        <BarChart
          layout="vertical"
          data={sorted}
          margin={{ top: 0, right: 8, left: 0, bottom: 0 }}
          barCategoryGap="28%"
        >
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="name"
            width={112}
            tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: "var(--color-muted)", opacity: 0.3 }} />
          <Bar dataKey="revenue" radius={[0, 3, 3, 0]} minPointSize={3}>
            {sorted.map((entry, i) => (
              <Cell
                key={i}
                fill={entry.isOwn ? "var(--color-chart-1)" : "var(--color-chart-3)"}
                opacity={entry.isOwn ? 0.9 : 0.6}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ─── CompetitorCard ──────────────────────────────────────── */
function CompetitorCard({
  c, snap, calendarDays, ownRevenue, onRemove,
}: {
  c: WatchConcorrenteRow;
  snap: WatchSnapshotRow | null;
  calendarDays: WatchCalendarDayRow[];
  ownRevenue: number | null;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const revenue = computeRevenueEstimate(snap?.adr, snap?.ocupacao);
  const revDiff = revenue != null && ownRevenue != null ? ownRevenue - revenue : null;

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      {/* Header — always visible, click to expand */}
      <button
        className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/30 transition-colors text-left"
        onClick={() => setOpen((v) => !v)}
      >
        {c.thumbnail ? (
          <img
            src={c.thumbnail}
            alt={c.nome ?? c.listingId}
            className="h-11 w-11 shrink-0 rounded-md object-cover bg-muted"
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
        ) : (
          <div className="h-11 w-11 shrink-0 rounded-md bg-muted flex items-center justify-center">
            <Eye className="h-4 w-4 text-muted-foreground/30" />
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <p className="text-[12.5px] font-semibold text-foreground truncate">
              {c.nome ?? `#${c.listingId.slice(-8)}`}
            </p>
            <span className={cn(
              "shrink-0 rounded-full border px-1.5 py-0.5 text-[9.5px] font-medium",
              PLAT_CFG[c.plataforma] ?? "border-border text-muted-foreground"
            )}>
              {c.plataforma}
            </span>
          </div>
          {snap ? (
            snap.scrapeStatus === "error" ? (
              <p className="text-[11px] text-destructive flex items-center gap-1">
                <AlertCircle className="h-3 w-3 shrink-0" />
                <span className="truncate">
                  {snap.errorMessage
                    ? snap.errorMessage.replace(/^\[[^\]]+\]\s*/, "").slice(0, 80)
                    : "Erro ao obter dados"}
                </span>
              </p>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                {snap.adr      != null ? fmt(snap.adr)                  : "ADR —"}
                {" · "}
                {snap.ocupacao != null ? `${Math.round(snap.ocupacao)}%` : "— ocp"}
                {snap.rating   != null ? ` · ★ ${snap.rating.toFixed(2)}` : ""}
                {revenue       != null ? ` · ${fmt(revenue)}/mês`       : ""}
              </p>
            )
          ) : (
            <p className="text-[11px] text-muted-foreground/50 italic">Sem dados — clique Sincronizar</p>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <a
            href={c.url}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded hover:bg-muted transition-colors"
            onClick={(e) => e.stopPropagation()}
          >
            <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
          </a>
          <button
            className="p-1.5 rounded hover:bg-muted transition-colors"
            onClick={(e) => { e.stopPropagation(); onRemove(); }}
          >
            <X className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
        </div>
      </button>

      {/* Expanded detail */}
      {open && (
        <div className="border-t border-border">
          {snap && snap.scrapeStatus !== "error" ? (
            <>
              {/* Metrics grid */}
              <div className="grid grid-cols-4 divide-x divide-border border-b border-border">
                <MetricCell label="ADR"       value={snap.adr      != null ? fmt(snap.adr)                     : "—"} />
                <MetricCell label="Ocupação"  value={snap.ocupacao != null ? `${Math.round(snap.ocupacao)}%`   : "—"} />
                <MetricCell
                  label="Receita Est."
                  value={revenue != null ? fmt(revenue) : "—"}
                  sub={revDiff != null
                    ? (revDiff > 0 ? `+${fmt(revDiff)} a meu favor` : `${fmt(Math.abs(revDiff))} abaixo do meu`)
                    : undefined}
                  subPositive={revDiff != null ? revDiff > 0 : undefined}
                />
                <MetricCell
                  label="Avaliação"
                  value={snap.rating != null ? `★ ${snap.rating.toFixed(2)}` : "—"}
                  sub={snap.reviewCount != null ? `${snap.reviewCount} reviews` : undefined}
                />
              </div>

              {/* Price range */}
              {(snap.precoMinimo != null || snap.precoMaximo != null) && (
                <div className="px-3 py-2 border-b border-border flex items-center gap-3">
                  <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted-foreground/50 shrink-0">
                    Preço / noite
                  </p>
                  <p className="text-[11.5px] text-muted-foreground">
                    {snap.precoMinimo != null ? fmt(snap.precoMinimo) : "—"}
                    {" — "}
                    {snap.precoMaximo != null ? fmt(snap.precoMaximo) : "—"}
                  </p>
                  {snap.noitesOcupadas != null && (
                    <p className="text-[11.5px] text-muted-foreground ml-auto">
                      {snap.noitesOcupadas} noites ocupadas / 60 dias
                    </p>
                  )}
                </div>
              )}

              {/* Calendar heatmap */}
              <div className="px-3 py-3">
                <MiniCalendar concorrenteId={c.id} calendarDays={calendarDays} />
                {!calendarDays.some((d) => d.concorrenteId === c.id) && (
                  <p className="text-[11px] text-muted-foreground/50 italic">
                    Calendário disponível após próxima sincronização
                  </p>
                )}
              </div>
            </>
          ) : snap?.scrapeStatus === "error" ? (
            <div className="px-3 py-3">
              <p className="text-[12px] text-destructive">
                {snap.errorMessage ?? "Erro desconhecido"}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Clique "Sincronizar" para tentar novamente.
              </p>
            </div>
          ) : (
            <div className="px-3 py-3">
              <p className="text-[12px] text-muted-foreground/60 italic">
                Dados ainda não disponíveis. Clique "Sincronizar".
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── ModoWatch (main) ────────────────────────────────────── */
interface ModoWatchProps {
  imovelId: string;
  ownAdr: number;
  ownOccupancy: number;
}

export function ModoWatch({ imovelId, ownAdr, ownOccupancy }: ModoWatchProps) {
  const [concorrentes, setConcorrentes] = useState<WatchConcorrenteRow[]>([]);
  const [snapshots,    setSnapshots]    = useState<WatchSnapshotRow[]>([]);
  const [calendarDays, setCalendarDays] = useState<WatchCalendarDayRow[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [scraping, setScraping] = useState(false);
  const [newUrl,   setNewUrl]   = useState("");
  const [urlError, setUrlError] = useState("");
  const [adding,   setAdding]   = useState(false);
  const [expanded, setExpanded] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [concs, snaps, calDays] = await Promise.all([
        fetchWatchConcorrentes(imovelId),
        fetchWatchSnapshots(imovelId, 60),
        fetchWatchCalendarDays(imovelId),
      ]);
      setConcorrentes(concs);
      setSnapshots(snaps);
      setCalendarDays(calDays);
    } catch { /* silent */ } finally {
      setLoading(false);
    }
  }, [imovelId]);

  useEffect(() => { load(); }, [load]);

  /* Latest snapshot per competitor */
  const latestByConc = useMemo(() => {
    const map = new Map<string, WatchSnapshotRow>();
    for (const s of snapshots) {
      if (!map.has(s.concorrenteId)) map.set(s.concorrenteId, s);
    }
    return map;
  }, [snapshots]);

  /* Aggregates — only from successful scrapes */
  const okSnaps = useMemo(() =>
    concorrentes
      .map((c) => latestByConc.get(c.id))
      .filter((s): s is WatchSnapshotRow => !!s && s.scrapeStatus === "ok")
  , [concorrentes, latestByConc]);

  const avgAdr = useMemo(() => {
    const v = okSnaps.filter((s) => s.adr != null);
    return v.length ? v.reduce((a, s) => a + s.adr!, 0) / v.length : null;
  }, [okSnaps]);

  const avgOcupacao = useMemo(() => {
    const v = okSnaps.filter((s) => s.ocupacao != null);
    return v.length ? v.reduce((a, s) => a + s.ocupacao!, 0) / v.length : null;
  }, [okSnaps]);

  const ownRevenue  = useMemo(() => computeRevenueEstimate(ownAdr, ownOccupancy), [ownAdr, ownOccupancy]);

  const avgRevenue = useMemo(() => {
    const revs = okSnaps
      .map((s) => computeRevenueEstimate(s.adr, s.ocupacao))
      .filter((r): r is number => r != null);
    return revs.length ? revs.reduce((a, r) => a + r, 0) / revs.length : null;
  }, [okSnaps]);

  /* Revenue ranking data for chart */
  const rankingData = useMemo(() => [
    { name: "Meu imóvel", revenue: ownRevenue ?? 0, isOwn: true },
    ...concorrentes.map((c) => {
      const snap = latestByConc.get(c.id);
      const raw  = c.nome ?? `#${c.listingId.slice(-6)}`;
      const name = raw.length > 14 ? raw.slice(0, 13) + "…" : raw;
      return {
        name,
        revenue: computeRevenueEstimate(snap?.adr, snap?.ocupacao) ?? 0,
        isOwn: false,
      };
    }),
  ].sort((a, b) => b.revenue - a.revenue), [concorrentes, latestByConc, ownRevenue]);

  /* Handlers */
  async function handleScrape() {
    setScraping(true);
    try {
      await fetch("/api/watch/scrape", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${process.env.NEXT_PUBLIC_CRON_SECRET ?? ""}`,
        },
        body: JSON.stringify({ imovelId }),
      });
      await load();
    } finally {
      setScraping(false);
    }
  }

  function handleUrlChange(v: string) {
    setNewUrl(v);
    if (!v.trim()) { setUrlError(""); return; }
    const ref = extractListingId(v);
    setUrlError(ref ? "" : "URL não reconhecida. Use um link do Airbnb ou Booking.com");
  }

  async function handleAdd() {
    if (!newUrl.trim() || urlError) return;
    setAdding(true);
    setUrlError("");
    try {
      const res = await fetch("/api/watch/concorrentes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imovelId, url: newUrl.trim() }),
      });
      const json = await res.json();
      if (!res.ok) { setUrlError(json.error ?? "Erro ao adicionar"); return; }
      setNewUrl("");
      await load();
    } finally {
      setAdding(false);
    }
  }

  async function handleRemove(id: string) {
    await fetch(`/api/watch/concorrentes?id=${id}`, { method: "DELETE" });
    await load();
  }

  const atLimit = concorrentes.length >= 10;
  const hasOkData = okSnaps.length > 0;

  return (
    <div className="border-t border-border/60 pt-4 mt-2">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <button
          className="flex items-center gap-1.5 group"
          onClick={() => setExpanded((v) => !v)}
        >
          <Eye className="h-3.5 w-3.5 text-muted-foreground/50" />
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60 group-hover:text-muted-foreground transition-colors">
            Modo Watch · {concorrentes.length}/10
          </p>
        </button>

        <button
          onClick={handleScrape}
          disabled={scraping || concorrentes.length === 0}
          className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <RefreshCw className={cn("h-3 w-3", scraping && "animate-spin")} />
          {scraping ? "Sincronizando…" : "Sincronizar"}
        </button>
      </div>

      {expanded && (
        <div className="space-y-4">

          {/* Comparison band — own vs competitor avg */}
          {(hasOkData || (ownAdr > 0 && concorrentes.length > 0)) && (
            <ComparisonBand
              ownAdr={ownAdr}
              ownOccupancy={ownOccupancy}
              ownRevenue={ownRevenue}
              avgAdr={avgAdr}
              avgOcupacao={avgOcupacao}
              avgRevenue={avgRevenue}
            />
          )}

          {/* Revenue ranking chart */}
          {hasOkData && <RevenueChart items={rankingData} />}

          {/* Competitor list */}
          {loading ? (
            <div className="space-y-2">
              {[1, 2].map((i) => (
                <div key={i} className="h-14 rounded-lg bg-muted/50 animate-pulse" />
              ))}
            </div>
          ) : concorrentes.length === 0 ? (
            <p className="text-[12px] text-muted-foreground/60 italic px-0.5">
              Adiciona até 10 imóveis concorrentes para comparar a performance.
            </p>
          ) : (
            <div className="space-y-2">
              {concorrentes.map((c) => (
                <CompetitorCard
                  key={c.id}
                  c={c}
                  snap={latestByConc.get(c.id) ?? null}
                  calendarDays={calendarDays}
                  ownRevenue={ownRevenue}
                  onRemove={() => handleRemove(c.id)}
                />
              ))}
            </div>
          )}

          {/* Add form */}
          <div className="pt-1">
            <div className="flex gap-2">
              <div className="flex-1">
                <input
                  type="url"
                  placeholder="Cole o link do Airbnb ou Booking.com…"
                  value={newUrl}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                  disabled={atLimit}
                  className={cn(
                    "w-full rounded-md border bg-background px-3 py-1.5 text-[12.5px] placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-foreground/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
                    urlError ? "border-destructive" : "border-border",
                  )}
                />
              </div>
              <button
                onClick={handleAdd}
                disabled={atLimit || !newUrl.trim() || !!urlError || adding}
                title={atLimit ? "Limite de 10 concorrentes atingido" : undefined}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-1.5 text-[12px] font-medium text-foreground hover:bg-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                {adding ? "…" : "Adicionar"}
              </button>
            </div>
            {urlError && (
              <p className="mt-1 text-[11px] text-destructive">{urlError}</p>
            )}
            {atLimit && (
              <p className="mt-1 text-[11px] text-muted-foreground">
                Limite de 10 concorrentes atingido.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
