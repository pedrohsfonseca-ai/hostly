"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, MailCheck } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { YieldLogo } from "@/components/brand/yield-logo";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Eyebrow } from "@/components/ui/typography";
import { Spinner } from "@/components/ui/loader";

export default function EsqueciSenhaPage() {
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim()) {
      setError("Informe o seu email.");
      return;
    }

    setLoading(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    });
    setLoading(false);

    // Mostra sucesso mesmo quando o email não existe: dizer "esse email não
    // está cadastrado" permite descobrir quem é cliente da gestora.
    if (err && err.status !== 400) {
      setError("Não foi possível enviar agora. Tente novamente em instantes.");
      return;
    }
    setEnviado(true);
  }

  return (
    <div className="force-light flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-[400px]">
        <div className="mb-9 flex flex-col gap-3">
          <YieldLogo size={24} on="light" />
          <Eyebrow>Recuperar acesso</Eyebrow>
        </div>

        {enviado ? (
          <div className="flex flex-col gap-4">
            <MailCheck className="h-8 w-8 text-brand-accent" strokeWidth={1.5} />
            <h1 className="font-display text-3xl font-medium tracking-tight text-foreground">
              Verifique seu email
            </h1>
            <p className="text-base leading-relaxed text-body">
              Se houver uma conta para <strong className="text-foreground">{email}</strong>,
              enviamos um link para criar uma nova senha. Ele vale por 1 hora.
            </p>
            <p className="text-sm text-muted-foreground">
              Não chegou? Confira o spam, ou tente de novo em alguns minutos.
            </p>
            <Link
              href="/area-do-proprietario/login"
              className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-brand-accent hover:text-brand-accent-hover"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
              Voltar ao login
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-8 flex flex-col gap-2">
              <h1 className="font-display text-3xl font-medium tracking-tight text-foreground">
                Esqueceu a senha?
              </h1>
              <p className="text-base text-body">
                Informe o email da sua conta e enviamos um link para criar uma nova.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <Field label="Email" htmlFor="email">
                <Input
                  id="email"
                  type="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  className="h-11"
                />
              </Field>

              {error && (
                <p role="alert" className="text-sm font-medium text-danger">
                  {error}
                </p>
              )}

              <Button type="submit" size="xl" className="mt-1 w-full" disabled={loading}>
                {loading ? (
                  <>
                    <Spinner size="sm" className="border-current" />
                    Enviando…
                  </>
                ) : (
                  <>
                    Enviar link
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </>
                )}
              </Button>
            </form>

            <Link
              href="/area-do-proprietario/login"
              className="mt-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
              Voltar ao login
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
