"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { YieldLogo } from "@/components/brand/yield-logo";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Eyebrow, Rule } from "@/components/ui/typography";
import { Spinner } from "@/components/ui/loader";
import { useAuth } from "@/contexts/auth-context";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // Lido do window em vez de useSearchParams: este último obriga a envolver
  // a página inteira num <Suspense>, e o aviso é acessório.
  // Lido no init do estado, não num efeito: evita renderizar com o valor
  // errado e corrigir depois. `window` só existe no cliente, daí o guard.
  const [{ redefinida, proximo }] = useState(() => {
    if (typeof window === "undefined") return { redefinida: false, proximo: "/area-do-proprietario" };
    const q = new URLSearchParams(window.location.search);
    const destino = q.get("proximo");
    return {
      redefinida: q.get("redefinida") === "1",
      // só caminhos internos: um destino externo aqui seria open redirect
      proximo: destino?.startsWith("/") && !destino.startsWith("//") ? destino : "/area-do-proprietario",
    };
  });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Preencha todos os campos");
      return;
    }

    setLoading(true);
    try {
      const success = await login(email, password);
      if (success) {
        router.push(proximo);
      } else {
        setError("Email ou senha incorretos");
        setLoading(false);
      }
    } catch (err) {
      // A mensagem do servidor é útil (ex.: senha nunca configurada);
      // engoli-la deixava o utilizador sem pista nenhuma.
      setError(err instanceof Error ? err.message : "Erro ao entrar. Tente novamente.");
      setLoading(false);
    }
  }

  return (
    // force-light: a área do proprietário é light-only, e o login é a
    // primeira impressão dela.
    <div className="force-light flex min-h-screen">
      {/* ── Coluna de marca (desktop) ────────────────────────────
          Sem esta coluna o login era um formulário shadcn neutro a
          ponto de ser esquecível. Aqui ele diz de quem é a casa. */}
      <aside className="relative hidden w-[46%] shrink-0 flex-col justify-between overflow-hidden bg-primary px-14 py-12 lg:flex">
        <YieldLogo size={26} on="dark" className="relative z-10" />

        <div className="relative z-10 flex flex-col gap-6">
          <Eyebrow className="text-highlight">Área do proprietário</Eyebrow>
          <p className="max-w-[19ch] font-display text-4xl font-medium leading-[1.06] tracking-tight text-primary-foreground">
            O seu <em className="not-italic text-highlight italic">patrimônio</em>, em
            números claros.
          </p>
          <Rule />
          <p className="max-w-[34ch] text-base leading-relaxed text-primary-foreground/70">
            Receita, ocupação, despesas e repasse — atualizados a cada reserva,
            fechados todo mês.
          </p>
        </div>

        <p className="relative z-10 text-2xs font-semibold uppercase tracking-[0.16em] text-primary-foreground/40">
          Gestão de patrimônio imobiliário
        </p>

        {/* marca d'água: símbolo do brand pack, no lugar do antigo monograma */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          aria-hidden
          alt=""
          src="/brand/yield-mark-reverse.svg"
          className="pointer-events-none absolute -right-16 -bottom-16 w-[420px] opacity-[0.05]"
        />
      </aside>

      {/* ── Formulário ──────────────────────────────────────── */}
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-[380px]">
          <div className="mb-10 lg:hidden">
            <YieldLogo size={26} on="light" />
          </div>

          <div className="mb-8 flex flex-col gap-2">
            <h1 className="font-display text-3xl font-medium tracking-tight text-foreground">
              Acesse seu painel
            </h1>
            <p className="text-base text-body">
              Entre com o email cadastrado pela gestora.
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

            <Field label="Senha" htmlFor="password">
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="h-11"
              />
            </Field>

            {redefinida && !error && (
              <p className="text-sm font-medium text-success">
                Senha alterada. Entre com a nova senha.
              </p>
            )}

            {error && (
              <p role="alert" className="text-sm font-medium text-danger">
                {error}
              </p>
            )}

            <Button type="submit" size="xl" className="mt-1 w-full" disabled={loading}>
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

          <div className="mt-8 flex flex-col gap-2">
            <Link
              href="/esqueci-senha"
              className="text-sm font-medium text-brand-accent hover:text-brand-accent-hover"
            >
              Esqueci minha senha
            </Link>
            <p className="text-sm text-muted-foreground">
              Ainda sem acesso? Fale com a sua gestora.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
