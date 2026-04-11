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
import { insertImovel, type ProprietarioRow } from "@/lib/queries";

interface Props {
  proprietarios: ProprietarioRow[];
  onSuccess?: () => void;
}

const EMPTY = {
  nome: "",
  cidade: "",
  bairro: "",
  proprietario_id: "",
  status: "disponivel",
  plataforma: "Airbnb",
  diaria: "",
  foto: "",
};

export function AdicionarImovelDialog({ proprietarios, onSuccess }: Props) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function set(k: keyof typeof EMPTY, v: string | null) {
    setForm((f) => ({ ...f, [k]: v ?? "" }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!form.nome.trim() || !form.cidade.trim() || !form.bairro.trim()) {
      setError("Nome, cidade e bairro são obrigatórios.");
      return;
    }

    setSaving(true);
    try {
      await insertImovel({
        nome: form.nome.trim(),
        cidade: form.cidade.trim(),
        bairro: form.bairro.trim(),
        proprietario_id: form.proprietario_id || null,
        status: form.status,
        plataforma: form.plataforma || null,
        diaria: form.diaria ? parseFloat(form.diaria) : null,
        foto: form.foto.trim() || null,
      });
      setOpen(false);
      setForm(EMPTY);
      onSuccess?.();
    } catch (err: any) {
      setError(err?.message ?? "Erro ao guardar imóvel.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-[13px] font-medium text-background transition-opacity hover:opacity-80"
      >
        <Plus className="h-3.5 w-3.5" />
        Adicionar Imóvel
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[15px]">Adicionar Imóvel</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 pt-1">
            {/* Nome */}
            <div className="space-y-1.5">
              <Label className="text-xs">Nome *</Label>
              <Input
                className="h-9 text-sm"
                placeholder="Ex: Estúdio Deluxe Centro"
                value={form.nome}
                onChange={(e) => set("nome", e.target.value)}
              />
            </div>

            {/* Cidade / Bairro */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Cidade *</Label>
                <Input
                  className="h-9 text-sm"
                  placeholder="Ex: São Paulo"
                  value={form.cidade}
                  onChange={(e) => set("cidade", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Bairro *</Label>
                <Input
                  className="h-9 text-sm"
                  placeholder="Ex: Vila Madalena"
                  value={form.bairro}
                  onChange={(e) => set("bairro", e.target.value)}
                />
              </div>
            </div>

            {/* Proprietário */}
            <div className="space-y-1.5">
              <Label className="text-xs">Proprietário</Label>
              <Select value={form.proprietario_id} onValueChange={(v) => set("proprietario_id", v)}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="Sem proprietário" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Sem proprietário</SelectItem>
                  {proprietarios.map((p) => (
                    <SelectItem key={p.id ?? p.nome} value={p.id ?? ""}>{p.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Plataforma / Status */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Plataforma</Label>
                <Select value={form.plataforma} onValueChange={(v) => set("plataforma", v)}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Airbnb">Airbnb</SelectItem>
                    <SelectItem value="Booking">Booking</SelectItem>
                    <SelectItem value="Direto">Direto</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Status</Label>
                <Select value={form.status} onValueChange={(v) => set("status", v)}>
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
            </div>

            {/* Diária */}
            <div className="space-y-1.5">
              <Label className="text-xs">Diária média (R$)</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                className="h-9 text-sm"
                placeholder="0,00"
                value={form.diaria}
                onChange={(e) => set("diaria", e.target.value)}
              />
            </div>

            {/* Foto URL */}
            <div className="space-y-1.5">
              <Label className="text-xs">URL da foto</Label>
              <Input
                className="h-9 text-sm"
                placeholder="https://..."
                value={form.foto}
                onChange={(e) => set("foto", e.target.value)}
              />
            </div>

            {error && <p className="text-xs text-destructive font-medium">{error}</p>}

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? "A guardar…" : "Adicionar Imóvel"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
