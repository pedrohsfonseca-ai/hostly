"use client";

import { useState, useEffect, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { YieldLogo } from "@/components/brand/yield-logo";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Eyebrow } from "@/components/ui/typography";
import { Spinner, PageLoader } from "@/components/ui/loader";
import { EmptyState } from "@/components/ui/empty-state";

/**
 * Destino do link de recuperação e do convite de primeiro acesso.
 *
 * O Supabase entrega o token no fragmento da URL e o SDK troca-o por uma
 * sessão automaticamente — por isso aqui basta esperar essa sessão existir
 * antes de deixar definir a senha.
 */
export default function RedefinirSenhaPage() {
  const router = useRouter();
  const [estado, setEstado] = useState<"verificando" | "pronto" | "invalido">("verificando");
  const [senha, setSenha] = useState("");
  const [confirma, setConfirma] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((evento, sessao) => {
      if (sessao) setEstado("pronto");
      else if (evento === "SIGNED_OUT") setEstado("invalido");
    });

    // Se o SDK já processou o fragmento antes deste efeito correr.
    supabase.auth.getSession().then(({ data }) => {
      setEstado((atual) => (data.session ? "pronto" : atual === "pronto" ? atual : "invalido"));
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (senha.length < 8) {
      setError("A senha deve ter pelo menos 8 caracteres.");
      return;
    }
    if (senha !== confirma) {
      setError("As senhas não coincidem.");
      return;
    }

    setLoading(true);
    const { error: err } = await supabase.auth.updateUser({ password: senha });
    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    // A sessão criada pelo link é de recuperação; sair força a entrada com
    // a senha nova, que é o que confirma que ela funciona.
    await supabase.auth.signOut();
    router.push("/area-do-proprietario/login?redefinida=1");
  }

  if (estado === "verificando") return <PageLoader label="Validando o link…" />;

  if (estado === "invalido") {
    return (
      <div className="force-light flex min-h-screen items-center justify-center p-6">
        <EmptyState
          icon={ShieldCheck}
          title="Link expirado ou já usado"
          description="Links de recuperação valem por 1 hora e só podem ser usados uma vez. Peça um novo."
          action={
            <Button nativeButton={false} render={<Link href="/esqueci-senha" />}>
              Pedir novo link
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="force-light flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-[400px]">
        <div className="mb-9 flex flex-col gap-3">
          <YieldLogo size={24} on="light" />
          <Eyebrow>Nova senha</Eyebrow>
        </div>

        <div className="mb-8 flex flex-col gap-2">
          <h1 className="font-display text-3xl font-medium tracking-tight text-foreground">
            Crie sua senha
          </h1>
          <p className="text-base text-body">
            Escolha uma senha que você lembre. Mínimo de 8 caracteres.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <Field label="Nova senha" htmlFor="senha">
            <Input
              id="senha"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete="new-password"
              className="h-11"
            />
          </Field>

          <Field label="Confirme a senha" htmlFor="confirma">
            <Input
              id="confirma"
              type="password"
              value={confirma}
              onChange={(e) => setConfirma(e.target.value)}
              autoComplete="new-password"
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
                Salvando…
              </>
            ) : (
              <>
                Salvar e entrar
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
