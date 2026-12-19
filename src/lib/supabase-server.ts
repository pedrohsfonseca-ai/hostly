import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./supabase";

/**
 * Cliente Supabase para Server Components e Route Handlers.
 *
 * Lê a sessão dos cookies escritos pelo cliente de browser. Use sempre que
 * precisar saber QUEM está autenticado do lado do servidor.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Server Component não pode escrever cookies — o middleware já
          // trata do refresh da sessão, por isso é seguro ignorar aqui.
        }
      },
    },
  });
}

/**
 * Utilizador autenticado + papel, resolvido no servidor.
 *
 * `getUser()` (e não `getSession()`) porque valida o JWT junto ao Supabase;
 * `getSession` confia no cookie, que pode ser forjado.
 */
export async function getUtilizadorAtual() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase.rpc("papel_do_utilizador", { uid: user.id });
  return { user, papel: (data as "admin" | "proprietario" | null) ?? null };
}

type Papel = "admin" | "proprietario";

/**
 * Guarda para Route Handlers chamados pelo app (com sessão no cookie).
 *
 * Devolve o cliente Supabase COM a sessão do utilizador, para que a RLS
 * decida o que ele pode ler e escrever. Se não houver sessão ou o papel não
 * estiver em `papeis`, devolve `erro` com a resposta 401/403 pronta.
 *
 *   const auth = await exigirUtilizador(["admin"]);
 *   if (auth.erro) return auth.erro;
 *   await auth.supabase.from("imoveis")...
 */
export async function exigirUtilizador(papeis: Papel[]) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      erro: NextResponse.json({ error: "Não autenticado" }, { status: 401 }),
    } as const;
  }

  const { data } = await supabase.rpc("papel_do_utilizador", { uid: user.id });
  const papel = (data as Papel | null) ?? null;

  if (!papel || !papeis.includes(papel)) {
    return {
      erro: NextResponse.json({ error: "Não autorizado" }, { status: 403 }),
    } as const;
  }

  return { erro: null, supabase, user, papel } as const;
}
