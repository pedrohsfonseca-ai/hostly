"use client";

/**
 * Painel do dia da limpeza: limpo, atrasado, com problema. E o cadastro das
 * diaristas e demais terceiros que a escala usa.
 */
import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/loader";

interface Limpeza {
  id: string;
  data: string;
  janela_inicio: string;
  janela_fim: string;
  status: string;
  situacao: string;
  valor: number | null;
  qa_motivo: string | null;
  token: string;
  imoveis: { nome: string; bairro: string } | null;
  terceiros: { id: string; nome: string; telefone: string } | null;
}

interface Terceiro {
  id: string;
  nome: string;
  telefone: string;
  tipo: string;
  bairros: string[];
  capacidade_dia: number;
  valor_padrao: number | null;
  ativo: boolean;
}

const SITUACAO: Record<string, { rotulo: string; variante: "success" | "warning" | "danger" | "info" | "outline" | "secondary" }> = {
  limpo: { rotulo: "Limpo", variante: "success" },
  em_qa: { rotulo: "Em revisão", variante: "info" },
  em_andamento: { rotulo: "Limpando", variante: "info" },
  agendado: { rotulo: "Agendado", variante: "outline" },
  atrasado: { rotulo: "Atrasado", variante: "danger" },
  com_problema: { rotulo: "Com problema", variante: "danger" },
  sem_diarista: { rotulo: "Sem diarista", variante: "warning" },
  cancelado: { rotulo: "Cancelado", variante: "secondary" },
};

const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Fortaleza" });

function FormTerceiro({ aoSalvar }: { aoSalvar: () => void }) {
  const [f, setF] = useState({ nome: "", telefone: "", tipo: "diarista", bairros: "", capacidade_dia: "3", valor_padrao: "" });
  const [msg, setMsg] = useState<string | null>(null);
  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch("/api/terceiros", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const c = await r.json();
    if (!r.ok) return setMsg(c.error ?? "Falha");
    setMsg("Salvo.");
    setF({ nome: "", telefone: "", tipo: "diarista", bairros: "", capacidade_dia: "3", valor_padrao: "" });
    aoSalvar();
  }
  return (
    <form onSubmit={salvar} className="grid grid-cols-1 gap-2 rounded-xl border border-border bg-card p-4 sm:grid-cols-2">
      <Input placeholder="Nome" value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} className="h-11" />
      <Input placeholder="WhatsApp com DDD" value={f.telefone} onChange={(e) => setF({ ...f, telefone: e.target.value })} className="h-11" inputMode="tel" />
      <select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })} className="h-11 rounded-lg border border-border bg-background px-3 text-sm">
        <option value="diarista">Diarista</option>
        <option value="lavanderia">Lavanderia</option>
        <option value="faz_tudo">Faz-tudo</option>
        <option value="vistoria">Vistoria</option>
        <option value="chaveiro">Chaveiro</option>
      </select>
      <Input placeholder="Bairros (separados por vírgula)" value={f.bairros} onChange={(e) => setF({ ...f, bairros: e.target.value })} className="h-11" />
      <Input placeholder="Limpezas por dia" value={f.capacidade_dia} onChange={(e) => setF({ ...f, capacidade_dia: e.target.value })} className="h-11" inputMode="numeric" />
      <Input placeholder="Valor por tarefa (R$)" value={f.valor_padrao} onChange={(e) => setF({ ...f, valor_padrao: e.target.value })} className="h-11" inputMode="decimal" />
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" size="lg"><Plus /> Cadastrar</Button>
        {msg && <span className="text-sm text-muted-foreground">{msg}</span>}
      </div>
    </form>
  );
}

