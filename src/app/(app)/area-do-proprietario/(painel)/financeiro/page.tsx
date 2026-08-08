"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Receipt, Wallet } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Money } from "@/components/ui/money";
import { SectionHeading } from "@/components/ui/typography";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/loader";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DRETable } from "@/components/financeiro/dre-table";
import { MonthSelect } from "@/components/financeiro/month-select";

import { useAuth } from "@/contexts/auth-context";
import {
  getMesOptions,
  mesLabel,
  computeOwnerKPIs,
  computeOwnerDRE,
} from "@/lib/owner-data";
import {
  fetchProprietarios,
  fetchRepassesMensais,
  fetchImoveis,
  fetchDespesasByImoveis,
  type ProprietarioRow,
  type RepasseRow,
  type ImoveiRow,
  type DespesaOwnerRow,
} from "@/lib/queries";
import { fmtDate } from "@/lib/format-utils";

/**
 * Extrato do mês.
 *
 * Esta página era uma cópia degradada do dashboard: o mesmo selector de
 * mês copiado byte-a-byte, o mesmo tooltip, o mesmo gráfico de área e o
 * mesmo DRE — só que com KPIs sem variação, ou seja, menos informação
 * pela mesma tinta.
 *
 * Aqui ela tem um trabalho próprio: é o LIVRO-RAZÃO. Zero KPI, zero
 * gráfico (isso vive na Visão Geral). Demonstrativo + lançamentos +
 * histórico de repasses, com os números alinhados como num extrato
 * bancário.
 */

const CATEGORIA_LABEL: Record<string, string> = {
  limpeza: "Limpeza",
  manutencao: "Manutenção",
  condominio: "Condomínio",
  internet: "Internet",
  taxa_plataforma: "Taxa de plataforma",
  outros: "Outros",
};

const STATUS_VARIANT = {
  pago: "success",
  pendente: "warning",
  atrasado: "danger",
} as const;

