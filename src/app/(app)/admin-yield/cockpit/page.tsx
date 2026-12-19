"use client";

/**
 * Cockpit: fila única de aprovação. Pensado para o celular: um item por
 * cartão, motivo e fonte visíveis, aprovar, editar ou assumir em um toque.
 */
import { useCallback, useEffect, useState } from "react";
import { Check, Pencil, Hand, X, RefreshCw, Inbox } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/loader";
import { cn } from "@/lib/utils";

interface Fonte {
  chave: string;
  rotulo: string;
  trecho: string;
}

interface Item {
  id: string;
  criado_em: string;
  tipo: "mensagem" | "tarifa" | "limpeza" | "alerta";
  categoria: string;
  prioridade: number;
  risco: "baixo" | "medio" | "alto";
  titulo: string;
  resumo: string | null;
  motivo: string;
  fontes: Fonte[];
  conteudo_proposto: string | null;
  conteudo_final: string | null;
  status: string;
  agente: string;
  decidido_em: string | null;
  dados: { linhas?: { data: string; atual: number | null; proposto: number; minimo: number; motivo: string }[]; fotos?: { url: string; comodo: string; ok: boolean; motivo?: string }[] } & Record<string, unknown>;
  imoveis: { nome: string } | null;
  entidade: string | null;
  entidade_id: string | null;
}

const ROTULO_PRIORIDADE = ["Urgente", "Alta", "Normal", "Baixa"];
const VARIANTE_RISCO = { baixo: "success", medio: "warning", alto: "danger" } as const;
const ROTULO_TIPO = { mensagem: "Mensagem", tarifa: "Tarifas", limpeza: "Limpeza", alerta: "Alerta" };

function tempoRelativo(iso: string) {
  const min = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  return h < 24 ? `há ${h} h` : `há ${Math.round(h / 24)} d`;
}

