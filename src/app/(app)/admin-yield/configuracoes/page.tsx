"use client";

import { useState, useEffect } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ListChecks, Plus, GripVertical, Pencil, Trash2, Check, X,
  ToggleLeft, ToggleRight, ShieldCheck, KeyRound, UserPlus, Eye, EyeOff,
} from "lucide-react";
import {
  fetchAdmins,
  fetchProprietarioTarefaTemplates, insertProprietarioTarefaTemplate,
  updateProprietarioTarefaTemplate, deleteProprietarioTarefaTemplate,
  fetchReservaTarefaTemplates, insertReservaTarefaTemplate,
  updateReservaTarefaTemplate, deleteReservaTarefaTemplate,
  type ProprietarioTarefaTemplate,
  type ReservaTarefaTemplate,
} from "@/lib/queries";
import { useAdminAuth } from "@/contexts/admin-auth-context";
import {
  gatilhoLabels,
  categoriaLabels,
  type TarefaGatilho,
  type TarefaCategoria,
} from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase";
import { PageLoader } from "@/components/ui/loader";
import { cn } from "@/lib/utils";

/* ─── Gestão de Admins ────────────────────────────────── */
type AdminListItem = { id: string; nome: string; email: string; createdAt: string }

function AdminsCard({ currentAdminId }: { currentAdminId: string }) {
  const [admins, setAdmins]       = useState<AdminListItem[]>([])
  const [loading, setLoading]     = useState(true)
  const [view, setView]           = useState<"list" | "newAdmin" | "changePass">("list")

  // Novo admin
  const [novoNome,  setNovoNome]  = useState("")
  const [novoEmail, setNovoEmail] = useState("")
  const [novaSenha, setNovaSenha] = useState("")
  const [showNova,  setShowNova]  = useState(false)

  // Trocar senha
  const [senhaAtual,     setSenhaAtual]     = useState("")
  const [senhaNova,      setSenhaNova]      = useState("")
  const [senhaConfirm,   setSenhaConfirm]   = useState("")
  const [showAtual,      setShowAtual]      = useState(false)
  const [showNova2,      setShowNova2]      = useState(false)

  const [saving, setSaving] = useState(false)
  const [msg,    setMsg]    = useState<{ type: "ok" | "err"; text: string } | null>(null)

  function reset() {
    setNovoNome(""); setNovoEmail(""); setNovaSenha("")
    setSenhaAtual(""); setSenhaNova(""); setSenhaConfirm("")
    setMsg(null); setView("list")
  }

  async function load() {
    try { setAdmins(await fetchAdmins()) } catch { /* ignore */ }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  async function handleCreateAdmin() {
    // A gestora não define a senha de ninguém: convida, e a pessoa cria a
    // dela por email. Ver src/app/api/admin/admins/route.ts.
    if (!novoNome.trim() || !novoEmail.trim()) {
      setMsg({ type: "err", text: "Preenche nome e email." }); return
    }
    setSaving(true); setMsg(null)
    try {
      const res = await fetch("/api/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: novoNome, email: novoEmail }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? "Erro ao convidar admin.")
      await load(); reset()
      setMsg({ type: "ok", text: "Convite enviado. A pessoa define a senha por email." })
    } catch (e: any) { setMsg({ type: "err", text: e.message ?? "Erro ao convidar admin." }) }
    finally { setSaving(false) }
  }

  async function handleChangePass() {
    if (!senhaAtual || !senhaNova || !senhaConfirm) {
      setMsg({ type: "err", text: "Preenche todos os campos." }); return
    }
    if (senhaNova.length < 8) {
      setMsg({ type: "err", text: "Nova senha deve ter pelo menos 8 caracteres." }); return
    }
    if (senhaNova !== senhaConfirm) {
      setMsg({ type: "err", text: "Nova senha e confirmação não coincidem." }); return
    }
    setSaving(true); setMsg(null)
    try {
      const { data: sessao } = await supabase.auth.getUser()
      const email = sessao.user?.email
      if (!email) throw new Error("Sessão expirada. Entre novamente.")

      // updateUser não pede a senha atual — confirmamos reautenticando,
      // senão quem apanhasse a sessão aberta trocava a senha do dono.
      const { error: erroAtual } = await supabase.auth.signInWithPassword({
        email, password: senhaAtual,
      })
      if (erroAtual) throw new Error("Senha atual incorreta.")

      const { error } = await supabase.auth.updateUser({ password: senhaNova })
      if (error) throw new Error(error.message)

      reset(); setMsg({ type: "ok", text: "Senha alterada com sucesso." })
    } catch (e: any) { setMsg({ type: "err", text: e.message ?? "Erro ao alterar senha." }) }
    finally { setSaving(false) }
  }

  async function handleDelete(id: string, nome: string) {
    if (!confirm(`Remover admin "${nome}"? Esta acção não pode ser desfeita.`)) return
    try {
      const res = await fetch(`/api/admin/admins?id=${encodeURIComponent(id)}`, { method: "DELETE" })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? "Erro ao remover admin.")
      await load()
    } catch (e: any) { setMsg({ type: "err", text: e.message ?? "Erro ao remover admin." }) }
  }

  return (
    <Card className="border-border shadow-none">
      <CardHeader className="px-5 pt-5 pb-4 border-b border-border">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-[18px] w-[18px] shrink-0 text-brand-accent" strokeWidth={1.5} />
            <div>
              <CardTitle className="text-sm font-semibold uppercase tracking-[0.1em] text-muted-foreground">Gestão de Admins</CardTitle>
              <CardDescription className="text-[12px] mt-0.5">
                Cria novos admins e gere senhas de acesso
              </CardDescription>
            </div>
          </div>
          {view === "list" && (
            <div className="flex gap-2">
              <button onClick={() => { setView("changePass"); setMsg(null) }}
                className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[12px] font-medium text-muted-foreground hover:bg-muted transition-colors">
                <KeyRound className="h-3.5 w-3.5" /> Trocar senha
              </button>
              <button onClick={() => { setView("newAdmin"); setMsg(null) }}
                className="flex items-center gap-1.5 rounded-full bg-foreground px-3.5 py-1.5 text-[12px] font-medium text-background hover:opacity-80 transition-opacity">
                <UserPlus className="h-3.5 w-3.5" /> Novo admin
              </button>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="px-5 py-4 space-y-4">
        {/* Mensagem de feedback */}
        {msg && (
          <div className={cn("rounded-lg px-4 py-2.5 text-[13px] font-medium",
            msg.type === "ok" ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
            {msg.text}
          </div>
        )}

        {/* Lista de admins */}
        {view === "list" && (
          <div className="rounded-lg border border-border overflow-hidden">
            {loading ? (
              <div className="py-8"><PageLoader /></div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60">Nome</th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60">Email</th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60">Criado em</th>
                    <th className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {admins.map((a) => (
                    <tr key={a.id} className="group">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-medium text-foreground">{a.nome}</span>
                          {a.id === currentAdminId && (
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">Você</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[13px] text-muted-foreground">{a.email}</td>
                      <td className="px-4 py-3 text-[12px] text-muted-foreground">
                        {new Date(a.createdAt).toLocaleDateString("pt-BR")}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {a.id !== currentAdminId && (
                          <button onClick={() => handleDelete(a.id, a.nome)}
                            className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Formulário — Novo admin */}
        {view === "newAdmin" && (
          <div className="space-y-3">
            <p className="text-[13px] font-semibold text-foreground">Novo administrador</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground/60">Nome</label>
                <input value={novoNome} onChange={e => setNovoNome(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] text-foreground outline-none focus:ring-1 focus:ring-primary/30"
                  placeholder="Pedro Fonseca" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground/60">Email</label>
                <input value={novoEmail} onChange={e => setNovoEmail(e.target.value)}
                  type="email"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] text-foreground outline-none focus:ring-1 focus:ring-primary/30"
                  placeholder="admin@yieldgestao.com.br" />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground/60">Senha (mín. 8 caracteres)</label>
              <div className="relative">
                <input value={novaSenha} onChange={e => setNovaSenha(e.target.value)}
                  type={showNova ? "text" : "password"}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 pr-10 text-[13px] text-foreground outline-none focus:ring-1 focus:ring-primary/30"
                  placeholder="••••••••" />
                <button type="button" onClick={() => setShowNova(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showNova ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={reset} className="rounded-full border border-border px-4 py-2 text-[13px] font-medium text-muted-foreground hover:bg-muted transition-colors">
                Cancelar
              </button>
              <button onClick={handleCreateAdmin} disabled={saving}
                className="rounded-full bg-foreground px-4 py-2 text-[13px] font-medium text-background hover:opacity-80 disabled:opacity-50 transition-opacity">
                {saving ? "A criar…" : "Criar admin"}
              </button>
            </div>
          </div>
        )}

        {/* Formulário — Trocar senha */}
        {view === "changePass" && (
          <div className="space-y-3">
            <p className="text-[13px] font-semibold text-foreground">Alterar a minha senha</p>
            {[
              { label: "Senha actual", val: senhaAtual, set: setSenhaAtual, show: showAtual, setShow: setShowAtual },
              { label: "Nova senha (mín. 8 caracteres)", val: senhaNova, set: setSenhaNova, show: showNova2, setShow: setShowNova2 },
              { label: "Confirmar nova senha", val: senhaConfirm, set: setSenhaConfirm, show: showNova2, setShow: setShowNova2 },
            ].map((f, i) => (
              <div key={i} className="space-y-1.5">
                <label className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground/60">{f.label}</label>
                <div className="relative">
                  <input value={f.val} onChange={e => f.set(e.target.value)}
                    type={f.show ? "text" : "password"}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 pr-10 text-[13px] text-foreground outline-none focus:ring-1 focus:ring-primary/30"
                    placeholder="••••••••" />
                  <button type="button" onClick={() => f.setShow((v: boolean) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {f.show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            ))}
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={reset} className="rounded-full border border-border px-4 py-2 text-[13px] font-medium text-muted-foreground hover:bg-muted transition-colors">
                Cancelar
              </button>
              <button onClick={handleChangePass} disabled={saving}
                className="rounded-full bg-foreground px-4 py-2 text-[13px] font-medium text-background hover:opacity-80 disabled:opacity-50 transition-opacity">
                {saving ? "A alterar…" : "Alterar senha"}
              </button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

/* ─── Cores por categoria ─────────────────────────────── */
const categoriaCores: Record<TarefaCategoria, string> = {
  gestao:     "bg-info-soft text-info border-info/20",
  limpeza:    "bg-success-soft text-success border-success/20",
  manutencao: "bg-warning-soft text-warning border-warning/20",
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
  tarefa: ReservaTarefaTemplate;
  onToggle: (id: string) => void;
  onUpdate: (t: ReservaTarefaTemplate) => void;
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
      <GripVertical aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground/25" />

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

/* ─── Proprietário Template Row ───────────────────────── */
function PropTemplateRow({
  template,
  onToggle,
  onUpdate,
  onDelete,
}: {
  template: ProprietarioTarefaTemplate;
  onToggle: (id: string) => void;
  onUpdate: (id: string, payload: Partial<{ nome: string; responsavel: string; ativo: boolean }>) => void;
  onDelete: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ nome: template.nome, responsavel: template.responsavel });

  function save() {
    onUpdate(template.id, draft);
    setEditing(false);
  }
  function cancel() {
    setDraft({ nome: template.nome, responsavel: template.responsavel });
    setEditing(false);
  }

  if (editing) {
    return (
      <div className="rounded-lg border border-foreground/20 bg-muted/30 p-3 space-y-2.5">
        <input
          className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-[13px] text-foreground outline-none focus:border-foreground/30 transition-colors"
          value={draft.nome}
          onChange={(e) => setDraft({ ...draft, nome: e.target.value })}
          placeholder="Nome da tarefa"
        />
        <div>
          <label className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-1 block">Responsável</label>
          <input
            className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground outline-none focus:border-foreground/30 transition-colors"
            value={draft.responsavel}
            onChange={(e) => setDraft({ ...draft, responsavel: e.target.value })}
            placeholder="Nome do responsável"
          />
        </div>
        <div className="flex items-center justify-end gap-2 pt-1">
          <button onClick={cancel} className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium text-muted-foreground hover:bg-muted transition-colors">
            <X className="h-3 w-3" /> Cancelar
          </button>
          <button onClick={save} className="flex items-center gap-1.5 rounded-md bg-foreground px-3 py-1.5 text-[12px] font-medium text-background hover:opacity-80 transition-opacity">
            <Check className="h-3 w-3" /> Salvar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-muted/40 group", !template.ativo && "opacity-50")}>
      <GripVertical aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground/25" />
      <div className="flex-1 min-w-0">
        <p className={cn("text-[13px] font-medium text-foreground", !template.ativo && "line-through")}>
          {template.nome}
        </p>
        {template.responsavel && (
          <p className="text-[11px] text-muted-foreground mt-0.5">{template.responsavel}</p>
        )}
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <button onClick={() => onToggle(template.id)} className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors" title={template.ativo ? "Desativar" : "Ativar"}>
          {template.ativo
            ? <ToggleRight className="h-4 w-4 text-[var(--color-chart-1)]" />
            : <ToggleLeft className="h-4 w-4" />
          }
        </button>
        <button onClick={() => setEditing(true)} className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors" title="Editar">
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button onClick={() => onDelete(template.id)} className="p-1 rounded text-muted-foreground hover:text-destructive transition-colors" title="Remover">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

/* ─── Page ─────────────────────────────────────────────── */
export default function ConfiguracoesPage() {
  const { currentAdmin } = useAdminAuth();
  const [templates, setTemplates] = useState<ReservaTarefaTemplate[]>([]);
  const [adicionando, setAdicionando] = useState(false);

  // Proprietário templates
  const [propTemplates, setPropTemplates] = useState<ProprietarioTarefaTemplate[]>([]);
  const [propAdicionando, setPropAdicionando] = useState(false);
  const [propNova, setPropNova] = useState({ nome: "", responsavel: "" });

  const [nova, setNova] = useState<{ nome: string; gatilho: TarefaGatilho; categoria: TarefaCategoria; responsavel: string }>({
    nome: "",
    gatilho: "confirmacao",
    categoria: "gestao",
    responsavel: "",
  });

  useEffect(() => {
    fetchReservaTarefaTemplates().then(setTemplates).catch(() => {});
    fetchProprietarioTarefaTemplates().then(setPropTemplates).catch(() => {});
  }, []);

  async function toggleAtivo(id: string) {
    const t = templates.find((x) => x.id === id);
    if (!t) return;
    await updateReservaTarefaTemplate(id, { ativo: !t.ativo });
    setTemplates((ts) => ts.map((x) => x.id === id ? { ...x, ativo: !x.ativo } : x));
  }
  async function updateTarefa(updated: ReservaTarefaTemplate) {
    await updateReservaTarefaTemplate(updated.id, {
      nome: updated.nome,
      gatilho: updated.gatilho,
      categoria: updated.categoria,
      responsavel: updated.responsavel,
    });
    setTemplates((ts) => ts.map((t) => t.id === updated.id ? updated : t));
  }
  async function deleteTarefa(id: string) {
    await deleteReservaTarefaTemplate(id);
    setTemplates((ts) => ts.filter((t) => t.id !== id));
  }
  async function adicionarTarefa() {
    if (!nova.nome.trim()) return;
    const ordem = templates.length + 1;
    await insertReservaTarefaTemplate({
      nome: nova.nome.trim(),
      gatilho: nova.gatilho,
      categoria: nova.categoria,
      responsavel: nova.responsavel.trim(),
      ativo: true,
      ordem,
    });
    const updated = await fetchReservaTarefaTemplates();
    setTemplates(updated);
    setNova({ nome: "", gatilho: "confirmacao", categoria: "gestao", responsavel: "" });
    setAdicionando(false);
  }

  // ── Proprietário template handlers ──
  async function togglePropAtivo(id: string) {
    const t = propTemplates.find((x) => x.id === id);
    if (!t) return;
    await updateProprietarioTarefaTemplate(id, { ativo: !t.ativo });
    setPropTemplates((ts) => ts.map((x) => x.id === id ? { ...x, ativo: !x.ativo } : x));
  }
  async function updatePropTemplate(id: string, payload: Partial<{ nome: string; responsavel: string; ativo: boolean }>) {
    await updateProprietarioTarefaTemplate(id, payload);
    setPropTemplates((ts) => ts.map((x) => x.id === id ? { ...x, ...payload } : x));
  }
  async function deletePropTemplate(id: string) {
    await deleteProprietarioTarefaTemplate(id);
    setPropTemplates((ts) => ts.filter((x) => x.id !== id));
  }
  async function adicionarPropTemplate() {
    if (!propNova.nome.trim()) return;
    const ordem = propTemplates.length + 1;
    await insertProprietarioTarefaTemplate({ nome: propNova.nome.trim(), responsavel: propNova.responsavel.trim(), ordem });
    const updated = await fetchProprietarioTarefaTemplates();
    setPropTemplates(updated);
    setPropNova({ nome: "", responsavel: "" });
    setPropAdicionando(false);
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
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        breadcrumb="Sistema"
        title="Configurações"
        description="Gerencie as configurações operacionais da plataforma"
      />

      <main className="min-h-0 flex-1 overflow-auto p-6 space-y-5 max-w-3xl">

        {/* Gestão de Admins */}
        {currentAdmin && <AdminsCard currentAdminId={currentAdmin.id} />}

        {/* Checklist Template */}
        <Card className="border-border shadow-none">
          <CardHeader className="px-5 pt-5 pb-4 border-b border-border">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <ListChecks className="mt-0.5 h-[18px] w-[18px] shrink-0 text-brand-accent" strokeWidth={1.5} />
                <div>
                  <CardTitle className="text-sm font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Template de Checklist
                  </CardTitle>
                  <CardDescription className="text-[12px] mt-0.5">
                    Tarefas geradas automaticamente em cada nova reserva confirmada ·{" "}
                    <span className="font-medium text-foreground">{ativas} ativas</span> de {templates.length}
                  </CardDescription>
                </div>
              </div>
              <Button size="sm" className="shrink-0" onClick={() => setAdicionando(true)}>
                <Plus className="h-3.5 w-3.5" />
                Nova Tarefa
              </Button>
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

        {/* Proprietário Onboarding Template */}
        <Card className="border-border shadow-none">
          <CardHeader className="px-5 pt-5 pb-4 border-b border-border">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <UserPlus className="mt-0.5 h-[18px] w-[18px] shrink-0 text-brand-accent" strokeWidth={1.5} />
                <div>
                  <CardTitle className="text-sm font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Template de Onboarding de Proprietários
                  </CardTitle>
                  <CardDescription className="text-[12px] mt-0.5">
                    Tarefas criadas automaticamente ao adicionar um novo proprietário ·{" "}
                    <span className="font-medium text-foreground">{propTemplates.filter((t) => t.ativo).length} ativas</span> de {propTemplates.length}
                  </CardDescription>
                </div>
              </div>
              <Button size="sm" className="shrink-0" onClick={() => setPropAdicionando(true)}>
                <Plus className="h-3.5 w-3.5" />
                Nova Tarefa
              </Button>
            </div>
          </CardHeader>

          <CardContent className="px-3 py-4 space-y-3">
            {/* Adicionar nova */}
            {propAdicionando && (
              <div className="rounded-lg border border-foreground/20 bg-muted/30 p-3 space-y-2.5">
                <p className="text-[12px] font-semibold text-foreground px-1">Nova tarefa de onboarding</p>
                <input
                  autoFocus
                  className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-[13px] text-foreground outline-none focus:border-foreground/30 transition-colors"
                  value={propNova.nome}
                  onChange={(e) => setPropNova({ ...propNova, nome: e.target.value })}
                  placeholder="Nome da tarefa"
                  onKeyDown={(e) => e.key === "Enter" && adicionarPropTemplate()}
                />
                <div>
                  <label className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground/60 mb-1 block">Responsável</label>
                  <input
                    className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground outline-none focus:border-foreground/30"
                    value={propNova.responsavel}
                    onChange={(e) => setPropNova({ ...propNova, responsavel: e.target.value })}
                    placeholder="Nome (opcional)"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button onClick={() => setPropAdicionando(false)} className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium text-muted-foreground hover:bg-muted transition-colors">
                    <X className="h-3 w-3" /> Cancelar
                  </button>
                  <button onClick={adicionarPropTemplate} className="flex items-center gap-1.5 rounded-md bg-foreground px-3 py-1.5 text-[12px] font-medium text-background hover:opacity-80 transition-opacity">
                    <Check className="h-3 w-3" /> Adicionar
                  </button>
                </div>
              </div>
            )}

            {propTemplates.length === 0 && !propAdicionando ? (
              <div className="flex flex-col items-center py-10 text-center">
                <ListChecks className="h-8 w-8 text-muted-foreground/30 mb-2" />
                <p className="text-[13px] text-muted-foreground">Nenhuma tarefa no template</p>
                <p className="text-[11.5px] text-muted-foreground/60 mt-0.5">Clique em "Nova Tarefa" para começar</p>
              </div>
            ) : (
              <div className="space-y-0.5">
                {propTemplates.map((t) => (
                  <PropTemplateRow
                    key={t.id}
                    template={t}
                    onToggle={togglePropAtivo}
                    onUpdate={updatePropTemplate}
                    onDelete={deletePropTemplate}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

      </main>
    </div>
  );
}
