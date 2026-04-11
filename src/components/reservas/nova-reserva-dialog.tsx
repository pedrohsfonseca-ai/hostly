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
import { insertReserva, type ImoveiRow } from "@/lib/queries";

interface Props {
  imoveis: ImoveiRow[];
  onSuccess?: () => void;
}

const EMPTY = {
  imovel_id: "",
  hospede: "",
  checkin: "",
  checkout: "",
  valor: "",
  plataforma: "Direto",
  status: "confirmada",
  pagamento: "pendente",
};

export function NovaReservaDialog({ imoveis, onSuccess }: Props) {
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

    if (!form.imovel_id || !form.hospede || !form.checkin || !form.checkout || !form.valor) {
      setError("Preencha todos os campos obrigatórios.");
      return;
    }
    if (form.checkout <= form.checkin) {
      setError("Check-out deve ser posterior ao check-in.");
      return;
    }

    setSaving(true);
    try {
      await insertReserva({
        imovel_id: form.imovel_id,
        hospede: form.hospede.trim(),
        checkin: form.checkin,
        checkout: form.checkout,
        valor: parseFloat(form.valor),
        plataforma: form.plataforma,
        status: form.status,
        pagamento: form.pagamento,
      });
      setOpen(false);
      setForm(EMPTY);
      onSuccess?.();
    } catch (err: any) {
      setError(err?.message ?? "Erro ao guardar reserva.");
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
        Nova Reserva
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[15px]">Nova Reserva</DialogTitle>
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

            {/* Hóspede */}
            <div className="space-y-1.5">
              <Label className="text-xs">Hóspede *</Label>
              <Input
                className="h-9 text-sm"
                placeholder="Nome do hóspede"
                value={form.hospede}
                onChange={(e) => set("hospede", e.target.value)}
              />
            </div>

            {/* Check-in / Check-out */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Check-in *</Label>
                <Input
                  type="date"
                  className="h-9 text-sm"
                  value={form.checkin}
                  onChange={(e) => set("checkin", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Check-out *</Label>
                <Input
                  type="date"
                  className="h-9 text-sm"
                  value={form.checkout}
                  onChange={(e) => set("checkout", e.target.value)}
                />
              </div>
            </div>

            {/* Valor */}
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

            {/* Plataforma / Status */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Plataforma</Label>
                <Select value={form.plataforma} onValueChange={(v) => set("plataforma", v)}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Direto">Direto</SelectItem>
                    <SelectItem value="Airbnb">Airbnb</SelectItem>
                    <SelectItem value="Booking">Booking</SelectItem>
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
                    <SelectItem value="confirmada">Confirmada</SelectItem>
                    <SelectItem value="pendente">Pendente</SelectItem>
                    <SelectItem value="em_andamento">Em andamento</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Pagamento */}
            <div className="space-y-1.5">
              <Label className="text-xs">Pagamento</Label>
              <Select value={form.pagamento} onValueChange={(v) => set("pagamento", v)}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pendente">Pendente</SelectItem>
                  <SelectItem value="recebido">Recebido</SelectItem>
                  <SelectItem value="atrasado">Atrasado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {error && <p className="text-xs text-destructive font-medium">{error}</p>}

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? "A guardar…" : "Criar Reserva"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
