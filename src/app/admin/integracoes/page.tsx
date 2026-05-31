"use client";

import React, { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/layout/page-header";
import {
  CheckCircle2,
  XCircle,
  RefreshCw,
  Plug,
  Unplug,
  ChevronRight,
  Clock,
  AlertTriangle,
  Layers,
  Home,
  MessageSquare,
  CalendarDays,
  Zap,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { PlatformIntegration, SyncLog } from "@/lib/integration-config";

// ─── helpers ─────────────────────────────────────────────────────────────────

function relativeTime(iso: string | null): string {
  if (!iso) return "—";
  const diff = Date.now() - new Date(iso).getTime();
  const secs = Math.floor(diff / 1000);
  if (secs < 60) return `há ${secs}s`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `há ${mins}min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `há ${hrs}h`;
  return `há ${Math.floor(hrs / 24)}d`;
}

function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const platformColors: Record<string, string> = {
  airbnb: "var(--highlight)",
  booking: "var(--info)",
  direto: "var(--muted-foreground)",
};

const platformBg: Record<string, string> = {
  airbnb: "var(--highlight-soft)",
  booking: "var(--info-soft)",
  direto: "var(--muted)",
};

const syncTypeLabels: Record<string, string> = {
  reservations: "Reservas",
  messages: "Mensagens",
  listings: "Imóveis",
  full: "Sincronização completa",
};

// ─── Status badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  if (status === "connected")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-success-soft border border-success/30 px-2.5 py-0.5 text-[11px] font-semibold text-success">
        <span className="h-1.5 w-1.5 rounded-full bg-success" />
        Conectado
      </span>
    );
  if (status === "syncing")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-info-soft border border-info/30 px-2.5 py-0.5 text-[11px] font-semibold text-info">
        <RefreshCw className="h-2.5 w-2.5 animate-spin" />
        Sincronizando
      </span>
    );
  if (status === "error")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft border border-danger/30 px-2.5 py-0.5 text-[11px] font-semibold text-danger">
        <AlertTriangle className="h-2.5 w-2.5" />
        Erro
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted border border-border px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40" />
      Desconectado
    </span>
  );
}

// ─── Platform logo ────────────────────────────────────────────────────────────

function PlatformLogo({ id, size = 40 }: { id: string; size?: number }) {
  const color = platformColors[id] ?? "var(--muted-foreground)";
  const bg = platformBg[id] ?? "var(--muted)";

  if (id === "airbnb") {
    return (
      <div
        className="flex items-center justify-center rounded-xl shrink-0 font-bold text-white"
        style={{
          width: size,
          height: size,
          backgroundColor: color,
          fontSize: size * 0.38,
          letterSpacing: "-0.03em",
        }}
      >
        Air
      </div>
    );
  }
  if (id === "booking") {
    return (
      <div
        className="flex items-center justify-center rounded-xl shrink-0 font-bold text-white"
        style={{
          width: size,
          height: size,
          backgroundColor: color,
          fontSize: size * 0.32,
          letterSpacing: "-0.02em",
        }}
      >
        B.
      </div>
    );
  }
  return (
    <div
      className="flex items-center justify-center rounded-xl shrink-0"
      style={{ width: size, height: size, backgroundColor: bg }}
    >
      <Home className="text-foreground/70" style={{ width: size * 0.44, height: size * 0.44 }} />
    </div>
  );
}

// ─── Sync log item ────────────────────────────────────────────────────────────

function SyncLogItem({ log }: { log: SyncLog }) {
  const resultColor =
    log.result === "success"
      ? "text-success"
      : log.result === "partial"
      ? "text-warning"
      : "text-danger";

  const ResultIcon =
    log.result === "success"
      ? CheckCircle2
      : log.result === "partial"
      ? AlertTriangle
      : XCircle;

  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-border/50 last:border-0">
      <div
        className="flex h-7 w-7 items-center justify-center rounded-full shrink-0"
        style={{ backgroundColor: platformBg[log.platform] }}
      >
        <PlatformLogo id={log.platform} size={20} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-medium text-foreground truncate">
            {syncTypeLabels[log.type]}
          </span>
          <ResultIcon className={cn("h-3.5 w-3.5 shrink-0", resultColor)} />
          {log.count > 0 && (
            <span className="text-[11px] text-muted-foreground">
              {log.count} {log.count === 1 ? "item" : "itens"}
            </span>
          )}
        </div>
        <p className="text-[11px] text-muted-foreground truncate">{log.message}</p>
      </div>
      <span className="shrink-0 text-[11px] text-muted-foreground">{fmtTime(log.timestamp)}</span>
    </div>
  );
}

// ─── Platform card ────────────────────────────────────────────────────────────

function PlatformCard({
  platform,
  onConnect,
  onSync,
  onDisconnect,
  syncing,
}: {
  platform: PlatformIntegration;
  onConnect: (id: string) => void;
  onSync: (id: string) => void;
  onDisconnect: (id: string) => void;
  syncing: boolean;
}) {
  const isConnected = platform.status === "connected" || platform.status === "syncing";
  const isDireto = platform.id === "direto";
  const color = platformColors[platform.id] ?? "var(--muted-foreground)";

  return (
    <div className="rounded-xl border border-border bg-card p-5 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <PlatformLogo id={platform.id} size={44} />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-semibold text-foreground">
                {platform.name}
              </span>
            </div>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground max-w-[220px] leading-relaxed">
              {platform.description}
            </p>
          </div>
        </div>
        <StatusBadge status={syncing ? "syncing" : platform.status} />
      </div>

      {/* Stats (only when connected) */}
      {isConnected && (
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-lg bg-muted/50 px-3 py-2">
            <div className="flex items-center gap-1.5 mb-0.5">
              <Home className="h-3 w-3 text-muted-foreground" />
              <span className="text-[10px] uppercase tracking-wide font-medium text-muted-foreground">
                Imóveis
              </span>
            </div>
            <p className="text-[15px] font-semibold text-foreground">
              {platform.listingCount ?? "—"}
            </p>
          </div>
          <div className="rounded-lg bg-muted/50 px-3 py-2">
            <div className="flex items-center gap-1.5 mb-0.5">
              <CalendarDays className="h-3 w-3 text-muted-foreground" />
              <span className="text-[10px] uppercase tracking-wide font-medium text-muted-foreground">
                Reservas
              </span>
            </div>
            <p className="text-[15px] font-semibold text-foreground">
              {platform.reservationCount ?? "—"}
            </p>
          </div>
          <div className="rounded-lg bg-muted/50 px-3 py-2">
            <div className="flex items-center gap-1.5 mb-0.5">
              <Clock className="h-3 w-3 text-muted-foreground" />
              <span className="text-[10px] uppercase tracking-wide font-medium text-muted-foreground">
                Últ. sync
              </span>
            </div>
            <p className="text-[12px] font-medium text-foreground">
              {relativeTime(platform.lastSync)}
            </p>
          </div>
        </div>
      )}

      {/* Scopes (when connected + not direto) */}
      {isConnected && !isDireto && platform.scopes.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {platform.scopes.map((scope) => (
            <span
              key={scope}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
            >
              <ShieldCheck className="h-2.5 w-2.5" />
              {scope}
            </span>
          ))}
        </div>
      )}

      {/* Actions */}
      {!isDireto && (
        <div className="flex items-center gap-2 pt-1 border-t border-border/50">
          {isConnected ? (
            <>
              <button
                onClick={() => onSync(platform.id)}
                disabled={syncing}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-medium transition-colors",
                  syncing
                    ? "bg-muted text-muted-foreground cursor-not-allowed"
                    : "bg-foreground text-background hover:bg-foreground/90"
                )}
              >
                <RefreshCw className={cn("h-3 w-3", syncing && "animate-spin")} />
                {syncing ? "Sincronizando…" : "Sincronizar agora"}
              </button>
              <button
                onClick={() => onDisconnect(platform.id)}
                className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-[12px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              >
                <Unplug className="h-3 w-3" />
                Desconectar
              </button>
            </>
          ) : (
            <button
              onClick={() => onConnect(platform.id)}
              className="flex items-center gap-1.5 rounded-full bg-primary px-3 py-2 text-[12px] font-medium text-primary-foreground transition-colors hover:opacity-90"
            >
              <Plug className="h-3 w-3" />
              Conectar {platform.name}
              <ChevronRight className="h-3 w-3" />
            </button>
          )}
        </div>
      )}

      {isDireto && (
        <div className="flex items-center gap-1.5 pt-1 border-t border-border/50 text-[11.5px] text-muted-foreground">
          <Zap className="h-3 w-3" />
          Canal nativo — sempre ativo, sem configuração necessária
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function IntegracoesPage() {
  const [platforms, setPlatforms] = useState<PlatformIntegration[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingIds, setSyncingIds] = useState<Set<string>>(new Set());
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Check URL params for OAuth result
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const connected = params.get("connected");
      const error = params.get("error");
      if (connected) {
        setSuccessBanner(
          `${connected.charAt(0).toUpperCase() + connected.slice(1)} conectado com sucesso!`
        );
        // Clean up URL
        window.history.replaceState({}, "", window.location.pathname);
      }
      if (error) {
        console.error("OAuth error:", error);
      }
    }
  }, []);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/integrations/status");
      const data = await res.json();
      setPlatforms(data.platforms ?? []);
      setSyncLogs(data.syncLogs ?? []);
    } catch (err) {
      console.error("Failed to fetch integration status:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    // Poll every 30 seconds to update lastSync timestamps
    const interval = setInterval(fetchStatus, 30_000);
    return () => clearInterval(interval);
  }, [fetchStatus]);

  function handleConnect(platformId: string) {
    if (platformId === "airbnb") {
      window.location.href = "/api/airbnb/oauth/start";
    } else if (platformId === "booking") {
      // Booking.com uses a similar OAuth flow
      alert(
        "Integração Booking.com em breve. Contacte o suporte para acesso antecipado."
      );
    }
  }

  async function handleSync(platformId: string) {
    setSyncingIds((prev) => new Set([...prev, platformId]));
    try {
      if (platformId === "airbnb") {
        await fetch("/api/airbnb/sync", { method: "POST" });
      }
      await fetchStatus();
    } finally {
      setSyncingIds((prev) => {
        const next = new Set(prev);
        next.delete(platformId);
        return next;
      });
    }
  }

  function handleDisconnect(platformId: string) {
    const name = platforms.find((p) => p.id === platformId)?.name ?? platformId;
    if (
      !confirm(
        `Desconectar ${name}? As reservas e mensagens existentes serão mantidas, mas a sincronização automática será interrompida.`
      )
    )
      return;

    // In production: call DELETE /api/airbnb/oauth/token
    // For prototype: clear from env (requires restart in real scenario)
    setPlatforms((prev) =>
      prev.map((p) =>
        p.id === platformId
          ? { ...p, status: "disconnected", lastSync: null, listingCount: null, reservationCount: null, scopes: [] }
          : p
      )
    );
  }

  // Derived counts
  const connectedCount = platforms.filter(
    (p) => p.status === "connected" || p.status === "syncing"
  ).length;
  const totalListings = platforms.reduce(
    (acc, p) => acc + (p.listingCount ?? 0),
    0
  );
  const totalReservations = platforms.reduce(
    (acc, p) => acc + (p.reservationCount ?? 0),
    0
  );

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        title="Integrações"
        breadcrumb="Sistema"
        description="Conecte plataformas para sincronizar reservas, mensagens e calendários"
      />

      {/* Success banner */}
      {successBanner && (
        <div className="flex items-center gap-2 rounded-lg bg-success-soft border border-success/30 px-4 py-3">
          <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
          <span className="text-[13px] font-medium text-success">{successBanner}</span>
          <button
            onClick={() => setSuccessBanner(null)}
            className="ml-auto text-success hover:text-success/90 text-[11px]"
          >
            ✕
          </button>
        </div>
      )}

      {/* KPI bar */}
      <div className="grid grid-cols-4 gap-4">
        {[
          {
            label: "Plataformas conectadas",
            value: `${connectedCount} / ${platforms.length}`,
            icon: Layers,
            active: connectedCount > 0,
          },
          {
            label: "Imóveis sincronizados",
            value: totalListings,
            icon: Home,
            active: totalListings > 0,
          },
          {
            label: "Reservas ativas",
            value: totalReservations,
            icon: CalendarDays,
            active: totalReservations > 0,
          },
          {
            label: "Mensagens",
            value: syncLogs.filter((l) => l.type === "messages").length > 0 ? "Ativo" : "—",
            icon: MessageSquare,
            active: syncLogs.filter((l) => l.type === "messages").length > 0,
          },
        ].map(({ label, value, icon: Icon, active }) => (
          <div
            key={label}
            className="rounded-xl border border-border bg-card px-4 py-3.5 flex items-center gap-3"
          >
            <div
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-lg shrink-0",
                active ? "bg-foreground/8" : "bg-muted"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4",
                  active ? "text-foreground" : "text-muted-foreground/40"
                )}
              />
            </div>
            <div>
              <p className="text-[18px] font-bold text-foreground leading-tight">
                {value}
              </p>
              <p className="text-[11px] text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-3 gap-4">
        {platforms.map((platform) => (
          <PlatformCard
            key={platform.id}
            platform={platform}
            onConnect={handleConnect}
            onSync={handleSync}
            onDisconnect={handleDisconnect}
            syncing={syncingIds.has(platform.id)}
          />
        ))}
      </div>

      {/* Sync activity feed */}
      {syncLogs.length > 0 && (
        <div className="rounded-xl border border-border bg-card">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-muted-foreground" />
              <span className="text-[13px] font-semibold text-foreground">
                Atividade recente
              </span>
            </div>
            <span className="text-[11px] text-muted-foreground">
              Últimas {syncLogs.length} operações
            </span>
          </div>
          <div className="px-5 py-1">
            {syncLogs.map((log) => (
              <SyncLogItem key={log.id} log={log} />
            ))}
          </div>
        </div>
      )}

      {/* Setup guide — shown when nothing is connected */}
      {connectedCount <= 1 && (
        <div className="rounded-xl border border-dashed border-border bg-muted/20 p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-foreground/8 shrink-0">
              <Plug className="h-5 w-5 text-foreground/70" />
            </div>
            <div>
              <h3 className="text-[14px] font-semibold text-foreground">
                Conecte o Airbnb para começar
              </h3>
              <p className="mt-1 text-[12.5px] text-muted-foreground leading-relaxed max-w-xl">
                Após conectar, as suas reservas e mensagens do Airbnb aparecem automaticamente
                no Hostly — sem copiar e colar. Sincronização automática a cada 15 minutos.
              </p>
              <div className="mt-4 flex flex-wrap gap-4">
                {[
                  { icon: CalendarDays, text: "Reservas em tempo real" },
                  { icon: MessageSquare, text: "Caixa de mensagens unificada" },
                  { icon: RefreshCw, text: "Sincronização automática" },
                  { icon: ShieldCheck, text: "OAuth 2.0 seguro" },
                ].map(({ icon: Icon, text }) => (
                  <div key={text} className="flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-[12px] text-muted-foreground">{text}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-3">
                <button
                  onClick={() => handleConnect("airbnb")}
                  className="flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <Plug className="h-3.5 w-3.5" />
                  Conectar Airbnb
                </button>
                <a
                  href="https://developers.airbnb.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[12px] text-muted-foreground hover:text-foreground transition-colors"
                >
                  Documentação da API →
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
