"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { MessageSquare, Send, ChevronDown, ArrowRight, RefreshCw } from "lucide-react";
import { type Mensagem } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

/* ─── helpers ──────────────────────────────────────────── */
function fmtDate(d: string) {
  return new Date(d + "T12:00:00").toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  });
}

const plataformaCores: Record<string, string> = {
  Airbnb: "var(--highlight)",
  Booking: "var(--info)",
  Direto: "var(--muted-foreground)",
};

type FilterOption = "todas" | "Airbnb" | "Booking" | "arquivada";

const filterLabels: Record<FilterOption, string> = {
  todas: "Todas",
  Airbnb: "Airbnb",
  Booking: "Booking",
  arquivada: "Arquivadas",
};

/* ─── Page ─────────────────────────────────────────────── */
export default function MensagensPage() {
  const [conversasState, setConversasState] = useState<Mensagem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterOption>("todas");
  const [filterOpen, setFilterOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const threadRef = useRef<HTMLDivElement>(null);

  const fetchThreads = useCallback(async () => {
    try {
      const res = await fetch("/api/airbnb/threads");
      const data = await res.json();
      setConversasState(
        (data.threads as Mensagem[]).map((c) => ({
          ...c,
          mensagens: c.mensagens.map((m) => ({ ...m })),
        }))
      );
    } catch (err) {
      console.error("[Mensagens] Failed to fetch threads:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchThreads();
  }, [fetchThreads]);

  const totalNaoLidas = conversasState.reduce((acc, c) => acc + c.naoLidas, 0);

  const filtered = conversasState.filter((c) => {
    if (filter === "arquivada") return c.status === "arquivada";
    if (filter === "Airbnb") return c.plataforma === "Airbnb" && c.status === "ativa";
    if (filter === "Booking") return c.plataforma === "Booking" && c.status === "ativa";
    return c.status === "ativa";
  });

  const selected = conversasState.find((c) => c.id === selectedId) ?? null;

  /* scroll thread to bottom when conversation changes or message sent */
  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [selectedId, conversasState]);

  function handleSelectConversation(id: string) {
    setSelectedId(id);
    setReplyText("");
    setConversasState((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        return {
          ...c,
          naoLidas: 0,
          mensagens: c.mensagens.map((m) => ({ ...m, lida: true })),
        };
      })
    );
  }

  async function handleSend() {
    const text = replyText.trim();
    if (!text || !selectedId) return;

    const now = new Date();
    const hora = now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    const conv = conversasState.find((c) => c.id === selectedId);

    // Optimistic UI update — always immediate
    setConversasState((prev) =>
      prev.map((c) => {
        if (c.id !== selectedId) return c;
        const newMsg = {
          id: `m${Date.now()}`,
          autor: "host" as const,
          texto: text,
          hora,
          lida: true,
        };
        return {
          ...c,
          ultimaMensagem: text,
          ultimaHora: hora,
          mensagens: [...c.mensagens, newMsg],
        };
      })
    );
    setReplyText("");

    // Fire-and-forget to real API (no-op in mock mode)
    if (conv) {
      try {
        await fetch("/api/airbnb/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            threadId: conv.reservaId ?? conv.id,
            message: text,
            platform: conv.plataforma,
          }),
        });
      } catch {
        // Non-fatal — message already shown in UI
        console.warn("[Mensagens] Failed to send via API, showing locally only");
      }
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSend();
    }
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <PageHeader
        title="Mensagens"
        breadcrumb="Gestão"
        description="Caixa de entrada unificada — Airbnb e Booking"
      />

      {/* Two-panel layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* ── Left panel ──────────────────────────────────────── */}
        <div className="flex flex-col w-[320px] shrink-0 border-r border-border overflow-hidden">
          {/* Panel header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-foreground">Conversas</span>
              {totalNaoLidas > 0 && (
                <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1.5 text-[10px] font-semibold text-white leading-none">
                  {totalNaoLidas}
                </span>
              )}
            </div>

            {/* Filter dropdown */}
            <div className="relative">
              <button
                onClick={() => setFilterOpen((v) => !v)}
                className="flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1.5 text-[11px] font-medium text-foreground hover:bg-muted/50 transition-colors"
              >
                {filterLabels[filter]}
                <ChevronDown className="h-3 w-3 text-muted-foreground" />
              </button>
              {filterOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setFilterOpen(false)}
                  />
                  <div className="absolute right-0 top-full z-20 mt-1 w-36 rounded-md border border-border bg-background shadow-md py-1">
                    {(Object.keys(filterLabels) as FilterOption[]).map((key) => (
                      <button
                        key={key}
                        onClick={() => {
                          setFilter(key);
                          setFilterOpen(false);
                        }}
                        className={cn(
                          "w-full px-3 py-1.5 text-left text-[12px] transition-colors hover:bg-muted/50",
                          filter === key ? "font-semibold text-foreground" : "text-muted-foreground"
                        )}
                      >
                        {filterLabels[key]}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Conversation list */}
          <div className="flex-1 overflow-y-auto">
            {filtered.length === 0 && (
              <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                <MessageSquare className="h-8 w-8 text-muted-foreground/30" />
                <p className="text-[12px] text-muted-foreground">Nenhuma conversa encontrada</p>
              </div>
            )}
            {filtered.map((c) => {
              const hasUnread = c.naoLidas > 0;
              const isSelected = c.id === selectedId;
              return (
                <button
                  key={c.id}
                  onClick={() => handleSelectConversation(c.id)}
                  className={cn(
                    "w-full text-left px-4 py-3 border-b border-border/50 transition-colors",
                    isSelected
                      ? "bg-muted/60"
                      : "hover:bg-muted/30 bg-background"
                  )}
                >
                  <div className="flex items-start gap-3">
                    {/* Avatar */}
                    <div
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold",
                        hasUnread
                          ? "bg-foreground text-background"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {c.avatar}
                    </div>

                    <div className="flex-1 min-w-0">
                      {/* Row 1: name + time */}
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "truncate text-[13px]",
                            hasUnread ? "font-semibold text-foreground" : "font-medium text-foreground"
                          )}
                        >
                          {c.hospede}
                        </span>
                        <span className="shrink-0 text-[10.5px] text-muted-foreground">
                          {c.ultimaHora}
                        </span>
                      </div>

                      {/* Row 2: property + platform dot */}
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="truncate text-[11px] text-muted-foreground">
                          {c.imovel}
                        </span>
                        <span
                          className="inline-block h-1.5 w-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: plataformaCores[c.plataforma] }}
                        />
                        <span
                          className="text-[10px] font-medium shrink-0"
                          style={{ color: plataformaCores[c.plataforma] }}
                        >
                          {c.plataforma}
                        </span>
                      </div>

                      {/* Row 3: last message + unread badge */}
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <p
                          className={cn(
                            "truncate text-[11.5px]",
                            hasUnread ? "text-foreground font-medium" : "text-muted-foreground"
                          )}
                        >
                          {c.ultimaMensagem}
                        </p>
                        {hasUnread && (
                          <span className="flex h-[17px] min-w-[17px] shrink-0 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white leading-none">
                            {c.naoLidas}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Right panel ─────────────────────────────────────── */}
        {selected ? (
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Conversation header */}
            <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-3 shrink-0">
              <div className="flex flex-col gap-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-semibold text-foreground truncate">
                    {selected.hospede}
                  </span>
                  <span
                    className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold text-white shrink-0"
                    style={{ backgroundColor: plataformaCores[selected.plataforma] }}
                  >
                    {selected.plataforma}
                  </span>
                  {selected.status === "arquivada" && (
                    <span className="inline-flex items-center rounded-full border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground shrink-0">
                      Arquivada
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                  <span>{selected.imovel}</span>
                  <span className="text-border">·</span>
                  <span>
                    {fmtDate(selected.checkin)} → {fmtDate(selected.checkout)}
                  </span>
                </div>
              </div>
              {selected.reservaId && (
                <a
                  href={`/admin/reservas`}
                  className="flex shrink-0 items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                >
                  Ver reserva
                  <ArrowRight className="h-3 w-3" />
                </a>
              )}
            </div>

            {/* Message thread */}
            <div
              ref={threadRef}
              className="flex-1 overflow-y-auto px-5 py-4 space-y-1"
            >
              {selected.mensagens.map((msg, idx) => {
                const isHost = msg.autor === "host";
                const prevMsg = idx > 0 ? selected.mensagens[idx - 1] : null;
                const sameSenderAsPrev = prevMsg?.autor === msg.autor;

                return (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex flex-col",
                      isHost ? "items-end" : "items-start",
                      !sameSenderAsPrev && idx > 0 ? "mt-4" : "mt-1"
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[72%] rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed",
                        isHost
                          ? "bg-foreground text-background rounded-br-sm"
                          : "bg-muted text-foreground rounded-bl-sm"
                      )}
                    >
                      {msg.texto}
                    </div>
                    <span className="mt-1 text-[10.5px] text-muted-foreground px-1">
                      {msg.hora}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Reply box */}
            <div className="border-t border-border px-4 py-3 shrink-0">
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Escreva uma mensagem…"
                rows={3}
                className="w-full resize-none rounded-lg border border-border bg-background px-3.5 py-2.5 text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-border transition-shadow"
                style={{ minHeight: "60px" }}
              />
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">
                  Enviar via{" "}
                  <span
                    className="font-semibold"
                    style={{ color: plataformaCores[selected.plataforma] }}
                  >
                    {selected.plataforma}
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[10.5px] text-muted-foreground/60">
                    ⌘↵ para enviar
                  </span>
                  <button
                    onClick={handleSend}
                    disabled={!replyText.trim()}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg px-4 py-2 text-[12px] font-medium transition-colors",
                      replyText.trim()
                        ? "bg-foreground text-background hover:bg-foreground/90"
                        : "bg-muted text-muted-foreground cursor-not-allowed"
                    )}
                  >
                    <Send className="h-3 w-3" />
                    Enviar
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Empty state */
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
              <MessageSquare className="h-6 w-6 text-muted-foreground/50" />
            </div>
            <div>
              <p className="text-[14px] font-medium text-foreground">Selecione uma conversa</p>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                Escolha uma conversa à esquerda para ver as mensagens
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