export default function ProprietarioFinanceiroPage() {
  const { currentOwner } = useAuth();

  const defaultMes = new Date().toISOString().slice(0, 7);
  const [selectedMes, setSelectedMes] = useState(defaultMes);

  const [proprietarios, setProprietarios] = useState<ProprietarioRow[]>([]);
  const [repasses, setRepasses] = useState<RepasseRow[]>([]);
  const [imoveis, setImoveis] = useState<ImoveiRow[]>([]);
  const [despesas, setDespesas] = useState<DespesaOwnerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchProprietarios(), fetchRepassesMensais(), fetchImoveis()])
      .then(([props, reps, ims]) => {
        setProprietarios(props);
        setRepasses(reps);
        setImoveis(ims);
      })
      .catch(() => setError("Erro ao carregar dados"))
      .finally(() => setLoading(false));
  }, []);

  const owner = useMemo<ProprietarioRow | null>(
    () =>
      proprietarios.length > 0
        ? proprietarios.find((p) => p.id === currentOwner?.id) ?? currentOwner
        : currentOwner,
    [proprietarios, currentOwner]
  );

  const ownerImovelIds = useMemo(
    () => imoveis.filter((im) => owner?.imoveisIds?.includes(im.id)).map((im) => im.id),
    [imoveis, owner]
  );

  useEffect(() => {
    if (ownerImovelIds.length === 0) return;
    fetchDespesasByImoveis(ownerImovelIds, selectedMes)
      .then(setDespesas)
      .catch(() => setDespesas([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerImovelIds.join(","), selectedMes]);

  const mesOptions = getMesOptions();
  const currentMesLabel =
    mesOptions.find((m) => m.value === selectedMes)?.label ?? mesLabel(selectedMes);
  const mesNome = currentMesLabel.split(" de ")[0];

  const kpis = useMemo(
    () => (owner ? computeOwnerKPIs(repasses, owner, selectedMes) : null),
    [repasses, owner, selectedMes]
  );
  const dre = useMemo(
    () => (owner ? computeOwnerDRE(repasses, owner, selectedMes) : []),
    [repasses, owner, selectedMes]
  );

  /** Histórico de repasses agregado por mês, mais recente primeiro. */
  const historico = useMemo(() => {
    if (!owner) return [];
    const porMes = new Map<
      string,
      { mes: string; receita: number; repasse: number; status: keyof typeof STATUS_VARIANT }
    >();
    for (const r of repasses) {
      if (!owner.imoveisIds.includes(r.imovelId)) continue;
      const cur = porMes.get(r.mes) ?? {
        mes: r.mes,
        receita: 0,
        repasse: 0,
        status: "pago" as keyof typeof STATUS_VARIANT,
      };
      cur.receita += r.receitaBruta;
      cur.repasse += r.repasse;
      if (r.repasseStatus === "atrasado") cur.status = "atrasado";
      else if (r.repasseStatus === "pendente" && cur.status !== "atrasado")
        cur.status = "pendente";
      porMes.set(r.mes, cur);
    }
    return [...porMes.values()].sort((a, b) => b.mes.localeCompare(a.mes)).slice(0, 12);
  }, [repasses, owner]);

  const despesasDoMes = useMemo(
    () => [...despesas].sort((a, b) => b.data.localeCompare(a.data)),
    [despesas]
  );
  const totalLancamentos = despesasDoMes.reduce((s, d) => s + d.valor, 0);
  const nomePorImovel = useMemo(
    () => new Map(imoveis.map((im) => [im.id, im.nome])),
    [imoveis]
  );

  if (loading) return <PageLoader />;

  if (error || !owner || !kpis) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <EmptyState
          icon={Wallet}
          title="Não foi possível carregar o extrato"
          description={error ?? "Os dados ficam disponíveis após o primeiro fecho mensal."}
          action={
            <Button variant="outline" onClick={() => window.location.reload()}>
              Tentar novamente
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        variant="owner"
        breadcrumb="Extrato"
        title="Financeiro"
        description="O detalhe de cada valor do mês: demonstrativo, lançamentos e o histórico dos seus repasses."
        actions={
          <MonthSelect options={mesOptions} value={selectedMes} onChange={setSelectedMes} />
        }
      />

      <main className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-14 px-6 pb-16 lg:px-12">
          {/* ── Demonstrativo ───────────────────────────────── */}
          <section className="flex flex-col gap-6">
            <SectionHeading
              variant="editorial"
              eyebrow={currentMesLabel}
              title="Demonstrativo do mês"
              action={
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link href={`/area-do-proprietario/relatorio/${selectedMes}`} />}
                >
                  Relatório completo
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </Button>
              }
            />
            <DRETable lines={dre} variant="report" showPercent />
          </section>

          {/* ── Lançamentos ─────────────────────────────────── */}
          <section className="flex flex-col gap-6">
            <SectionHeading
              variant="editorial"
              eyebrow={`${despesasDoMes.length} lançamento${despesasDoMes.length === 1 ? "" : "s"}`}
              title={`Despesas de ${mesNome}`}
              description="Cada despesa lançada nos seus imóveis no período, com data e categoria."
            />

            {despesasDoMes.length === 0 ? (
              <EmptyState
                icon={Receipt}
                title="Nenhuma despesa no período"
                description="Quando houver limpeza, manutenção ou despesa fixa lançada, ela aparece aqui."
              />
            ) : (
              <div className="overflow-hidden rounded-xl border border-border">
                <Table variant="report" density="comfortable">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Descrição</TableHead>
                      <TableHead>Imóvel</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead align="right">Valor</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {despesasDoMes.map((d) => (
                      <TableRow key={d.id}>
                        <TableCell className="text-muted-foreground nums">
                          {fmtDate(d.data)}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">
                          {d.descricao}
                        </TableCell>
                        <TableCell className="max-w-[220px] truncate text-body">
                          {nomePorImovel.get(d.imovelId) ?? "—"}
                        </TableCell>
                        <TableCell>
                          <span className="text-body">
                            {CATEGORIA_LABEL[d.categoria] ?? d.categoria}
                          </span>
                        </TableCell>
                        <TableCell align="right">
                          <Money value={d.valor} size="sm" />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow>
                      <TableCell colSpan={4} className="text-foreground">
                        Total do período
                      </TableCell>
                      <TableCell align="right">
                        <Money value={totalLancamentos} size="base" />
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </div>
            )}
          </section>

          {/* ── Histórico de repasses ───────────────────────── */}
          <section className="flex flex-col gap-6">
            <SectionHeading
              variant="editorial"
              eyebrow="Histórico"
              title="Repasses"
              description="Os últimos fechamentos mensais e o estado de cada pagamento."
            />

            {historico.length === 0 ? (
              <EmptyState
                icon={Wallet}
                title="Sem repasses fechados"
                description="O primeiro repasse aparece aqui após o fecho do mês."
              />
            ) : (
              <div className="overflow-hidden rounded-xl border border-border">
                <Table variant="report" density="comfortable">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mês</TableHead>
                      <TableHead align="right">Receita bruta</TableHead>
                      <TableHead align="right">Repasse</TableHead>
                      <TableHead align="right">Margem</TableHead>
                      <TableHead align="right">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {historico.map((h) => {
                      const margem =
                        h.receita > 0 ? Math.round((h.repasse / h.receita) * 100) : 0;
                      const atual = h.mes === selectedMes;
                      return (
                        <TableRow
                          key={h.mes}
                          className={atual ? "bg-highlight-soft/50" : undefined}
                        >
                          <TableCell
                            className={cnMes(atual)}
                          >
                            {mesLabel(h.mes)}
                          </TableCell>
                          <TableCell align="right">
                            <Money value={h.receita} size="sm" tone="muted" />
                          </TableCell>
                          <TableCell align="right">
                            <Money value={h.repasse} size="sm" />
                          </TableCell>
                          <TableCell align="right" className="text-body">
                            {margem}%
                          </TableCell>
                          <TableCell align="right">
                            <Badge variant={STATUS_VARIANT[h.status]}>{h.status}</Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

function cnMes(atual: boolean) {
  return atual
    ? "font-semibold text-foreground first-letter:uppercase"
    : "text-body first-letter:uppercase";
}