export default function LimpezasPage() {
  const [limpezas, setLimpezas] = useState<Limpeza[] | null>(null);
  const [terceiros, setTerceiros] = useState<Terceiro[]>([]);
  const [aPagar, setAPagar] = useState(0);
  const [mostrarForm, setMostrarForm] = useState(false);

  const carregar = useCallback(async () => {
    const [l, t] = await Promise.all([fetch("/api/limpezas", { cache: "no-store" }), fetch("/api/terceiros", { cache: "no-store" })]);
    const cl = await l.json();
    const ct = await t.json();
    setLimpezas(cl.limpezas ?? []);
    setAPagar(cl.aPagar ?? 0);
    setTerceiros(ct.terceiros ?? []);
  }, []);

  useEffect(() => {
    carregar();
    const t = setInterval(carregar, 60_000);
    return () => clearInterval(t);
  }, [carregar]);

  async function atribuir(limpezaId: string, terceiroId: string) {
    if (!terceiroId) return;
    await fetch(`/api/limpezas/${limpezaId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acao: "atribuir", terceiro_id: terceiroId }) });
    carregar();
  }

  const diaristas = terceiros.filter((t) => t.tipo === "diarista" && t.ativo);
  const porDia = (limpezas ?? []).reduce<Record<string, Limpeza[]>>((acc, l) => ((acc[l.data] ??= []).push(l), acc), {});

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHeader
        title="Limpezas"
        breadcrumb="Operação"
        description={`A pagar a terceiros: R$ ${aPagar.toFixed(2).replace(".", ",")}`}
        actions={<Button variant="outline" size="icon" onClick={carregar} aria-label="Atualizar"><RefreshCw /></Button>}
      />
      <main className="flex-1 overflow-y-auto px-3 py-4 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-6">
          {!limpezas && <Spinner />}
          {limpezas && limpezas.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma limpeza hoje nem amanhã.</p>}
          {Object.entries(porDia).map(([dia, itens]) => (
            <section key={dia} className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{dia.slice(8, 10)}/{dia.slice(5, 7)}</h2>
              {itens.map((l) => {
                const s = SITUACAO[l.situacao] ?? SITUACAO.agendado;
                return (
                  <article key={l.id} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-foreground">{l.imoveis?.nome}</p>
                        <p className="text-xs text-muted-foreground">{hora(l.janela_inicio)} às {hora(l.janela_fim)} · {l.terceiros?.nome ?? "sem diarista"}</p>
                      </div>
                      <Badge variant={s.variante}>{s.rotulo}</Badge>
                    </div>
                    {l.qa_motivo && l.status !== "aprovada" && <p className="text-xs text-body">{l.qa_motivo}</p>}
                    <div className="flex flex-wrap items-center gap-2">
                      {["a_escalar", "convidada"].includes(l.status) && diaristas.length > 0 && (
                        <select defaultValue="" onChange={(e) => atribuir(l.id, e.target.value)} className="h-9 rounded-lg border border-border bg-background px-2 text-sm">
                          <option value="" disabled>Atribuir diarista</option>
                          {diaristas.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
                        </select>
                      )}
                      <a href={`/campo/limpeza/${l.token}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                        <ExternalLink className="size-3" /> Página da diarista
                      </a>
                    </div>
                  </article>
                );
              })}
            </section>
          ))}

          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Terceiros ({terceiros.length})</h2>
              <Button variant="outline" size="sm" onClick={() => setMostrarForm(!mostrarForm)}><Plus /> Novo</Button>
            </div>
            {mostrarForm && <FormTerceiro aoSalvar={carregar} />}
            {terceiros.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-sm">
                <div>
                  <p className="font-medium text-foreground">{t.nome} <span className="text-xs text-muted-foreground">· {t.tipo.replace("_", "-")}</span></p>
                  <p className="text-xs text-muted-foreground">{t.bairros.join(", ") || "todos os bairros"} · até {t.capacidade_dia}/dia{t.valor_padrao != null ? ` · R$ ${Number(t.valor_padrao).toFixed(2).replace(".", ",")}` : ""}</p>
                </div>
                {!t.ativo && <Badge variant="secondary">Inativo</Badge>}
              </div>
            ))}
          </section>
        </div>
      </main>
    </div>
  );
}
