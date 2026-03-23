"use client";

import { useState, useMemo } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from "recharts";
import {
  ChevronDown, TrendingUp, Wallet, Receipt,
  ArrowDownRight,
} from "lucide-react";
import {
  proprietariosV2, repassesMensais, imoveis, reservas,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";

/* ─── helpers ─────────────────────────────────────────────── */
function fmt(v: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  }).format(v);
}

function fmtAxis(v: number) {
  if (v >= 1000) return `${(v / 1000).toFixed(0)}k`;
  return String(v);
}

/* ─── Constants ───────────────────────────────────────────── */
const MES_OPTIONS = [
  { value: "2026-03", label: "Março 2026" },
  { value: "2026-02", label: "Fevereiro 2026" },
  { value: "2026-01", label: "Janeiro 2026" },
  { value: "2025-12", label: "Dezembro 2025" },
  { value: "2025-11", label: "Novembro 2025" },
  { value: "2025-10", label: "Outubro 2025" },
];

const PROXIMO_MES_LABEL: Record<string, string> = {
  "2026-03": "abril de 2026",
  "2026-02": "março de 2026",
  "2026-01": "fevereiro de 2026",
  "2025-12": "janeiro de 2026",
  "2025-11": "dezembro de 2025",
  "2025-10": "novembro de 2025",
};

const IMOVEL_COLORS = ["#6366f1", "#f59e0b", "#10b981", "#3b82f6", "#ec4899"];

/* ─── Calendar helpers ────────────────────────────────────── */
function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

/* ─── Inline Dropdown ─────────────────────────────────────── */
interface DropdownOption {
  value: string;
  label: string;
}

function Dropdown({
  options,
  value,
  onChange,
  renderSelected,
  className,
}: {
  options: DropdownOption[];
  value: string;
  onChange: (v: string) => void;
  renderSelected?: (opt: DropdownOption) => React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value)!;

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
function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
  highlight,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ElementType;
  highlight?: boolean;
}) {
  return (
    <Card
      className={cn(
        "shadow-none border-border",
        highlight && "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900"
      )}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground font-medium mb-1">{label}</p>
            <p className={cn(
              "text-2xl font-bold tracking-tight",
              highlight ? "text-emerald-700 dark:text-emerald-400" : "text-foreground"
            )}>
              {value}
            </p>
            {sub && (
              <p className="mt-1 text-[11px] text-muted-foreground">{sub}</p>
            )}
          </div>
          <div className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
            highlight ? "bg-emerald-100 dark:bg-emerald-900/40" : "bg-accent"
          )}>
            <Icon className={cn(
              "h-4 w-4",
              highlight ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
            )} />
          </div>
        </div>
      </CardContent>
    </Card>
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

