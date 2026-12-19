"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Spinner } from "@/components/ui/loader";
import { Badge } from "@/components/ui/badge";

interface Linha {
  id: string;
  nome: string;
  bairro: string;
  percentual: number;
  faltando: string[];
  atualizado_em: string | null;
}

export default function ManuaisPage() {
  const [linhas, setLinhas] = useState<Linha[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/manuais").then(async (r) => {
      const c = await r.json();
      if (!r.ok) setErro(c.error ?? "Falha");
      else setLinhas(c.imoveis);
    });
  }, []);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHeader title="Manuais dos imóveis" breadcrumb="Gestão" description="O agente de atendimento só responde o que está aqui. Sem fonte, ele escala para vocês." />
      <main className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-2xl flex-col gap-2">
          {!linhas && !erro && <Spinner />}
          {erro && <p className="text-sm text-danger">{erro}</p>}
          {linhas?.map((l) => (
            <Link key={l.id} href={`/admin-yield/manuais/${l.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 hover:bg-muted/50">
              <div className="flex flex-col">
                <span className="font-semibold text-foreground">{l.nome}</span>
                <span className="text-xs text-muted-foreground">{l.faltando.length ? `Falta: ${l.faltando.join(", ").replaceAll("_", " ")}` : "Completo"}</span>
              </div>
              <Badge variant={l.percentual === 100 ? "success" : l.percentual >= 50 ? "warning" : "danger"}>{l.percentual}%</Badge>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
