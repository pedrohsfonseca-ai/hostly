"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { YieldLogo } from "@/components/brand/yield-logo";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Eyebrow } from "@/components/ui/typography";
import { Spinner } from "@/components/ui/loader";
import { useAdminAuth } from "@/contexts/admin-auth-context";

export default function AdminLoginPage() {
  const { adminLogin } = useAdminAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [proximo] = useState(() => {
    if (typeof window === "undefined") return "/admin-yield";
    const destino = new URLSearchParams(window.location.search).get("proximo");
    return destino?.startsWith("/") && !destino.startsWith("//") ? destino : "/admin-yield";
  });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Preencha todos os campos");
      return;
    }

    // O botão não tinha estado de submissão: dava para clicar várias vezes
    // e disparar N tentativas de login.
    setLoading(true);
    try {
      const success = await adminLogin(email, password);
      if (success) {
        router.push(proximo);
        return;
      }
      setError("Email ou senha incorretos");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao entrar. Tente novamente.");
    }
    setLoading(false);
  }

  return (
    // O painel do gestor é ferramenta: sóbrio, centrado, sem coluna
    // editorial. A marca aparece uma vez e sai da frente.
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-6 py-12">
      <div className="w-full max-w-[360px]">
        <div className="mb-9 flex flex-col gap-3">
          <YieldLogo size={24} />
          <Eyebrow>Painel de gestão</Eyebrow>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field label="Email" htmlFor="email">
            <Input
              id="email"
              type="email"
              placeholder="admin@yieldgestao.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </Field>

          <Field label="Senha" htmlFor="password">
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </Field>

          {error && (
            <p role="alert" className="text-sm font-medium text-danger">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" className="mt-1 w-full" disabled={loading}>
            {loading ? (
              <>
                <Spinner size="sm" className="border-current" />
                Entrando…
              </>
            ) : (
              <>
                Entrar
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </>
            )}
          </Button>
        </form>

        <div className="mt-7 flex flex-col gap-1.5">
          <Link
            href="/esqueci-senha"
            className="text-sm font-medium text-brand-accent hover:text-brand-accent-hover"
          >
            Esqueci minha senha
          </Link>
          <p className="text-xs text-muted-foreground">
            Acesso restrito à equipa da gestora.
          </p>
        </div>
      </div>
    </div>
  );
}
