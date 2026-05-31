"use client";

import { useState, useEffect, type FormEvent } from "react";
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
import { insertImovel, updateImovel, type ProprietarioRow, type ImoveiRow } from "@/lib/queries";
import { cn } from "@/lib/utils";

const PLATAFORMAS = ["Airbnb", "Booking", "Direto"] as const;

type FormState = {
  nome: string;
  cidade: string;
  bairro: string;
  proprietario_id: string;
  status: string;
  plataformas: string[];
  diaria: string;
  valorImovel: string;
  foto: string;
};

const EMPTY: FormState = {
  nome: "",
  cidade: "",
  bairro: "",
  proprietario_id: "",
  status: "disponivel",
  plataformas: ["Airbnb"],
  diaria: "",
  valorImovel: "",
  foto: "",
};

interface Props {
  proprietarios: ProprietarioRow[];
  onSuccess?: () => void;
  // Edit mode — pass imovel + control open state from outside
  imovel?: ImoveiRow;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function AdicionarImovelDialog({
  proprietarios,
  onSuccess,
  imovel,
  open: controlledOpen,
  onOpenChange,
}: Props) {
  const isEditMode   = !!imovel;
  const isControlled = controlledOpen !== undefined;

  const [internalOpen, setInternalOpen] = useState(false);
  const open    = isControlled ? (controlledOpen ?? false) : internalOpen;
  const setOpen = isControlled
    ? (v: boolean) => onOpenChange?.(v)
    : setInternalOpen;

  const [form,   setForm]   = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");

  // Pre-fill when opening in edit mode
  useEffect(() => {
    if (!open) return;
    if (imovel) {
      setForm({
        nome:           imovel.nome ?? "",
        cidade:         imovel.cidade ?? "",
        bairro:         imovel.bairro ?? "",
        proprietario_id: imovel.proprietarioId ?? "",
        status:         imovel.status ?? "disponivel",
        plataformas:    imovel.plataformas?.length
                          ? imovel.plataformas
                          : imovel.plataforma ? [imovel.plataforma] : [],
        diaria:         imovel.diaria      != null ? String(imovel.diaria)      : "",
        valorImovel:    imovel.valorImovel != null ? String(imovel.valorImovel) : "",
        foto:           imovel.foto ?? "",
      });
    } else {
      setForm(EMPTY);
    }
    setError("");
  }, [open, imovel]);

  function setField(k: keyof FormState, v: string | null) {
    setForm((f) => ({ ...f, [k]: v ?? "" }));
  }

  function togglePlataforma(p: string) {
    setForm((f) => ({
      ...f,
      plataformas: f.plataformas.includes(p)
        ? f.plataformas.filter((x) => x !== p)
        : [...f.plataformas, p],
    }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!form.nome.trim() || !form.cidade.trim() || !form.bairro.trim()) {
      setError("Nome, cidade e bairro são obrigatórios.");
      return;
    }
    if (form.plataformas.length === 0) {
      setError("Seleciona pelo menos uma plataforma.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nome:            form.nome.trim(),
        cidade:          form.cidade.trim(),
        bairro:          form.bairro.trim(),
        proprietario_id: form.proprietario_id || null,
        status:          form.status,
        plataforma:      form.plataformas[0] ?? null, // backwards compat
        plataformas:     form.plataformas,
        diaria:          form.diaria      ? parseFloat(form.diaria)      : null,
        valor_imovel:    form.valorImovel ? parseFloat(form.valorImovel) : null,
        foto:            form.foto.trim() || null,
      };

      if (isEditMode && imovel?.id) {
        await updateImovel(imovel.id, payload);
      } else {
        await insertImovel(payload);
      }

      setOpen(false);
      if (!isEditMode) setForm(EMPTY);
      onSuccess?.();
    } catch (err: any) {
      setError(err?.message ?? "Erro ao guardar imóvel.");
    } finally {
      setSaving(false);
    }
  }

  const dialogEl = (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[15px]">
            {isEditMode ? "Editar Imóvel" : "Adicionar Imóvel"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* Nome */}
          <div className="space-y-1.5">
            <Label className="text-xs">Nome *</Label>
            <Input
              className="h-9 text-sm"
              placeholder="Ex: Estúdio Deluxe Centro"
              value={form.nome}
              onChange={(e) => setField("nome", e.target.value)}
            />
          </div>

          {/* Cidade / Bairro */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Cidade *</Label>
              <Input
                className="h-9 text-sm"
                placeholder="Ex: João Pessoa"
                value={form.cidade}
                onChange={(e) => setField("cidade", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Bairro *</Label>
              <Input
                className="h-9 text-sm"
                placeholder="Ex: Manaíra"
                value={form.bairro}
                onChange={(e) => setField("bairro", e.target.value)}
              />
            </div>
          </div>

          {/* Proprietário */}
          <div className="space-y-1.5">
            <Label className="text-xs">Proprietário</Label>
            <Select
              value={form.proprietario_id}
              onValueChange={(v) => setField("proprietario_id", v)}
            >
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="Sem proprietário" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Sem proprietário</SelectItem>
                {proprietarios.map((p) => (
                  <SelectItem key={p.id ?? p.nome} value={p.id ?? ""}>
                    {p.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Plataformas — multi-select pills */}
          <div className="space-y-1.5">
            <Label className="text-xs">Plataformas</Label>
            <div className="flex gap-2 flex-wrap">
              {PLATAFORMAS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePlataforma(p)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-[12px] font-medium transition-colors",
                    form.plataformas.includes(p)
                      ? "bg-foreground text-background border-foreground"
                      : "border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Status */}
          <div className="space-y-1.5">
            <Label className="text-xs">Status</Label>
            <Select value={form.status} onValueChange={(v) => setField("status", v)}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="disponivel">Disponível</SelectItem>
                <SelectItem value="ocupado">Ocupado</SelectItem>
                <SelectItem value="limpeza">Limpeza</SelectItem>
                <SelectItem value="manutencao">Manutenção</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Diária + Valor Imóvel */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Diária média (R$)</Label>
              <Input
                type="number" min="0" step="0.01"
                className="h-9 text-sm" placeholder="0,00"
                value={form.diaria}
                onChange={(e) => setField("diaria", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Valor do imóvel (R$)</Label>
              <Input
                type="number" min="0" step="1000"
                className="h-9 text-sm" placeholder="Ex: 350000"
                value={form.valorImovel}
                onChange={(e) => setField("valorImovel", e.target.value)}
              />
            </div>
          </div>

          {/* Foto URL */}
          <div className="space-y-1.5">
            <Label className="text-xs">URL da foto</Label>
            <Input
              className="h-9 text-sm" placeholder="https://..."
              value={form.foto}
              onChange={(e) => setField("foto", e.target.value)}
            />
          </div>

          {error && <p className="text-xs text-destructive font-medium">{error}</p>}

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? "A guardar…" : isEditMode ? "Salvar alterações" : "Adicionar Imóvel"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );

  // Controlled (edit mode from outside) — just the dialog, no trigger button
  if (isControlled) return dialogEl;

  // Uncontrolled (add mode from header) — trigger button + dialog
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-[13px] font-medium text-background transition-opacity hover:opacity-80"
      >
        <Plus className="h-3.5 w-3.5" />
        Adicionar Imóvel
      </button>
      {dialogEl}
    </>
  );
}
