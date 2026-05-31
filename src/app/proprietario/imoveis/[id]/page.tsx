"use client";

import { useState, useMemo, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Building2, Star, BedDouble, DollarSign,
  TrendingUp, CalendarDays, MapPin, ChevronDown,
  CheckCircle2, Clock, XCircle, BarChart2,
} from "lucide-react";
import {
  ComposedChart, Bar, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from "recharts";
import { useAuth } from "@/contexts/auth-context";
import {
  fetchProprietarios, fetchImoveis, fetchReservas, fetchDespesas,
  getLastNMonths, today,
  type ProprietarioRow, type ImoveiRow, type ReservaRow, type DespesaRow,
} from "@/lib/queries";
import { getMesOptions, mesLabel } from "@/lib/owner-data";
import { cn } from "@/lib/utils";

/* ─── Helpers ───────────────────────────────────────────────── */
function fmt(v: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency", currency: "BRL", minimumFractionDigits: 0,
  }).format(v);
}

function fmtDate(d: string) {
  return new Date(d + "T12:00:00").toLocaleDateString("pt-BR", {
    day: "2-digit", month: "short",
  });
}

function nightsBetween(checkin: string, checkout: string) {
  return Math.max(0, Math.round(
    (new Date(checkout + "T12:00:00").getTime() - new Date(checkin + "T12:00:00").getTime()) / 86400000
  ));
}

const STATUS_RESERVA: Record<string, { label: string; Icon: React.ElementType; className: string }> = {
  confirmada:   { label: "Confirmada",   Icon: CheckCircle2, className: "text-emerald-600" },
  em_andamento: { label: "Em andamento", Icon: Clock,        className: "text-blue-600" },
  pendente:     { label: "Pendente",     Icon: Clock,        className: "text-amber-600" },
  concluida:    { label: "Concluída",    Icon: CheckCircle2, className: "text-muted-foreground" },
  cancelada:    { label: "Cancelada",    Icon: XCircle,      className: "text-red-500" },
};

const IMOVEL_STATUS: Record<string, { label: string; className: string }> = {
  ocupado:    { label: "Ocupado",     className: "bg-blue-100 text-blue-700" },
  disponivel: { label: "Disponível",  className: "bg-emerald-100 text-emerald-700" },
  limpeza:    { label: "Limpeza",     className: "bg-amber-100 text-amber-700" },
  manutencao: { label: "Manutenção",  className: "bg-red-100 text-red-700" },
};

/* ─── ReservaRow ────────────────────────────────────────────── */
function ReservaItem({ r }: { r: ReservaRow }) {
  const s = STATUS_RESERVA[r.status] ?? STATUS_RESERVA.confirmada;
  const noites = nightsBetween(r.checkin, r.checkout);
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-[12px] font-semibold text-muted-foreground">
        {r.hospede.slice(0, 2).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-medium text-foreground truncate">{r.hospede}</p>
        <p className="text-[11px] text-muted-foreground">
          {fmtDate(r.checkin)} → {fmtDate(r.checkout)}
          {noites > 0 && <> · {noites} noite{noites !== 1 ? "s" : ""}</>}
        </p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-[12px] font-semibold text-foreground">{fmt(r.valor)}</p>
        <div className={cn("flex items-center gap-1 justify-end mt-0.5", s.className)}>
          <s.Icon className="h-3 w-3" />
          <span className="text-[10px]">{s.label}</span>
        </div>
      </div>
    </div>
  );
}

