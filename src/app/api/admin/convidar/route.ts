import { NextResponse } from "next/server";

import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { createSupabaseServerClient, getUtilizadorAtual } from "@/lib/supabase-server";

export const runtime = "nodejs";

/**
 * Convida um proprietário a criar a própria senha.
 *
 * Substitui o fluxo em que a gestora inventava uma senha e a passava por
 * WhatsApp — a senha deixava de ser secreta no momento em que era enviada.
 *
 * Só uma gestora autenticada pode chamar. A service_role nunca sai daqui.
 */
export async function POST(req: Request) {
  const atual = await getUtilizadorAtual();
  if (!atual || atual.papel !== "admin") {
    return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  }

  let body: { proprietarioId?: string; email?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requisição inválida" }, { status: 400 });
  }

  const { proprietarioId, email } = body;
  if (!proprietarioId || !email) {
    return NextResponse.json({ error: "proprietarioId e email são obrigatórios" }, { status: 400 });
  }

  let admin;
  try {
    admin = createSupabaseAdminClient();
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Service role não configurada" },
      { status: 500 }
    );
  }

  const redirectTo = `${process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin}/redefinir-senha`;

  const { data, error } = await admin.auth.admin.inviteUserByEmail(email.trim(), {
    redirectTo,
  });

  // Se já existir utilizador com este email, manda um link de recuperação
  // em vez de falhar — reconvidar é a acção esperada pela gestora.
  if (error) {
    const jaExiste = /already been registered|already registered|User already/i.test(error.message);
    if (!jaExiste) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const { error: erroReset } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo,
    });
    if (erroReset) {
      return NextResponse.json({ error: erroReset.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, reenviado: true });
  }

  // Liga o utilizador criado ao proprietário existente.
  if (data.user) {
    const { error: erroLink } = await admin
      .from("proprietarios")
      .update({ user_id: data.user.id })
      .eq("id", proprietarioId);

    if (erroLink) {
      return NextResponse.json(
        { error: `Convite enviado, mas falhou ligar ao proprietário: ${erroLink.message}` },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ ok: true, reenviado: false });
}
