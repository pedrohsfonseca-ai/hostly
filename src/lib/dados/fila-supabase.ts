import type { SupabaseClient } from "@supabase/supabase-js";
import { itemParaLinha, type NovoItemFila } from "@/lib/dominio/cockpit";

export async function criarItemFila(db: SupabaseClient, item: NovoItemFila): Promise<string> {
  const { data, error } = await db.from("fila_aprovacao").insert(itemParaLinha(item)).select("id").single();
  if (error) throw error;
  return data.id as string;
}

/** Evita item duplicado para a mesma entidade enquanto houver um pendente. */
export async function existePendente(db: SupabaseClient, entidade: string, entidadeId: string): Promise<boolean> {
  const { count } = await db
    .from("fila_aprovacao")
    .select("id", { count: "exact", head: true })
    .eq("entidade", entidade)
    .eq("entidade_id", entidadeId)
    .eq("status", "pendente");
  return (count ?? 0) > 0;
}
