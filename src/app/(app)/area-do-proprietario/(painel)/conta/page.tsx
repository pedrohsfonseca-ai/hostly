"use client";

import { useState, type FormEvent } from "react";
import { KeyRound, User } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import { PageHeader } from "@/components/layout/page-header";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { SectionHeading } from "@/components/ui/typography";
import { Spinner, PageLoader } from "@/components/ui/loader";

export default function ContaPage() {
  const { currentOwner, isLoading } = useAuth();

  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [confirma, setConfirma] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMsg(null);

    if (nova.length < 8) {
      setMsg({ tipo: "erro", texto: "A nova senha deve ter pelo menos 8 caracteres." });
      return;
    }
    if (nova !== confirma) {
      setMsg({ tipo: "erro", texto: "A confirmação não coincide com a nova senha." });
      return;
    }
    if (!currentOwner) return;

    setSaving(true);

    // O Supabase não pede a senha atual em updateUser. Confirmamos aqui
    // reautenticando — senão, quem pegasse a sessão aberta trocava a senha
    // e trancava o dono para fora.
    const { error: erroAtual } = await supabase.auth.signInWithPassword({
      email: currentOwner.email,
      password: atual,
    });
    if (erroAtual) {
      setMsg({ tipo: "erro", texto: "Senha atual incorreta." });
      setSaving(false);
      return;
    }

    const { error } = await supabase.auth.updateUser({ password: nova });
    setSaving(false);

    if (error) {
      setMsg({ tipo: "erro", texto: error.message });
      return;
    }
    setAtual(""); setNova(""); setConfirma("");
    setMsg({ tipo: "ok", texto: "Senha alterada com sucesso." });
  }

  if (isLoading) return <PageLoader />;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        variant="owner"
        breadcrumb="Conta"
        title="Sua conta"
        description="Dados de acesso ao painel."
      />

      <main className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-12 px-6 pb-16 lg:px-12">
          <section className="flex flex-col gap-6">
            <SectionHeading variant="editorial" eyebrow="Identificação" title="Seus dados" />
            <div className="flex flex-col divide-y divide-border border-y border-border">
              <div className="flex items-center gap-4 py-4">
                <User className="h-4 w-4 shrink-0 text-brand-accent" strokeWidth={1.5} />
                <span className="w-32 text-2xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  Nome
                </span>
                <span className="text-base text-foreground">{currentOwner?.nome}</span>
              </div>
              <div className="flex items-center gap-4 py-4">
                <KeyRound className="h-4 w-4 shrink-0 text-brand-accent" strokeWidth={1.5} />
                <span className="w-32 text-2xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  Email
                </span>
                <span className="text-base text-foreground">{currentOwner?.email}</span>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Para alterar nome ou email, fale com a sua gestora.
            </p>
          </section>

          <section className="flex flex-col gap-6">
            <SectionHeading
              variant="editorial"
              eyebrow="Segurança"
              title="Alterar senha"
              description="Escolha uma senha que você lembre, com pelo menos 8 caracteres."
            />

            <form onSubmit={handleSubmit} className="flex max-w-[420px] flex-col gap-5">
              <Field label="Senha atual" htmlFor="atual">
                <Input
                  id="atual"
                  type="password"
                  value={atual}
                  onChange={(e) => setAtual(e.target.value)}
                  autoComplete="current-password"
                  className="h-11"
                />
              </Field>

              <Field label="Nova senha" htmlFor="nova">
                <Input
                  id="nova"
                  type="password"
                  value={nova}
                  onChange={(e) => setNova(e.target.value)}
                  autoComplete="new-password"
                  className="h-11"
                />
              </Field>

              <Field label="Confirme a nova senha" htmlFor="confirma">
                <Input
                  id="confirma"
                  type="password"
                  value={confirma}
                  onChange={(e) => setConfirma(e.target.value)}
                  autoComplete="new-password"
                  className="h-11"
                />
              </Field>

              {msg && (
                <p
                  role={msg.tipo === "erro" ? "alert" : undefined}
                  className={
                    msg.tipo === "erro"
                      ? "text-sm font-medium text-danger"
                      : "text-sm font-medium text-success"
                  }
                >
                  {msg.texto}
                </p>
              )}

              <Button type="submit" size="xl" className="mt-1 w-fit" disabled={saving}>
                {saving ? (
                  <>
                    <Spinner size="sm" className="border-current" />
                    Salvando…
                  </>
                ) : (
                  "Alterar senha"
                )}
              </Button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
