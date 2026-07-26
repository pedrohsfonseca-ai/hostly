import { NextResponse } from "next/server";

import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { getUtilizadorAtual } from "@/lib/supabase-server";

export const runtime = "nodejs";

/**
 * Gestão de admins sobre o Supabase Auth.
 *
 * Antes, `createAdmin` gravava um hash bcrypt na tabela `admins` e o login
 * comparava no browser. Agora o admin é um utilizador de auth como qualquer
 * outro — criá-lo é convidá-lo a definir a própria senha.
 */

async function exigirAdmin() {
  const atual = await getUtilizadorAtual();
  if (!atual || atual.papel !== "admin") return null;
  return atual;
}

/** Convida um novo admin. */
export async function POST(req: Request) {
  if (!(await exigirAdmin())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  }

  let body: { nome?: string; email?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requisição inválida" }, { status: 400 });
  }

  const nome = body.nome?.trim();
  const email = body.email?.trim().toLowerCase();
  if (!nome || !email) {
    return NextResponse.json({ error: "Nome e email são obrigatórios" }, { status: 400 });
  }

  let db;
  try {
    db = createSupabaseAdminClient();
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Service role não configurada" },
      { status: 500 }
    );
  }

  const redirectTo = `${process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin}/redefinir-senha`;
  const { data, error } = await db.auth.admin.inviteUserByEmail(email, { redirectTo });

  if (error || !data.user) {
    return NextResponse.json(
      { error: error?.message ?? "Falha ao convidar" },
      { status: 400 }
    );
  }

  const { error: erroInsert } = await db
    .from("admins")
    .insert([{ nome, email, user_id: data.user.id }]);

  if (erroInsert) {
    // Desfaz o utilizador órfão — senão o email fica preso em auth.users e
    // uma segunda tentativa falha com "já registado".
    await db.auth.admin.deleteUser(data.user.id);
    return NextResponse.json({ error: erroInsert.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

/** Remove um admin (da tabela e do Auth). */
export async function DELETE(req: Request) {
  const atual = await exigirAdmin();
  if (!atual) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  }

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id é obrigatório" }, { status: 400 });

  let db;
  try {
    db = createSupabaseAdminClient();
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Service role não configurada" },
      { status: 500 }
    );
  }

  const { count } = await db.from("admins").select("id", { count: "exact", head: true });
  if ((count ?? 0) <= 1) {
    return NextResponse.json({ error: "Não é possível remover o único admin" }, { status: 400 });
  }

  const { data: alvo } = await db.from("admins").select("user_id").eq("id", id).maybeSingle();
  if (alvo?.user_id === atual.user.id) {
    return NextResponse.json({ error: "Não pode remover a sua própria conta" }, { status: 400 });
  }

  const { error } = await db.from("admins").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  if (alvo?.user_id) await db.auth.admin.deleteUser(alvo.user_id);

  return NextResponse.json({ ok: true });
}