/* ─── Page ──────────────────────────────────────────────────── */
export default function ImovelDetailPage() {
  const params  = useParams();
  const router  = useRouter();
  const { currentOwner } = useAuth();
  const imovelId = params.id as string;

  const defaultMes = useMemo(() => new Date().toISOString().slice(0, 7), []);
  const mesOptions  = useMemo(() => getMesOptions(), []);
  const [selectedMes, setSelectedMes] = useState(defaultMes);
  const [mesOpen, setMesOpen]         = useState(false);

  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [proprietarios, setProprietarios] = useState<ProprietarioRow[]>([]);
  const [imoveis, setImoveis]           = useState<ImoveiRow[]>([]);
  const [reservas, setReservas]         = useState<ReservaRow[]>([]);
  const [, setDespesas]                 = useState<DespesaRow[]>([]);

  useEffect(() => {
    Promise.all([fetchProprietarios(), fetchImoveis(), fetchReservas(), fetchDespesas()])
      .then(([props, ims, res, desp]) => {
        setProprietarios(props);
        setImoveis(ims);
        setReservas(res);
        setDespesas(desp);
      })
      .catch(() => setError("Erro ao carregar dados"))
      .finally(() => setLoading(false));
  }, []);

  const owner = useMemo(
    () => proprietarios.find((p) => p.id === currentOwner?.id) ?? currentOwner,
    [proprietarios, currentOwner]
  );

  useEffect(() => {
    if (!loading && owner && !owner.imoveisIds.includes(imovelId)) {
      router.push("/proprietario/imoveis");
    }
  }, [loading, owner, imovelId, router]);

  const imovel = useMemo(() => imoveis.find((im) => im.id === imovelId), [imoveis, imovelId]);

  /* ─── KPIs do mês selecionado ─────────────────────────────── */
  const monthKpis = useMemo(() => {
    const imRes = reservas.filter(
      (r) => r.imovelId === imovelId && r.status !== "cancelada" && r.checkin.startsWith(selectedMes)
    );
    const receita = imRes.reduce((s, r) => s + r.valor, 0);
    const nights  = imRes.reduce((s, r) => s + nightsBetween(r.checkin, r.checkout), 0);
    const [y, m]  = selectedMes.split("-").map(Number);
    const dim     = new Date(y, m, 0).getDate();
    const ocupacao = dim > 0 ? Math.round((nights / dim) * 100) : 0;
    const adr      = nights > 0 ? Math.round(receita / nights) : 0;
    return { receita, nights, ocupacao, adr };
  }, [reservas, imovelId, selectedMes]);

  /* ─── Listas de reservas ──────────────────────────────────── */
  const todayStr = today();

  const upcoming = useMemo(
    () =>
      reservas
        .filter((r) => r.imovelId === imovelId && r.checkin >= todayStr && r.status !== "cancelada")
        .sort((a, b) => a.checkin.localeCompare(b.checkin))
        .slice(0, 5),
    [reservas, imovelId, todayStr]
  );

  const mesReservas = useMemo(
    () =>
      reservas
        .filter((r) => r.imovelId === imovelId && r.checkin.startsWith(selectedMes))
        .sort((a, b) => a.checkin.localeCompare(b.checkin)),
    [reservas, imovelId, selectedMes]
  );

  /* ─── Gráfico 6 meses ─────────────────────────────────────── */
  const chartData = useMemo(() => {
    return getLastNMonths(6).map(({ key, label }) => {
      const imRes  = reservas.filter(
        (r) => r.imovelId === imovelId && r.checkin.startsWith(key) && r.status !== "cancelada"
      );
      const receita = imRes.reduce((s, r) => s + r.valor, 0);
      const nights  = imRes.reduce((s, r) => s + nightsBetween(r.checkin, r.checkout), 0);
      const [y, m]  = key.split("-").map(Number);
      const dim     = new Date(y, m, 0).getDate();
      const ocupacao = dim > 0 ? Math.round((nights / dim) * 100) : 0;
      return { mes: label.replace(/^\w/, (c) => c.toUpperCase()).slice(0, 3), receita, ocupacao };
    });
  }, [reservas, imovelId]);

  /* ─── Loading / Error ─────────────────────────────────────── */
  if (loading) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error || !imovel) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center gap-3">
        <p className="text-sm text-destructive">{error ?? "Imóvel não encontrado"}</p>
        <Link href="/proprietario/imoveis" className="text-xs text-muted-foreground underline">
          Voltar para Meus Imóveis
        </Link>
      </div>
    );
  }

  const statusInfo = IMOVEL_STATUS[imovel.status] ?? { label: imovel.status, className: "bg-muted text-muted-foreground" };

  /* ─── Render ──────────────────────────────────────────────── */
  return (
    <div className="flex flex-col flex-1 overflow-hidden">

      {/* ── Breadcrumb + Month selector ── */}
      <div className="flex items-center gap-2 border-b border-border px-5 py-3 shrink-0">
        <Link
          href="/proprietario/imoveis"
          className="flex items-center gap-1 text-[12px] text-muted-foreground hover:text-foreground transition-colors shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Meus Imóveis
        </Link>
        <span className="text-muted-foreground/40 text-xs">/</span>
        <span className="text-[12px] font-medium text-foreground truncate">{imovel.nome}</span>

        <div className="ml-auto relative shrink-0">
          <button
            onClick={() => setMesOpen((v) => !v)}
            className="flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-[12px] font-medium text-foreground hover:bg-muted/50 transition-colors capitalize"
          >
            {mesLabel(selectedMes)}
            <ChevronDown className="h-3 w-3 text-muted-foreground" />
          </button>
          {mesOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMesOpen(false)} />
              <div className="absolute right-0 top-full z-20 mt-1 w-48 rounded-md border border-border bg-background shadow-md py-1">
                {mesOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => { setSelectedMes(opt.value); setMesOpen(false); }}
                    className={cn(
                      "w-full px-3 py-1.5 text-left text-[12px] transition-colors hover:bg-muted/50 capitalize",
                      selectedMes === opt.value ? "font-semibold text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <main className="flex-1 overflow-auto p-5 space-y-5">

        {/* ── Hero ── */}
        <div className="rounded-xl overflow-hidden border border-border">
          <div className="relative h-48 bg-muted">
            {imovel.foto ? (
              <img src={imovel.foto} alt={imovel.nome} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center">
                <Building2 className="h-10 w-10 text-muted-foreground/30" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
            <div className="absolute bottom-0 left-0 p-4">
              <h1 className="text-[17px] font-semibold text-white leading-tight">{imovel.nome}</h1>
              <div className="flex items-center gap-1 mt-1">
                <MapPin className="h-3 w-3 text-white/70 shrink-0" />
                <p className="text-[12px] text-white/80">
                  {imovel.bairro}{imovel.cidade ? ` · ${imovel.cidade}` : ""}
                </p>
              </div>
            </div>
            <div className="absolute top-3 left-3 flex gap-1.5">
              <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", statusInfo.className)}>
                {statusInfo.label}
              </span>
              {imovel.plataforma && (
                <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-foreground">
                  {imovel.plataforma}
                </span>
              )}
            </div>
            {imovel.avaliacao && (
              <div className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-white/90 px-2 py-1">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                <span className="text-[11px] font-semibold text-foreground">{imovel.avaliacao}</span>
              </div>
            )}
          </div>
        </div>

        {/* ── KPIs ── */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {([
            { label: "Receita do Mês", value: fmt(monthKpis.receita), Icon: DollarSign, accent: false },
            {
              label: "Ocupação",
              value: `${monthKpis.ocupacao}%`,
              Icon: BedDouble,
              accent: monthKpis.ocupacao >= 75 ? "emerald" : monthKpis.ocupacao >= 50 ? "amber" : false,
            },
            { label: "Diária Média", value: monthKpis.adr > 0 ? fmt(monthKpis.adr) : "R$ 0", Icon: TrendingUp, accent: false },
            { label: "Noites Ocupadas", value: `${monthKpis.nights}`, Icon: CalendarDays, accent: false },
          ] as const).map(({ label, value, Icon, accent }) => (
            <div key={label} className="rounded-xl border border-border bg-background p-4">
              <div className="flex items-center gap-1.5 mb-2">
                <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-[11px] text-muted-foreground">{label}</span>
              </div>
              <p className={cn(
                "text-[20px] font-bold tracking-tight",
                accent === "emerald" && "text-emerald-600",
                accent === "amber" && "text-amber-600",
                !accent && "text-foreground",
              )}>
                {value}
              </p>
            </div>
          ))}
        </div>

        {/* ── Reservas ── */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">

          {/* Próximas */}
          <div className="rounded-xl border border-border bg-background overflow-hidden">
            <div className="px-4 py-3 border-b border-border">
              <p className="text-[13px] font-semibold text-foreground">Próximas Reservas</p>
            </div>
            {upcoming.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2">
                <CalendarDays className="h-6 w-6 text-muted-foreground/30" />
                <p className="text-[12px] text-muted-foreground">Nenhuma reserva próxima</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {upcoming.map((r) => <ReservaItem key={r.id} r={r} />)}
              </div>
            )}
          </div>

          {/* Mês selecionado */}
          <div className="rounded-xl border border-border bg-background overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <p className="text-[13px] font-semibold text-foreground capitalize">
                {mesLabel(selectedMes)}
              </p>
              <span className="text-[11px] text-muted-foreground">
                {mesReservas.length} reserva{mesReservas.length !== 1 ? "s" : ""}
              </span>
            </div>
            {mesReservas.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2">
                <CalendarDays className="h-6 w-6 text-muted-foreground/30" />
                <p className="text-[12px] text-muted-foreground">Nenhuma reserva neste mês</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {mesReservas.map((r) => <ReservaItem key={r.id} r={r} />)}
              </div>
            )}
          </div>
        </div>

        {/* ── Gráfico 6 meses ── */}
        <div className="rounded-xl border border-border bg-background overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <p className="text-[13px] font-semibold text-foreground">Desempenho — últimos 6 meses</p>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <div className="h-2.5 w-2.5 rounded-sm bg-foreground/15" />
                <span className="text-[11px] text-muted-foreground">Receita</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-0.5 w-4 bg-foreground" />
                <span className="text-[11px] text-muted-foreground">Ocupação</span>
              </div>
            </div>
          </div>
          {chartData.every((d) => d.receita === 0 && d.ocupacao === 0) ? (
            <div className="flex flex-col items-center justify-center h-[180px] gap-2">
              <BarChart2 className="h-6 w-6 text-muted-foreground/30" />
              <p className="text-[12px] text-muted-foreground">Sem dados de desempenho neste período</p>
            </div>
          ) : (
          <div className="p-4">
            <ResponsiveContainer width="100%" height={180}>
              <ComposedChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis
                  dataKey="mes"
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  axisLine={false} tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  axisLine={false} tickLine={false}
                  tickFormatter={(v: number) => `R$${(v / 1000).toFixed(0)}k`}
                  width={38}
                />
                <YAxis
                  yAxisId="right" orientation="right"
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  axisLine={false} tickLine={false}
                  tickFormatter={(v: number) => `${v}%`}
                  width={30} domain={[0, 100]}
                />
                <Tooltip
                  contentStyle={{
                    fontSize: 12, borderRadius: 8,
                    border: "1px solid hsl(var(--border))",
                    background: "hsl(var(--background))",
                  }}
                  formatter={(value, name) =>
                    name === "receita"
                      ? [fmt(Number(value ?? 0)), "Receita"]
                      : [`${value ?? 0}%`, "Ocupação"]
                  }
                />
                <Bar yAxisId="left" dataKey="receita" fill="hsl(var(--foreground))" radius={[3, 3, 0, 0]} opacity={0.12} />
                <Line
                  yAxisId="right" dataKey="ocupacao" type="monotone"
                  stroke="hsl(var(--foreground))" strokeWidth={2}
                  dot={{ r: 3, fill: "hsl(var(--foreground))", strokeWidth: 0 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          )}
        </div>

      </main>
    </div>
  );
}
