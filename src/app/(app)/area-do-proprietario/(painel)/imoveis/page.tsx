"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Building2, MapPin, Star } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Stat, StatGrid } from "@/components/ui/stat";
import { Money } from "@/components/ui/money";
import { Meter } from "@/components/ui/meter";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/loader";
import { SectionHeading } from "@/components/ui/typography";

import { useAuth } from "@/contexts/auth-context";
import {
  fetchProprietarios,
  fetchRepassesMensais,
  fetchImoveis,
  type ProprietarioRow,
  type RepasseRow,
  type ImoveiRow,
} from "@/lib/queries";
import { computeOwnerPropertyBreakdown, mesLabel } from "@/lib/owner-data";

const STATUS: Record<string, { label: string; variant: "success" | "warning" | "danger" | "info" }> = {
  ocupado: { label: "Ocupado", variant: "success" },
  disponivel: { label: "Disponível", variant: "info" },
  limpeza: { label: "Limpeza", variant: "warning" },
  manutencao: { label: "Manutenção", variant: "danger" },
  ativo: { label: "Ativo", variant: "success" },
  inativo: { label: "Inativo", variant: "danger" },
};

export default function ProprietarioImoveisPage() {
  const { currentOwner } = useAuth();
  const mesAtual = new Date().toISOString().slice(0, 7);

  const [proprietarios, setProprietarios] = useState<ProprietarioRow[]>([]);
  const [repasses, setRepasses] = useState<RepasseRow[]>([]);
  const [imoveis, setImoveis] = useState<ImoveiRow[]>([]);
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

  const properties = useMemo(
    () => (owner ? computeOwnerPropertyBreakdown(repasses, imoveis, owner, mesAtual) : []),
    [repasses, imoveis, owner, mesAtual]
  );

  /** Agregado de carteira — a listagem não tinha totalizador nenhum. */
  const total = useMemo(
    () =>
      properties.reduce(
        (acc, p) => ({
          receita: acc.receita + p.receitaBruta,
          repasse: acc.repasse + p.repasse,
          ocupacao: acc.ocupacao + p.ocupacao,
          noites: acc.noites + p.noitesOcupadas,
        }),
        { receita: 0, repasse: 0, ocupacao: 0, noites: 0 }
      ),
    [properties]
  );
  const ocupacaoMedia = properties.length
    ? Math.round(total.ocupacao / properties.length)
    : 0;

  if (loading) return <PageLoader />;

  if (error || !owner) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <EmptyState
          icon={Building2}
          title="Não foi possível carregar os imóveis"
          description={error ?? undefined}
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
        breadcrumb="Carteira"
        title="Meus Imóveis"
        description={`${properties.length} ${properties.length === 1 ? "imóvel" : "imóveis"} sob gestão da Yield.`}
      />

      <main className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-12 px-6 pb-16 lg:px-12">
          {properties.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="Nenhum imóvel associado"
              description="Assim que a gestora associar um imóvel à sua conta, ele aparece aqui com o desempenho do mês."
            />
          ) : (
            <>
              {/* Totalizador de carteira */}
              <div className="border-y border-border py-7">
                <StatGrid cols={4}>
                  <Stat label="Receita da carteira" value={total.receita} format="currency" size="sm" />
                  <Stat label="Repasse total" value={total.repasse} format="currency" size="sm" />
                  <Stat label="Ocupação média" value={ocupacaoMedia} format="percent" size="sm" />
                  <Stat label="Noites ocupadas" value={total.noites} format="number" size="sm" />
                </StatGrid>
              </div>

              <section className="flex flex-col gap-7">
                <SectionHeading
                  variant="editorial"
                  eyebrow={mesLabel(mesAtual)}
                  title="Desempenho por imóvel"
                  description="Cada ativo da sua carteira, com o resultado do mês corrente."
                />

                <div className="grid gap-6 sm:grid-cols-2">
                  {properties.map((p) => {
                    const cfg = STATUS[p.status] ?? { label: p.status, variant: "info" as const };
                    return (
                      <Link
                        key={p.id}
                        href={`/area-do-proprietario/imoveis/${p.id}`}
                        className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card transition-all duration-(--dur-base) ease-(--ease-out-quart) hover:-translate-y-0.5 hover:shadow-raised"
                      >
                        {/* Proporção fixa 4:3 e tratamento quente da imagem
                            (saturate .92) — o card antes era o card de
                            marketplace genérico, com 16:9 e dois badges
                            sobrepostos à foto. */}
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
                          {p.foto ? (
                            <Image
                              src={p.foto}
                              alt=""
                              fill
                              sizes="(max-width: 640px) 100vw, 520px"
                              className="object-cover transition-transform duration-(--dur-slow) ease-(--ease-out-quart) group-hover:scale-[1.03]"
                              style={{ filter: "saturate(0.92) contrast(1.02)" }}
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center">
                              <Building2 className="h-8 w-8 text-brand-accent/30" strokeWidth={1.5} />
                            </div>
                          )}
                        </div>

                        <div className="flex flex-1 flex-col gap-4 p-5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 flex-col gap-1">
                              <h3 className="truncate text-base font-semibold text-foreground">
                                {p.nome}
                              </h3>
                              <span className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-accent" strokeWidth={1.5} />
                                {p.bairro}
                                {p.cidade && ` · ${p.cidade}`}
                              </span>
                            </div>
                            <Badge variant={cfg.variant}>{cfg.label}</Badge>
                          </div>

                          <div className="grid grid-cols-3 gap-4 border-t border-border pt-4">
                            <div className="flex flex-col gap-1">
                              <span className="text-2xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                                Receita
                              </span>
                              <Money value={p.receitaBruta} size="base" />
                            </div>
                            <div className="flex flex-col gap-1">
                              <span className="text-2xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                                Repasse
                              </span>
                              <Money value={p.repasse} size="base" />
                            </div>
                            <div className="flex flex-col gap-1">
                              <span className="text-2xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                                Diária
                              </span>
                              <Money value={p.adr} size="base" />
                            </div>
                          </div>

                          <Meter
                            label="Ocupação no mês"
                            value={p.ocupacao}
                            showValue
                            tone="beige"
                          />

                          <div className="mt-auto flex items-center justify-between gap-3 pt-1">
                            {p.avaliacao != null ? (
                              <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                <Star className="h-3.5 w-3.5 fill-brand-accent text-brand-accent" />
                                <span className="nums font-medium text-foreground">{p.avaliacao}</span>
                              </span>
                            ) : (
                              <span />
                            )}
                            <span className="flex items-center gap-1.5 text-sm font-medium text-brand-accent">
                              Ver detalhes
                              <ArrowRight
                                className="h-3.5 w-3.5 transition-transform duration-(--dur-base) group-hover:translate-x-0.5"
                                strokeWidth={1.5}
                              />
                            </span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
