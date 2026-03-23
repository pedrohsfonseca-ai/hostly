"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ListChecks,
  Plus,
  GripVertical,
  Pencil,
  Trash2,
  Check,
  X,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import {
  tarefaTemplates as templateInicial,
  gatilhoLabels,
  categoriaLabels,
  type TarefaTemplate,
  type TarefaGatilho,
  type TarefaCategoria,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";

/* ─── Cores por categoria ─────────────────────────────── */
const categoriaCores: Record<TarefaCategoria, string> = {
  gestao:     "bg-[var(--color-chart-3)]/10 text-[oklch(0.42_0.18_250)] border-[var(--color-chart-3)]/20",
  limpeza:    "bg-[var(--color-chart-1)]/10 text-[oklch(0.42_0.17_160)] border-[var(--color-chart-1)]/20",
  manutencao: "bg-[var(--color-chart-2)]/10 text-[oklch(0.52_0.16_85)] border-[var(--color-chart-2)]/20",
};

const GATILHOS: TarefaGatilho[] = [
  "confirmacao",
  "1d_antes_checkin",
  "dia_checkin",
  "1d_antes_checkout",
  "dia_checkout",
];
const CATEGORIAS: TarefaCategoria[] = ["gestao", "limpeza", "manutencao"];

/* ─── Inline Edit Row ─────────────────────────────────── */
function TarefaRow({
  tarefa,
  onToggle,
  onUpdate,
  onDelete,
}: {
  tarefa: TarefaTemplate;
  onToggle: (id: string) => void;
  onUpdate: (t: TarefaTemplate) => void;
  onDelete: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(tarefa);

  function save() {
    onUpdate(draft);
    setEditing(false);
  }
  function cancel() {
    setDraft(tarefa);
    setEditing(false);
  }

  if (editing) {
    return (
      <div className="rounded-lg border border-foreground/20 bg-muted/30 p-3 space-y-2.5">
        {/* Nome */}
        <input
          className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-[13px] text-foreground outline-none focus:border-foreground/30 transition-colors"
          value={draft.nome}
          onChange={(e) => setDraft({ ...draft, nome: e.target.value })}
          placeholder="Nome da tarefa"
        />
        <div className="grid grid-cols-3 gap-2">
          {/* Gatilho */}
          <div>
            <label className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-1 block">
              Gatilho
            </label>
            <select
              className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground outline-none"
              value={draft.gatilho}
              onChange={(e) => setDraft({ ...draft, gatilho: e.target.value as TarefaGatilho })}
            >
              {GATILHOS.map((g) => (
                <option key={g} value={g}>{gatilhoLabels[g]}</option>
              ))}
            </select>
          </div>
          {/* Categoria */}
          <div>
            <label className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-1 block">
              Categoria
            </label>
            <select
              className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground outline-none"
              value={draft.categoria}
              onChange={(e) => setDraft({ ...draft, categoria: e.target.value as TarefaCategoria })}
            >
              {CATEGORIAS.map((c) => (
                <option key={c} value={c}>{categoriaLabels[c]}</option>
              ))}
            </select>
          </div>
          {/* Responsável */}
          <div>
            <label className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-1 block">
              Responsável
            </label>
            <input
              className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground outline-none focus:border-foreground/30 transition-colors"
              value={draft.responsavel}
              onChange={(e) => setDraft({ ...draft, responsavel: e.target.value })}
              placeholder="Nome do responsável"
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            onClick={cancel}
            className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium text-muted-foreground hover:bg-muted transition-colors"
          >
            <X className="h-3 w-3" /> Cancelar
          </button>
          <button
            onClick={save}
            className="flex items-center gap-1.5 rounded-md bg-foreground px-3 py-1.5 text-[12px] font-medium text-background hover:opacity-80 transition-opacity"
          >
            <Check className="h-3 w-3" /> Salvar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-muted/40 group",
        !tarefa.ativo && "opacity-50"
      )}
    >
      <GripVertical className="h-4 w-4 text-muted-foreground/30 shrink-0 cursor-grab" />

      <div className="flex-1 min-w-0">
        <p className={cn("text-[13px] font-medium text-foreground", !tarefa.ativo && "line-through")}>
          {tarefa.nome}
        </p>
        <p className="text-[11px] text-muted-foreground mt-0.5">
          {gatilhoLabels[tarefa.gatilho]} · {tarefa.responsavel}
        </p>
      </div>

      <Badge
        variant="outline"
        className={cn("text-[10px] font-medium shrink-0", categoriaCores[tarefa.categoria])}
      >
        {categoriaLabels[tarefa.categoria]}
      </Badge>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <button
          onClick={() => onToggle(tarefa.id)}
          className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors"
          title={tarefa.ativo ? "Desativar" : "Ativar"}
        >
          {tarefa.ativo
            ? <ToggleRight className="h-4 w-4 text-[var(--color-chart-1)]" />
            : <ToggleLeft className="h-4 w-4" />
          }
        </button>
        <button
          onClick={() => setEditing(true)}
          className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors"
          title="Editar"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => onDelete(tarefa.id)}
          className="p-1 rounded text-muted-foreground hover:text-destructive transition-colors"
          title="Remover"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

/* ─── Page ─────────────────────────────────────────────── */
export default function ConfiguracoesPage() {
  const [templates, setTemplates] = useState<TarefaTemplate[]>(templateInicial);
  const [adicionando, setAdicionando] = useState(false);
  const [nova, setNova] = useState<Partial<TarefaTemplate>>({
    nome: "",
    gatilho: "confirmacao",
    categoria: "gestao",
    responsavel: "",
    ativo: true,
  });

  function toggleAtivo(id: string) {
    setTemplates((ts) => ts.map((t) => t.id === id ? { ...t, ativo: !t.ativo } : t));
  }
  function updateTarefa(updated: TarefaTemplate) {
    setTemplates((ts) => ts.map((t) => t.id === updated.id ? updated : t));
  }
  function deleteTarefa(id: string) {
    setTemplates((ts) => ts.filter((t) => t.id !== id));
  }
  function adicionarTarefa() {
    if (!nova.nome?.trim()) return;
    const newT: TarefaTemplate = {
      id: `t${Date.now()}`,
      nome: nova.nome!,
      gatilho: nova.gatilho as TarefaGatilho,
      categoria: nova.categoria as TarefaCategoria,
      responsavel: nova.responsavel || "—",
      ativo: true,
    };
    setTemplates((ts) => [...ts, newT]);
    setNova({ nome: "", gatilho: "confirmacao", categoria: "gestao", responsavel: "", ativo: true });
    setAdicionando(false);
  }

  // Group by gatilho order
  const gatilhoOrder: TarefaGatilho[] = [
    "confirmacao",
    "1d_antes_checkin",
    "dia_checkin",
    "1d_antes_checkout",
    "dia_checkout",
  ];

  const grouped = gatilhoOrder.map((g) => ({
    gatilho: g,
    tarefas: templates.filter((t) => t.gatilho === g),
  })).filter((g) => g.tarefas.length > 0);

  const ativas = templates.filter((t) => t.ativo).length;

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        breadcrumb="Admin"
        title="Configurações"
        description="Gerencie as configurações operacionais da plataforma"
      />

      <main className="flex-1 overflow-auto p-6 space-y-5 max-w-3xl">

        {/* Checklist Template */}
        <Card className="border-border shadow-none">
          <CardHeader className="px-5 pt-5 pb-4 border-b border-border">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted mt-0.5">
                  <ListChecks className="h-4 w-4 text-muted-foreground" />
                </div>
                <div>
                  <CardTitle className="text-[14px] font-semibold text-foreground">
                    Template de Checklist
                  </CardTitle>
                  <CardDescription className="text-[12px] mt-0.5">
                    Tarefas geradas automaticamente em cada nova reserva confirmada ·{" "}
                    <span className="font-medium text-foreground">{ativas} ativas</span> de {templates.length}
                  </CardDescription>
                </div>
              </div>
              <button
                onClick={() => setAdicionando(true)}
                className="flex items-center gap-1.5 rounded-full bg-foreground px-3.5 py-1.5 text-[12px] font-medium text-background hover:opacity-80 transition-opacity shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Nova Tarefa
              </button>
            </div>
          </CardHeader>

          <CardContent className="px-3 py-4 space-y-5">

            {/* Adicionar nova */}
            {adicionando && (
              <div className="rounded-lg border border-foreground/20 bg-muted/30 p-3 space-y-2.5">
                <p className="text-[12px] font-semibold text-foreground px-1">Nova tarefa</p>
                <input
                  autoFocus
                  className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-[13px] text-foreground outline-none focus:border-foreground/30 transition-colors"
                  value={nova.nome}
                  onChange={(e) => setNova({ ...nova, nome: e.target.value })}
                  placeholder="Nome da tarefa"
                  onKeyDown={(e) => e.key === "Enter" && adicionarTarefa()}
                />
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-1 block">Gatilho</label>
                    <select
                      className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground outline-none"
                      value={nova.gatilho}
                      onChange={(e) => setNova({ ...nova, gatilho: e.target.value as TarefaGatilho })}
                    >
                      {GATILHOS.map((g) => <option key={g} value={g}>{gatilhoLabels[g]}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-1 block">Categoria</label>
                    <select
                      className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground outline-none"
                      value={nova.categoria}
                      onChange={(e) => setNova({ ...nova, categoria: e.target.value as TarefaCategoria })}
                    >
                      {CATEGORIAS.map((c) => <option key={c} value={c}>{categoriaLabels[c]}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-1 block">Responsável</label>
                    <input
                      className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground outline-none focus:border-foreground/30"
                      value={nova.responsavel}
                      onChange={(e) => setNova({ ...nova, responsavel: e.target.value })}
                      placeholder="Nome"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    onClick={() => setAdicionando(false)}
                    className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium text-muted-foreground hover:bg-muted transition-colors"
                  >
                    <X className="h-3 w-3" /> Cancelar
                  </button>
                  <button
                    onClick={adicionarTarefa}
                    className="flex items-center gap-1.5 rounded-md bg-foreground px-3 py-1.5 text-[12px] font-medium text-background hover:opacity-80 transition-opacity"
                  >
                    <Check className="h-3 w-3" /> Adicionar
                  </button>
                </div>
              </div>
            )}

            {/* Grouped by gatilho */}
            {grouped.map(({ gatilho, tarefas }) => (
              <div key={gatilho}>
                <div className="flex items-center gap-2 px-2 mb-1.5">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground/60">
                    {gatilhoLabels[gatilho]}
                  </span>
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-[10px] text-muted-foreground/40">{tarefas.length}</span>
                </div>
                <div className="space-y-0.5">
                  {tarefas.map((t) => (
                    <TarefaRow
                      key={t.id}
                      tarefa={t}
                      onToggle={toggleAtivo}
                      onUpdate={updateTarefa}
                      onDelete={deleteTarefa}
                    />
                  ))}
                </div>
              </div>
            ))}

            {templates.length === 0 && (
              <div className="flex flex-col items-center py-10 text-center">
                <ListChecks className="h-8 w-8 text-muted-foreground/30 mb-2" />
                <p className="text-[13px] text-muted-foreground">Nenhuma tarefa no template</p>
                <p className="text-[11.5px] text-muted-foreground/60 mt-0.5">
                  Clique em "Nova Tarefa" para começar
                </p>
              </div>
            )}
          </CardContent>
        </Card>

      </main>
    </div>
  );
}
