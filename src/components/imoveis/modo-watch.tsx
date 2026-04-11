"use client";

import { useState, useEffect, useCallback } from "react";
import { Eye, RefreshCw, X, Plus, ExternalLink, AlertCircle } from "lucide-react";
import {
  fetchWatchConcorrentes, fetchWatchSnapshots,
  computeWatchComparativo,
  type WatchConcorrenteRow, type WatchSnapshotRow,
} from "@/lib/queries";
import { extractListingId } from "@/lib/watch-utils";
import { cn } from "@/lib/utils";

/* ─── helpers ─────────────────────────────────────────────── */
function fmt(v: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0 }).format(v);
}
function fmtNum(v: number | null, suffix = "") {
  return v != null ? `${v.toFixed(0)}${suffix}` : "—";
}
function deltaBadge(delta: number | null, suffix = "") {
  if (delta == null) return null;
  const pos = delta > 0;
  const zero = delta === 0;
  return (
    <span className={cn(
      "inline-flex items-center rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold",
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

/* ─── Props ───────────────────────────────────────────────── */
interface ModoWatchProps {
  imovelId: string;
  ownAdr: number;
  ownOccupancy: number;
}

/* ─── ConcorrenteCard ─────────────────────────────────────── */
function ConcorrenteCard({
  c, snap, onRemove,
}: {
  c: WatchConcorrenteRow;
  snap: WatchSnapshotRow | null;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-border px-3 py-2.5 hover:border-foreground/20 transition-colors group">
      {/* Thumbnail */}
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

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <p className="text-[12.5px] font-medium text-foreground truncate">
            {c.nome ?? c.listingId}
          </p>
          <span className={cn("shrink-0 rounded-full border px-1.5 py-0.5 text-[9.5px] font-medium", PLAT_CFG[c.plataforma] ?? "border-border text-muted-foreground")}>
            {c.plataforma}
          </span>
        </div>

        {snap ? (
          snap.scrapeStatus === "error" ? (
            <p className="text-[11px] text-destructive flex items-center gap-1">
              <AlertCircle className="h-3 w-3" /> Erro ao obter dados
            </p>
          ) : (
            <p className="text-[11px] text-muted-foreground">
              {snap.adr     != null ? `ADR ${fmt(snap.adr)}` : "ADR —"}
              {" · "}
              {snap.ocupacao != null ? `${snap.ocupacao.toFixed(0)}% ocp` : "— ocp"}
              {snap.rating   != null ? ` · ★ ${snap.rating.toFixed(2)}` : ""}
            </p>
          )
        ) : (
          <p className="text-[11px] text-muted-foreground/60 italic">Sem dados — clique Sincronizar</p>
        )}
      </div>

      {/* External link + remove */}
      <a
        href={c.url}
        target="_blank"
        rel="noopener noreferrer"
        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-muted"
        onClick={(e) => e.stopPropagation()}
      >
        <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
      </a>
      <button
        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-muted"
        onClick={onRemove}
      >
        <X className="h-3.5 w-3.5 text-muted-foreground" />
      </button>
    </div>
  );
}

/* ─── ComparisonBand ──────────────────────────────────────── */
function ComparisonBand({ comp }: { comp: NonNullable<ReturnType<typeof computeWatchComparativo>> }) {
  const { own, competitors: c, adrDelta, ocupacaoDelta } = comp;
  return (
    <div className="grid grid-cols-3 gap-2 mb-3">
      {/* ADR */}
      <div className="rounded-lg border border-border px-3 py-2.5">
        <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-1">ADR</p>
        <p className="text-[14px] font-semibold text-foreground leading-none mb-0.5">{fmt(own.adr)}</p>
        <p className="text-[10.5px] text-muted-foreground mb-1">
          vs {c.avgAdr != null ? fmt(Math.round(c.avgAdr)) : "—"}
        </p>
        {deltaBadge(adrDelta ? Math.round(adrDelta) : null)}
      </div>

      {/* Ocupação */}
      <div className="rounded-lg border border-border px-3 py-2.5">
        <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-1">Ocupação</p>
        <p className="text-[14px] font-semibold text-foreground leading-none mb-0.5">{own.occupancy}%</p>
        <p className="text-[10.5px] text-muted-foreground mb-1">
          vs {c.avgOcupacao != null ? `${Math.round(c.avgOcupacao)}%` : "—"}
        </p>
        {deltaBadge(ocupacaoDelta ? Math.round(ocupacaoDelta) : null, "pp")}
      </div>

      {/* Avaliação */}
      <div className="rounded-lg border border-border px-3 py-2.5">
        <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted-foreground/60 mb-1">Avaliação</p>
        <p className="text-[14px] font-semibold text-foreground leading-none mb-0.5">—</p>
        <p className="text-[10.5px] text-muted-foreground mb-1">
          vs {c.avgRating != null ? c.avgRating.toFixed(2) : "—"}
        </p>
      </div>
    </div>
  );
}

/* ─── ModoWatch ───────────────────────────────────────────── */
export function ModoWatch({ imovelId, ownAdr, ownOccupancy }: ModoWatchProps) {
  const [concorrentes, setConcorrentes] = useState<WatchConcorrenteRow[]>([]);
  const [snapshots,    setSnapshots]    = useState<WatchSnapshotRow[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [scraping,     setScraping]     = useState(false);
  const [newUrl,       setNewUrl]       = useState("");
  const [urlError,     setUrlError]     = useState("");
  const [adding,       setAdding]       = useState(false);
  const [expanded,     setExpanded]     = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [concs, snaps] = await Promise.all([
        fetchWatchConcorrentes(imovelId),
        fetchWatchSnapshots(imovelId, 30),
      ]);
      setConcorrentes(concs);
      setSnapshots(snaps);
    } finally {
      setLoading(false);
    }
  }, [imovelId]);

  useEffect(() => { load(); }, [load]);

  /* Latest snapshot per competitor */
  const latestByConc = new Map<string, WatchSnapshotRow>();
  for (const s of snapshots) {
    if (!latestByConc.has(s.concorrenteId)) latestByConc.set(s.concorrenteId, s);
  }

  const comp = computeWatchComparativo(
    { adr: ownAdr, occupancy: ownOccupancy },
    snapshots,
    concorrentes,
  );

  /* ── Handlers ── */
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
        <div className="space-y-2">
          {/* Comparison band — only when we have data */}
          {comp && <ComparisonBand comp={comp} />}

          {/* Competitor list */}
          {loading ? (
            <div className="space-y-2">
              {[1, 2].map((i) => (
                <div key={i} className="h-14 rounded-md bg-muted/50 animate-pulse" />
              ))}
            </div>
          ) : concorrentes.length === 0 ? (
            <p className="text-[12px] text-muted-foreground/60 italic px-0.5 mb-2">
              Nenhum concorrente adicionado ainda.
            </p>
          ) : (
            <div className="space-y-1.5">
              {concorrentes.map((c) => (
                <ConcorrenteCard
                  key={c.id}
                  c={c}
                  snap={latestByConc.get(c.id) ?? null}
                  onRemove={() => handleRemove(c.id)}
                />
              ))}
            </div>
          )}

          {/* Add form */}
          <div className="pt-1">
            <div className="flex gap-2">
              <div className="flex-1 relative">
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
              <p className="mt-1 text-[11px] text-muted-foreground">Limite de 10 concorrentes atingido.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
