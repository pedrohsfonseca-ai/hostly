import type { SupabaseClient } from "@supabase/supabase-js";
import { eventoParaLinha, type NovoEvento, type RegistroDeEventos } from "@/lib/dominio/eventos";

export function registroDeEventosSupabase(db: SupabaseClient): RegistroDeEventos {
  return {
    async registrar(evento: NovoEvento) {
      const { error } = await db.from("eventos").insert(eventoParaLinha(evento));
      // Falha ao registrar evento não derruba a operação, mas aparece no log.
      if (error) console.error("[eventos] falha ao registrar", evento.tipo, error.message);
    },
  };
}
