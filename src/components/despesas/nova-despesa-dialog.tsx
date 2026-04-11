"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { insertDespesa, type ImoveiRow } from "@/lib/queries";

interface Props {
  imoveis: ImoveiRow[];
  defaultImovelId?: string;
  onSuccess?: () => void;
}

const CATEGORIAS: { value: string; label: string }[] = [
  { value: "taxa_plataforma", label: "Taxa de Plataforma" },
  { value: "condominio",      label: "Condomínio" },
  { value: "internet",        label: "Internet" },
  { value: "limpeza",         label: "Limpeza" },
  { value: "manutencao",      label: "Manutenção" },
  { value: "outros",          label: "Outros" },
];

const EMPTY = {
  imovel_id: "",
  categoria: "outros",
  descricao: "",
  valor: "",
  data: new Date().toISOString().slice(0, 10),
};

export function NovaDespesaDialog({ imoveis, defaultImovelId, onSuccess }: Props) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...EMPTY, imovel_id: defaultImovelId ?? "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function set(k: keyof typeof EMPTY, v: string | null) {
    setForm((f) => ({ ...f, [k]: v ?? "" }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!form.imovel_id) {
      setError("Seleciona um imóvel.");
      return;
    }
    if (!form.descricao.trim()) {
      setError("Descrição é obrigatória.");
      return;
    }
    if (!form.valor || parseFloat(form.valor) <= 0) {
      setError("Valor deve ser maior que zero.");
      return;
    }
    if (!form.data) {
      setError("Data é obrigatória.");
      return;
    }

    setSaving(true);
    try {
      await insertDespesa({
        imovel_id: form.imovel_id,
        categoria: form.categoria,
        descricao: form.descricao.trim(),
        valor: parseFloat(form.valor),
        data: form.data,
      });
      setOpen(false);
      setForm({ ...EMPTY, imovel_id: defaultImovelId ?? "" });
      onSuccess?.();
    } catch (err: any) {
      setError(err?.message ?? "Erro ao guardar despesa.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-[12.5px] font-medium text-background hover:opacity-80 transition-opacity"
      >
        <Plus className="h-3.5 w-3.5" />
        Nova Despesa
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[15px]">Nova Despesa</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 pt-1">
            {/* Imóvel */}
            <div className="space-y-1.5">
              <Label className="text-xs">Imóvel *</Label>
              <Select value={form.imovel_id} onValueChange={(v) => set("imovel_id", v)}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="Selecionar imóvel" />
                </SelectTrigger>
                <SelectContent>
                  {imoveis.map((im) => (
                    <SelectItem key={im.id ?? im.nome} value={im.id ?? ""}>{im.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Categoria */}
            <div className="space-y-1.5">
              <Label className="text-xs">Categoria *</Label>
              <Select value={form.categoria} onValueChange={(v) => set("categoria", v)}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIAS.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Descrição */}
            <div className="space-y-1.5">
              <Label className="text-xs">Descrição *</Label>
              <Input
                className="h-9 text-sm"
                placeholder="Ex: Limpeza pós check-out"
                value={form.descricao}
                onChange={(e) => set("descricao", e.target.value)}
              />
            </div>

            {/* Valor / Data */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Valor (R$) *</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  className="h-9 text-sm"
                  placeholder="0,00"
                  value={form.valor}
                  onChange={(e) => set("valor", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Data *</Label>
                <Input
                  type="date"
                  className="h-9 text-sm"
                  value={form.data}
                  onChange={(e) => set("data", e.target.value)}
                />
              </div>
            </div>

            {error && <p className="text-xs text-destructive font-medium">{error}</p>}

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? "A guardar…" : "Lançar Despesa"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
