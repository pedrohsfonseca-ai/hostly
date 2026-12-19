import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { MensagemRecebida } from "@/lib/integracoes/whatsapp";

/** Preenchido no módulo de limpeza. */
export async function processarMensagemTerceiro(_db: SupabaseClient, _msg: MensagemRecebida): Promise<Record<string, unknown> | null> {
  return null;
}