function CartaoItem({ item, aoDecidir }: { item: Item; aoDecidir: (id: string) => void }) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(item.conteudo_proposto ?? "");
  const [enviando, setEnviando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const pendente = item.status === "pendente";

  async function decidir(acao: "aprovar" | "editar" | "rejeitar" | "assumir") {
    setEnviando(acao);
    setErro(null);
    try {
      const res = await fetch(`/api/cockpit/fila/${item.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao, texto: acao === "editar" ? texto : undefined }),
      });
      const corpo = await res.json();
      if (!res.ok) throw new Error(corpo.error ?? "Falha");
      aoDecidir(item.id);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha");
    } finally {
      setEnviando(null);
    }
  }

  return (
    <article
      className={cn(
        "flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs",
        item.prioridade === 0 && pendente ? "border-danger/50" : "border-border",
      )}
    >
      <header className="flex flex-wrap items-center gap-1.5">
        <Badge variant={item.prioridade === 0 ? "danger" : item.prioridade === 1 ? "warning" : "outline"}>
          {ROTULO_PRIORIDADE[item.prioridade]}
        </Badge>
        <Badge variant="secondary">{ROTULO_TIPO[item.tipo]}</Badge>
        <Badge variant={VARIANTE_RISCO[item.risco]}>Risco {item.risco}</Badge>
        <span className="ml-auto text-xs text-muted-foreground">{tempoRelativo(item.criado_em)}</span>
      </header>

      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold leading-snug text-foreground">{item.titulo}</h2>
        {item.resumo && <p className="whitespace-pre-line text-sm text-body">{item.resumo}</p>}
      </div>

      <p className="rounded-lg bg-muted/60 px-3 py-2 text-sm text-foreground">
        <span className="font-semibold">Por quê: </span>
        {item.motivo}
      </p>

      {item.fontes?.length > 0 && (
        <ul className="flex flex-col gap-1 text-xs text-muted-foreground">
          {item.fontes.map((f) => (
            <li key={f.chave}>
              <span className="font-semibold text-foreground">Fonte · {f.rotulo}:</span> {f.trecho}
            </li>
          ))}
        </ul>
      )}

      {item.dados?.linhas && item.dados.linhas.length > 0 && (
        <div className="max-h-64 overflow-auto rounded-lg border border-border">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-muted text-left">
              <tr>
                <th className="px-2 py-1.5">Data</th>
                <th className="px-2 py-1.5 text-right">Atual</th>
                <th className="px-2 py-1.5 text-right">Proposta</th>
                <th className="px-2 py-1.5 text-right">Mín.</th>
                <th className="px-2 py-1.5">Motivo</th>
              </tr>
            </thead>
            <tbody>
              {item.dados.linhas.map((l) => (
                <tr key={l.data} className="border-t border-border">
                  <td className="px-2 py-1 tabular-nums">{l.data.slice(8, 10)}/{l.data.slice(5, 7)}</td>
                  <td className="px-2 py-1 text-right tabular-nums text-muted-foreground">{l.atual ?? "-"}</td>
                  <td className="px-2 py-1 text-right font-semibold tabular-nums">{l.proposto}</td>
                  <td className="px-2 py-1 text-right tabular-nums">{l.minimo}</td>
                  <td className="px-2 py-1 text-muted-foreground">{l.motivo}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {item.entidade === "lote_tarifa" && item.entidade_id && (
            <a href={`/api/precos/lotes/${item.entidade_id}`} className="block border-t border-border px-2 py-1.5 text-xs text-brand-accent underline">
              Baixar CSV para lançar manualmente
            </a>
          )}
        </div>
      )}

      {item.dados?.fotos && item.dados.fotos.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {item.dados.fotos.map((f) => (
            <figure key={f.url} className="flex flex-col gap-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt={f.comodo} className={cn("aspect-square w-full rounded-md object-cover", !f.ok && "ring-2 ring-danger")} />
              <figcaption className="text-[11px] leading-tight text-muted-foreground">
                {f.comodo}{!f.ok && f.motivo ? `: ${f.motivo}` : ""}
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {item.conteudo_proposto != null && (
        editando ? (
          <Textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={6} className="text-base" autoFocus />
        ) : (
          <blockquote className="whitespace-pre-line rounded-lg border-l-2 border-brand-accent bg-background px-3 py-2 text-sm text-foreground">
            {item.conteudo_final ?? item.conteudo_proposto}
          </blockquote>
        )
      )}

      {erro && <p className="text-sm text-danger">{erro}</p>}

      {pendente ? (
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {editando ? (
            <>
              <Button size="lg" className="h-12" onClick={() => decidir("editar")} disabled={!!enviando || !texto.trim()}>
                {enviando === "editar" ? <Spinner /> : <Check />} Salvar e aprovar
              </Button>
              <Button size="lg" variant="outline" className="h-12" onClick={() => { setEditando(false); setTexto(item.conteudo_proposto ?? ""); }}>
                Cancelar
              </Button>
            </>
          ) : (
            <>
              <Button size="lg" className="h-12" onClick={() => decidir("aprovar")} disabled={!!enviando}>
                {enviando === "aprovar" ? <Spinner /> : <Check />} Aprovar
              </Button>
              {item.conteudo_proposto != null && (
                <Button size="lg" variant="outline" className="h-12" onClick={() => setEditando(true)} disabled={!!enviando}>
                  <Pencil /> Editar
                </Button>
              )}
              <Button size="lg" variant="outline" className="h-12" onClick={() => decidir("assumir")} disabled={!!enviando}>
                {enviando === "assumir" ? <Spinner /> : <Hand />} Assumir
              </Button>
              <Button size="lg" variant="ghost" className="h-12 text-muted-foreground" onClick={() => decidir("rejeitar")} disabled={!!enviando}>
                {enviando === "rejeitar" ? <Spinner /> : <X />} Rejeitar
              </Button>
            </>
          )}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          {item.status} {item.decidido_em ? tempoRelativo(item.decidido_em) : ""}
        </p>
      )}
    </article>
  );
}

export default function CockpitPage() {
  const [aba, setAba] = useState<"pendente" | "decididos">("pendente");
  const [itens, setItens] = useState<Item[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      const res = await fetch(`/api/cockpit/fila?status=${aba}`, { cache: "no-store" });
      const corpo = await res.json();
      if (!res.ok) throw new Error(corpo.error ?? "Falha ao carregar");
      setItens(corpo.itens);
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao carregar");
    } finally {
      setCarregando(false);
    }
  }, [aba]);

  useEffect(() => {
    setCarregando(true);
    carregar();
    const t = setInterval(carregar, 30_000);
    return () => clearInterval(t);
  }, [carregar]);

  const urgentes = itens.filter((i) => i.prioridade === 0).length;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHeader
        title="Cockpit"
        breadcrumb="Operação"
        description={aba === "pendente" ? `${itens.length} para decidir${urgentes ? `, ${urgentes} urgente(s)` : ""}` : "Últimas decisões"}
        actions={
          <Button variant="outline" size="icon" onClick={carregar} aria-label="Atualizar">
            <RefreshCw />
          </Button>
        }
      />
      <div className="flex gap-1 border-b border-border px-4 py-2">
        {(["pendente", "decididos"] as const).map((a) => (
          <button
            key={a}
            onClick={() => setAba(a)}
            className={cn("rounded-full px-3 py-1.5 text-sm font-medium", aba === a ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}
          >
            {a === "pendente" ? "Para decidir" : "Decididos"}
          </button>
        ))}
      </div>
      <main className="flex-1 overflow-y-auto px-3 py-4 sm:px-6">
        <div className="mx-auto flex max-w-2xl flex-col gap-3">
          {carregando && <div className="flex justify-center py-10"><Spinner /></div>}
          {erro && <p className="text-sm text-danger">{erro}</p>}
          {!carregando && !erro && itens.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
              <Inbox className="size-8" />
              <p>{aba === "pendente" ? "Nada esperando decisão." : "Nenhuma decisão ainda."}</p>
            </div>
          )}
          {itens.map((i) => (
            <CartaoItem key={i.id} item={i} aoDecidir={(id) => setItens((xs) => xs.filter((x) => x.id !== id))} />
          ))}
        </div>
      </main>
    </div>
  );
}
