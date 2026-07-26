import "server-only";

import { createClient } from "@supabase/supabase-js";

import { SUPABASE_URL } from "./supabase";

/**
 * Cliente com a service_role. IGNORA RLS e pode gerir utilizadores.
 *
 * `import "server-only"` faz o build falhar se este ficheiro for importado
 * por um Client Component — a chave nunca pode chegar ao browser. Ela também
 * NÃO leva prefixo NEXT_PUBLIC_, pelo mesmo motivo.
 *
 * Use apenas em Route Handlers, para: criar utilizador, convidar, apagar.
 */
export function createSupabaseAdminClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY não configurada. Obtenha em Supabase → Settings → API e coloque no .env.local (nunca versionado)."
    );
  }

  return createClient(SUPABASE_URL, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
