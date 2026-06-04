"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Eye, RefreshCw, X, Plus, ExternalLink, AlertCircle, Building2 } from "lucide-react";
import {
  fetchWatchConcorrentes, fetchWatchSnapshots, fetchWatchCalendarDays,
  type WatchConcorrenteRow, type WatchSnapshotRow, type WatchCalendarDayRow,
} from "@/lib/queries";
import { extractListingId, computeRevenueEstimate } from "@/lib/watch-utils";
import { cn } from "@/lib/utils";

const MAX_CONCORRENTES = 5;

/* ─── helpers ─────────────────────────────────────────────── */
function fmt(v: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency", currency: "BRL", minimumFractionDigits: 0,
  }).format(v);
}

/**
 * Review velocity: delta de reviews entre o snapshot mais recente e o mais
 * antigo disponível para um concorrente. Retorna null se dados insuficientes.
 *
 * Metodologia "Inside Airbnb": ~50% dos hóspedes deixam review →
 *   estadas estimadas = deltaReviews / 0.5 = deltaReviews × 2
 */
function computeReviewVelocity(snaps: WatchSnapshotRow[]): {
  deltaReviews: number;
  days: number;
  impliedStays: number;
} | null {
  const withCount = snaps
    .filter((s) => s.reviewCount != null && s.scrapeStatus === "ok")
    .sort((a, b) => a.scrapedAt.localeCompare(b.scrapedAt)); // oldest → newest

  if (withCount.length < 2) return null;

  const oldest = withCount[0];
  const newest = withCount[withCount.length - 1];
  const deltaReviews = (newest.reviewCount ?? 0) - (oldest.reviewCount ?? 0);
  if (deltaReviews <= 0) return null;

  const days = Math.max(
    1,
    Math.round(
      (new Date(newest.scrapedAt).getTime() - new Date(oldest.scrapedAt).getTime()) /
        86400000
    )
  );

  return { deltaReviews, days, impliedStays: Math.round(deltaReviews / 0.5) };
}

const PLAT_CFG: Record<string, string> = {
  Airbnb:  "bg-highlight-soft text-foreground border-highlight/40",
  Booking: "bg-info-soft text-foreground border-info/40",
};