/* ─── Main Page ───────────────────────────────────────────── */
export default function ProprietariosPage() {
  const [selectedPropId, setSelectedPropId] = useState("pv1");
  const [selectedMes, setSelectedMes] = useState("2026-03");

  const prop = proprietariosV2.find((p) => p.id === selectedPropId)!;

  /* KPI totals for selected month */
  const propRepasses = useMemo(
    () => repassesMensais.filter(
      (r) => prop.imoveisIds.includes(r.imovelId) && r.mes === selectedMes
    ),
    [prop, selectedMes]
  );

  const totalBruto = propRepasses.reduce((s, r) => s + r.receitaBruta, 0);
  const totalDespesas = propRepasses.reduce((s, r) => s + r.despesasImovel + r.despesasFixas, 0);
  const totalTaxa = propRepasses.reduce((s, r) => s + r.taxaGestora, 0);
  const totalRepasse = propRepasses.reduce((s, r) => s + r.repasse, 0);

  /* History: last 6 months */
  const history = useMemo(() => {
    return MES_OPTIONS.map((m) => {
      const reps = repassesMensais.filter(
        (r) => prop.imoveisIds.includes(r.imovelId) && r.mes === m.value
      );
      return {
        mes: m.label.split(" ")[0],
        mesValue: m.value,
        repasse: reps.reduce((s, r) => s + r.repasse, 0),
        bruto: reps.reduce((s, r) => s + r.receitaBruta, 0),
        despesas: reps.reduce((s, r) => s + r.despesasImovel + r.despesasFixas, 0),
        taxa: reps.reduce((s, r) => s + r.taxaGestora, 0),
        ocupacao: reps.length > 0
          ? Math.round(reps.reduce((s, r) => s + r.ocupacao, 0) / reps.length)
          : 0,
      };
    }).reverse();
  }, [prop]);

  /* Imóveis for this proprietário */
  const propImoveis = useMemo(
    () => prop.imoveisIds.map((id) => imoveis.find((im) => im.id === id)!).filter(Boolean),
    [prop]
  );

  /* Calendar */
  const [year, monthIdx] = selectedMes.split("-").map(Number);
  const monthReservas = useMemo(() => {
    return reservas.filter((r) => {
      if (!prop.imoveisIds.includes(r.imovelId)) return false;
      const cin = new Date(r.checkin + "T12:00:00");
      const cout = new Date(r.checkout + "T12:00:00");
      const mStart = new Date(year, monthIdx - 1, 1);
      const mEnd = new Date(year, monthIdx, 0, 23, 59, 59);
      return cin <= mEnd && cout >= mStart;
    });
  }, [prop, year, monthIdx]);

  const daysInMonth = getDaysInMonth(year, monthIdx - 1);
  const firstDow = getFirstDayOfWeek(year, monthIdx - 1);
  const today = "2026-03-22";

  function getDayInfo(day: number) {
    const dateStr = `${year}-${String(monthIdx).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const matches = monthReservas.filter((r) => dateStr >= r.checkin && dateStr < r.checkout);
    const checkins = monthReservas.filter((r) => r.checkin === dateStr);
    const checkouts = monthReservas.filter((r) => r.checkout === dateStr);
    return { dateStr, matches, checkins, checkouts };
  }

  const propOptions = proprietariosV2.map((p) => ({ value: p.id, label: p.nome }));
  const mesLabel = MES_OPTIONS.find((m) => m.value === selectedMes)?.label ?? "";
  const proximoMes = PROXIMO_MES_LABEL[selectedMes] ?? "";

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        title="Proprietários"
        description="Painel de performance e repasses"
      />

      <main className="flex-1 overflow-auto p-6 space-y-6">

        {/* ── Selectors ── */}
        <div className="flex flex-wrap items-center gap-3">
          <Dropdown
            options={propOptions}
            value={selectedPropId}
            onChange={setSelectedPropId}
            renderSelected={(opt) => {
              const p = proprietariosV2.find((x) => x.id === opt.value)!;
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
          <Dropdown
            options={MES_OPTIONS}
            value={selectedMes}
            onChange={setSelectedMes}
          />
          <span className="ml-auto text-xs text-muted-foreground hidden sm:block">
            Taxa de gestão: <span className="font-semibold text-foreground">{prop.taxaGestora}%</span>
            {" · "}
            {prop.contaBancaria}
          </span>
        </div>

        {/* ── Section 1: KPIs ── */}
        <div>
          <h2 className="text-sm font-semibold text-foreground mb-3">Resumo do Mês — {mesLabel}</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiCard
              label="Receita Bruta"
              value={fmt(totalBruto)}
              sub={`${propImoveis.length} imóve${propImoveis.length > 1 ? "is" : "l"}`}
              icon={TrendingUp}
            />
            <KpiCard
              label="Despesas"
              value={fmt(totalDespesas)}
              sub="limpeza + fixas"
              icon={Receipt}
            />
            <KpiCard
              label="Taxa Gestora"
              value={fmt(totalTaxa)}
              sub={`${prop.taxaGestora}% sobre receita`}
              icon={ArrowDownRight}
            />
            <KpiCard
              label="Repasse Líquido"
              value={fmt(totalRepasse)}
              sub={`Dia 10 de ${proximoMes}`}
              icon={Wallet}
              highlight
            />
          </div>
        </div>

        {/* ── Sections 2 + 3 ── */}
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">

          {/* ── Section 2: Calendar ── */}
          <div className="xl:col-span-2">
            <h2 className="text-sm font-semibold text-foreground mb-3">Calendário de Ocupação</h2>
            <Card className="shadow-none border-border">
              <CardContent className="p-4">
                {/* Day headers */}
                <div className="grid grid-cols-7 mb-1">
                  {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => (
                    <div key={d} className="text-center text-[10px] font-semibold text-muted-foreground py-1">
                      {d}
                    </div>
                  ))}
                </div>
                {/* Grid */}
                <div className="grid grid-cols-7 gap-0.5">
                  {Array.from({ length: firstDow }).map((_, i) => (
                    <div key={`e-${i}`} />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const day = i + 1;
                    const { dateStr, matches, checkins, checkouts } = getDayInfo(day);
                    const isToday = dateStr === today;
                    const isOccupied = matches.length > 0;
                    const main = matches[0];

                    let bgClass = "";
                    let borderClass = "";
                    if (isOccupied && main) {
                      if (main.plataforma === "Airbnb") {
                        bgClass = "bg-[#FF5A5F]/10";
                        borderClass = "border border-[#FF5A5F]/40";
                      } else if (main.plataforma === "Booking") {
                        bgClass = "bg-[#003580]/10";
                        borderClass = "border border-[#003580]/40";
                      } else {
                        bgClass = "bg-emerald-50";
                        borderClass = "border border-emerald-300";
                      }
                    }

                    return (
                      <div
                        key={day}
                        className={cn(
                          "relative rounded-md p-1 min-h-[44px] flex flex-col",
                          bgClass, borderClass,
                          isToday && "ring-2 ring-foreground ring-offset-1",
                          !isOccupied && "border border-transparent"
                        )}
                      >
                        <span className={cn(
                          "text-[10px] font-semibold leading-none",
                          isToday ? "text-foreground" : "text-muted-foreground"
                        )}>
                          {day}
                        </span>
                        {checkins.length > 0 && (
                          <span className="text-[8px] font-medium text-emerald-700 leading-none mt-0.5">entrada</span>
                        )}
                        {checkouts.length > 0 && checkins.length === 0 && (
                          <span className="text-[8px] font-medium text-amber-600 leading-none mt-0.5">saída</span>
                        )}
                        {isOccupied && main && (
                          <span className="text-[8px] font-medium text-foreground/70 leading-none truncate mt-auto">
                            {main.hospede.split(" ")[0]}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
                {/* Legend */}
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <div className="h-3 w-3 rounded-sm bg-[#FF5A5F]/20 border border-[#FF5A5F]/50" />
                    <span className="text-[10px] text-muted-foreground">Airbnb</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="h-3 w-3 rounded-sm bg-[#003580]/10 border border-[#003580]/40" />
                    <span className="text-[10px] text-muted-foreground">Booking</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="h-3 w-3 rounded-sm border border-border" />
                    <span className="text-[10px] text-muted-foreground">Livre</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* ── Section 3: Extrato ── */}
          <div className="xl:col-span-3">
            <h2 className="text-sm font-semibold text-foreground mb-3">Extrato do Mês</h2>
            <Card className="shadow-none border-border">
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {propImoveis.map((im, idx) => {
                    const rep = propRepasses.find((r) => r.imovelId === im.id);
                    if (!rep) return null;
                    return (
                      <div key={im.id} className="p-4">
                        {/* Property header */}
                        <div className="flex items-center gap-3 mb-3">
                          <img
                            src={im.foto}
                            alt={im.nome}
                            className="h-8 w-12 rounded object-cover shrink-0"
                          />
                          <div>
                            <p className="text-sm font-semibold text-foreground">{im.nome}</p>
                            <p className="text-[11px] text-muted-foreground">{im.bairro} · {im.cidade}</p>
                          </div>
                          <div
                            className="ml-auto h-2 w-2 rounded-full"
                            style={{ backgroundColor: IMOVEL_COLORS[idx % IMOVEL_COLORS.length] }}
                          />
                        </div>
                        {/* Breakdown */}
                        <div className="space-y-1.5 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Receita bruta</span>
                            <span className="font-medium text-foreground">{fmt(rep.receitaBruta)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Taxa gestora ({prop.taxaGestora}%)</span>
                            <span className="font-medium text-destructive">− {fmt(rep.taxaGestora)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Despesas (limpeza/manutenção)</span>
                            <span className="font-medium text-destructive">− {fmt(rep.despesasImovel)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Despesas fixas (cond./internet)</span>
                            <span className="font-medium text-destructive">− {fmt(rep.despesasFixas)}</span>
                          </div>
                          <div className="flex justify-between items-center pt-1.5 border-t border-border">
                            <span className="font-semibold text-foreground">Repasse líquido</span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">{fmt(rep.repasse)}</span>
                          </div>
                        </div>
                        {/* Mini stats */}
                        <div className="mt-3 flex gap-4 text-[11px] text-muted-foreground">
                          <span>{rep.noitesOcupadas} noites</span>
                          <span>ADR {fmt(rep.adr)}</span>
                          <span>{rep.ocupacao}% ocupação</span>
                        </div>
                      </div>
                    );
                  })}
                  {/* Total */}
                  <div className="px-4 py-3 bg-emerald-50/50 dark:bg-emerald-950/10">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-sm font-bold text-foreground">Total Repasse</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Previsão de depósito: dia 10 de {proximoMes}
                        </p>
                      </div>
                      <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{fmt(totalRepasse)}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* ── Section 4: Histórico ── */}
        <div>
          <h2 className="text-sm font-semibold text-foreground mb-3">Histórico de Repasses</h2>

          <Card className="shadow-none border-border mb-4">
            <CardContent className="p-5">
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={history} barSize={36} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis
                      dataKey="mes"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      tickFormatter={fmtAxis}
                      width={40}
                    />
                    <Tooltip content={<BarTooltip />} />
                    <Bar dataKey="repasse" name="Repasse líquido" radius={[4, 4, 0, 0]}>
                      {history.map((entry) => (
                        <Cell
                          key={entry.mesValue}
                          fill={entry.mesValue === selectedMes ? "#10b981" : "#6366f1"}
                          opacity={entry.mesValue === selectedMes ? 1 : 0.55}
                        />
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
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Mês</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Receita Bruta</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Despesas</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Taxa Gestora</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Repasse</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Ocupação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {[...history].reverse().map((row) => (
                      <tr
                        key={row.mesValue}
                        className={cn(
                          "transition-colors hover:bg-accent/40",
                          row.mesValue === selectedMes && "bg-accent/60"
                        )}
                      >
                        <td className="px-4 py-3 font-medium text-foreground">
                          {row.mes}{" "}
                          <span className="text-muted-foreground font-normal">
                            {row.mesValue.split("-")[0].slice(2)}
                          </span>
                          {row.mesValue === selectedMes && (
                            <span className="ml-2 inline-flex items-center rounded-full bg-foreground/10 px-1.5 py-0.5 text-[10px] font-medium">
                              atual
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right text-foreground">{fmt(row.bruto)}</td>
                        <td className="px-4 py-3 text-right text-destructive">− {fmt(row.despesas)}</td>
                        <td className="px-4 py-3 text-right text-destructive">− {fmt(row.taxa)}</td>
                        <td className="px-4 py-3 text-right font-semibold text-emerald-600 dark:text-emerald-400">{fmt(row.repasse)}</td>
                        <td className="px-4 py-3 text-right">
                          <span className={cn(
                            "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
                            row.ocupacao >= 80
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400"
                              : row.ocupacao >= 60
                              ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400"
                              : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400"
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

      </main>
    </div>
  );
}