/* ─── MiniCalendar ────────────────────────────────────────── */
function MiniCalendar({ concorrenteId, calendarDays }: {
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

  if (!days60.some((d) => byDate.has(d))) return null;

  return (
    <div className="mt-3 pt-3 border-t border-border/50">
      <p className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground/50 mb-1.5">
        Próximos 60 dias
      </p>
      <div className="grid grid-cols-[repeat(12,1fr)] gap-[2px]">
        {days60.map((date) => {
          const day = byDate.get(date);
          return (
            <div
              key={date}
              title={day ? `${date}${day.price ? ` · ${fmt(Math.round(day.price))}` : ""} · ${day.available ? "Livre" : "Ocupado"}` : `${date} · Sem dados`}
              className={cn(
                "h-3 rounded-[2px]",
                !day                  && "bg-muted/30",
                day?.available        && "bg-muted/60",
                day && !day.available && "bg-highlight/60",
              )}
            />
          );
        })}
      </div>
    </div>
  );
}

/* ─── PropertyCard ────────────────────────────────────────── */
/* Card do próprio imóvel */
function MyPropertyCard({ nome, revenue, adr, occupancy }: {
  nome: string;
  revenue: number | null;
  adr: number;
  occupancy: number;
}) {
  return (
    <div className="flex-shrink-0 w-52 rounded-xl border-2 border-primary/30 bg-primary/5 overflow-hidden flex flex-col">
      <div className="bg-primary/10 px-4 pt-4 pb-3">
        <div className="flex items-center gap-1.5 mb-0.5">
          <Building2 className="h-3 w-3 text-primary/70" />
          <span className="text-[9px] font-bold uppercase tracking-widest text-primary/70">Seu imóvel</span>
        </div>
        <p className="text-[12px] font-semibold text-foreground truncate">{nome}</p>
      </div>
      <div className="px-4 py-3 flex-1 flex flex-col">
        <p className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground/60 mb-0.5">
          Receita Est. / mês
        </p>
        <p className="text-[22px] font-bold text-primary leading-none mb-1">
          {revenue != null ? fmt(revenue) : "—"}
        </p>
        <div className="mt-auto pt-2 border-t border-primary/10 grid grid-cols-2 gap-2">
          <div>
            <p className="text-[9px] text-muted-foreground/60 uppercase tracking-widest mb-0.5">ADR</p>
            <p className="text-[12px] font-semibold text-foreground">{adr > 0 ? fmt(adr) : "—"}</p>
          </div>
          <div>
            <p className="text-[9px] text-muted-foreground/60 uppercase tracking-widest mb-0.5">Ocupação</p>
            <p className="text-[12px] font-semibold text-foreground">{occupancy > 0 ? `${occupancy}%` : "—"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── CompetitorCard ──────────────────────────────────────── */
function CompetitorCard({ c, snap, allSnaps, calendarDays, ownRevenue, onRemove }: {
  c: WatchConcorrenteRow;
  snap: WatchSnapshotRow | null;
  allSnaps: WatchSnapshotRow[];
  calendarDays: WatchCalendarDayRow[];
  ownRevenue: number | null;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const revenue = computeRevenueEstimate(snap?.adr, snap?.ocupacao);
  const revDiff = revenue != null && ownRevenue != null ? ownRevenue - revenue : null;
  const hasData = snap && snap.scrapeStatus !== "error";
  const velocity = computeReviewVelocity(allSnaps);

  return (
    <div className={cn(
      "flex-shrink-0 w-52 rounded-xl border bg-card overflow-hidden flex flex-col transition-shadow",
      open ? "shadow-md" : "hover:shadow-sm",
    )}>
      {/* Thumbnail */}
      <div className="relative h-24 bg-muted shrink-0">
        {c.thumbnail ? (
          <img src={c.thumbnail} alt={c.nome ?? ""} className="h-full w-full object-cover"
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
        ) : (
          <div className="h-full flex items-center justify-center">
            <Eye className="h-6 w-6 text-muted-foreground/20" />
          </div>
        )}
        {/* Actions overlay */}
        <div className="absolute top-1.5 right-1.5 flex gap-1">
          <a href={c.url} target="_blank" rel="noopener noreferrer"
            className="flex h-6 w-6 items-center justify-center rounded-full bg-black/30 text-white hover:bg-black/50 transition-colors"
            onClick={(e) => e.stopPropagation()}>
            <ExternalLink className="h-3 w-3" />
          </a>
          <button onClick={onRemove}
            className="flex h-6 w-6 items-center justify-center rounded-full bg-black/30 text-white hover:bg-black/50 transition-colors">
            <X className="h-3 w-3" />
          </button>
        </div>
        {/* Platform badge */}
        <div className="absolute bottom-1.5 left-1.5">
          <span className={cn("rounded-full border px-1.5 py-0.5 text-[9px] font-semibold", PLAT_CFG[c.plataforma] ?? "border-border bg-card text-muted-foreground")}>
            {c.plataforma}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="px-3 pt-2.5 pb-3 flex-1 flex flex-col">
        <p className="text-[12px] font-semibold text-foreground leading-tight truncate mb-2">
          {c.nome ?? `#${c.listingId.slice(-8)}`}
        </p>

        {snap?.scrapeStatus === "error" ? (
          <p className="text-[10.5px] text-destructive flex items-start gap-1">
            <AlertCircle className="h-3 w-3 shrink-0 mt-0.5" />
            <span>Erro ao obter dados. Sincronize novamente.</span>
          </p>
        ) : hasData ? (
          <>
            {/* Revenue — hero metric */}
            <div className="mb-2">
              <p className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground/60 mb-0.5">
                Receita Est. / mês
              </p>
              <p className="text-[20px] font-bold text-foreground leading-none">
                {revenue != null ? fmt(revenue) : "—"}
              </p>
              {revDiff != null && (
                <p className={cn("text-[10px] font-medium mt-0.5",
                  revDiff > 0 ? "text-success" : "text-danger")}>
                  {revDiff > 0 ? `▲ ${fmt(revDiff)} abaixo` : `▼ ${fmt(Math.abs(revDiff))} à frente`}
                  {" do meu"}
                </p>
              )}
            </div>

            {/* ADR + Occupancy */}
            <div className="mt-auto pt-2 border-t border-border/50 grid grid-cols-2 gap-2">
              <div>
                <p className="text-[9px] text-muted-foreground/60 uppercase tracking-widest mb-0.5">ADR</p>
                <p className="text-[12px] font-semibold text-foreground">
                  {snap?.adr != null ? fmt(snap.adr) : "—"}
                </p>
              </div>
              <div>
                <p className="text-[9px] text-muted-foreground/60 uppercase tracking-widest mb-0.5">Ocupação</p>
                <p className="text-[12px] font-semibold text-foreground">
                  {snap?.ocupacao != null ? `${Math.round(snap.ocupacao)}%` : "—"}
                </p>
              </div>
            </div>

            {/* Review velocity */}
            {velocity && (
              <div className="mt-2 pt-2 border-t border-border/50">
                <p className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground/60 mb-0.5">
                  Review velocity
                </p>
                <p className="text-[11px] text-foreground">
                  <span className="font-semibold">+{velocity.deltaReviews}</span>
                  {" "}reviews em {velocity.days}d
                </p>
                <p className="text-[10px] text-muted-foreground/70">
                  ≈ {velocity.impliedStays} estadas estimadas
                  <span className="text-muted-foreground/40"> (50% review rate)</span>
                </p>
              </div>
            )}

            {/* Toggle calendar */}
            <button
              onClick={() => setOpen((v) => !v)}
              className="mt-2 text-[10px] text-muted-foreground/60 hover:text-muted-foreground transition-colors text-left"
            >
              {open ? "▲ Ocultar calendário" : "▼ Ver disponibilidade"}
            </button>
            {open && <MiniCalendar concorrenteId={c.id} calendarDays={calendarDays} />}
          </>
        ) : (
          <p className="text-[11px] text-muted-foreground/50 italic">
            Sem dados — clique Sincronizar
          </p>
        )}
      </div>
    </div>
  );
}

/* ─── ModoWatch (main) ────────────────────────────────────── */
interface ModoWatchProps {
  imovelId: string;
  imovelNome: string;
  ownAdr: number;
  ownOccupancy: number;
}

export function ModoWatch({ imovelId, imovelNome, ownAdr, ownOccupancy }: ModoWatchProps) {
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

  const latestByConc = useMemo(() => {
    const map = new Map<string, WatchSnapshotRow>();
    for (const s of snapshots) {
      if (!map.has(s.concorrenteId)) map.set(s.concorrenteId, s);
    }
    return map;
  }, [snapshots]);

  const okSnaps = useMemo(() =>
    concorrentes
      .map((c) => latestByConc.get(c.id))
      .filter((s): s is WatchSnapshotRow => !!s && s.scrapeStatus === "ok"),
    [concorrentes, latestByConc]);

  const avgRevenue = useMemo(() => {
    const revs = okSnaps
      .map((s) => computeRevenueEstimate(s.adr, s.ocupacao))
      .filter((r): r is number => r != null);
    return revs.length ? revs.reduce((a, r) => a + r, 0) / revs.length : null;
  }, [okSnaps]);

  const ownRevenue = useMemo(() => computeRevenueEstimate(ownAdr, ownOccupancy), [ownAdr, ownOccupancy]);

  async function handleScrape() {
    setScraping(true);
    try {
      await fetch("/api/watch/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${process.env.NEXT_PUBLIC_CRON_SECRET ?? ""}` },
        body: JSON.stringify({ imovelId }),
      });
      await load();
    } finally { setScraping(false); }
  }

  function handleUrlChange(v: string) {
    setNewUrl(v);
    if (!v.trim()) { setUrlError(""); return; }
    setUrlError(extractListingId(v) ? "" : "URL não reconhecida. Use um link do Airbnb ou Booking.com");
  }

  async function handleAdd() {
    if (!newUrl.trim() || urlError) return;
    setAdding(true); setUrlError("");
    try {
      const res = await fetch("/api/watch/concorrentes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imovelId, url: newUrl.trim() }),
      });
      const json = await res.json();
      if (!res.ok) { setUrlError(json.error ?? "Erro ao adicionar"); return; }
      setNewUrl(""); await load();
    } finally { setAdding(false); }
  }

  async function handleRemove(id: string) {
    await fetch(`/api/watch/concorrentes?id=${id}`, { method: "DELETE" });
    await load();
  }

  const atLimit = concorrentes.length >= MAX_CONCORRENTES;
  const hasOkData = okSnaps.length > 0;

  /* Comparison summary */
  const revDeltaPct = ownRevenue != null && avgRevenue != null && avgRevenue > 0
    ? Math.round(((ownRevenue - avgRevenue) / avgRevenue) * 100)
    : null;

  return (
    <div className="border-t border-border/60 pt-4 mt-2">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <button className="flex items-center gap-1.5 group" onClick={() => setExpanded((v) => !v)}>
          <Eye className="h-3.5 w-3.5 text-muted-foreground/50" />
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60 group-hover:text-muted-foreground transition-colors">
            Modo Watch · {concorrentes.length}/{MAX_CONCORRENTES}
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

          {/* Summary banner — only when there's data */}
          {hasOkData && revDeltaPct != null && (
            <div className={cn(
              "rounded-lg border px-4 py-2.5 flex items-center justify-between",
              revDeltaPct >= 0 ? "bg-success-soft border-success/20" : "bg-danger-soft border-danger/20",
            )}>
              <p className="text-[12px] font-medium text-foreground">
                Receita estimada do seu imóvel
              </p>
              <span className={cn("text-[13px] font-bold", revDeltaPct >= 0 ? "text-success" : "text-danger")}>
                {revDeltaPct >= 0 ? "▲" : "▼"} {Math.abs(revDeltaPct)}% vs média dos concorrentes
              </span>
            </div>
          )}

          {/* Cards — horizontal scroll */}
          {loading ? (
            <div className="flex gap-3 overflow-hidden">
              {[1, 2, 3].map((i) => <div key={i} className="flex-shrink-0 w-52 h-64 rounded-xl bg-muted/50 animate-pulse" />)}
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
              {/* My property card — always first */}
              <MyPropertyCard
                nome={imovelNome}
                revenue={ownRevenue}
                adr={ownAdr}
                occupancy={ownOccupancy}
              />

              {/* Competitor cards */}
              {concorrentes.map((c) => (
                <CompetitorCard
                  key={c.id}
                  c={c}
                  snap={latestByConc.get(c.id) ?? null}
                  allSnaps={snapshots.filter((s) => s.concorrenteId === c.id)}
                  calendarDays={calendarDays}
                  ownRevenue={ownRevenue}
                  onRemove={() => handleRemove(c.id)}
                />
              ))}

              {/* Empty slot card (when < max) */}
              {!atLimit && concorrentes.length === 0 && (
                <div className="flex-shrink-0 w-52 rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-2 py-8 text-center px-4">
                  <Plus className="h-6 w-6 text-muted-foreground/30" />
                  <p className="text-[11px] text-muted-foreground/60 leading-snug">
                    Adicione até {MAX_CONCORRENTES} concorrentes para comparar
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Add form */}
          <div className="pt-1">
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="Cole o link do Airbnb ou Booking.com…"
                value={newUrl}
                onChange={(e) => handleUrlChange(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                disabled={atLimit}
                className={cn(
                  "flex-1 rounded-md border bg-background px-3 py-1.5 text-[12.5px] placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-foreground/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
                  urlError ? "border-destructive" : "border-border",
                )}
              />
              <button
                onClick={handleAdd}
                disabled={atLimit || !newUrl.trim() || !!urlError || adding}
                title={atLimit ? `Limite de ${MAX_CONCORRENTES} concorrentes atingido` : undefined}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-1.5 text-[12px] font-medium text-foreground hover:bg-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                {adding ? "…" : "Adicionar"}
              </button>
            </div>
            {urlError && <p className="mt-1 text-[11px] text-destructive">{urlError}</p>}
            {atLimit && <p className="mt-1 text-[11px] text-muted-foreground">Limite de {MAX_CONCORRENTES} concorrentes atingido.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
