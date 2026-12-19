import { NextRequest, NextResponse } from "next/server";
import { exigirUtilizador } from "@/lib/supabase-server";
import { registroDeEventosSupabase } from "@/lib/dados/eventos-supabase";

/** POST /api/limpezas/[id] { acao: "atribuir", terceiro_id } : escala manual (quando o humano assume). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const { id } = await params;
  const corpo = (await req.json().catch(() => ({}))) as { acao?: string; terceiro_id?: string };
  if (corpo.acao !== "atribuir" || !corpo.terceiro_id) return NextResponse.json({ error: "Use { acao: 'atribuir', terceiro_id }" }, { status: 400 });
  const agora = new Date().toISOString();
  const { error } = await auth.supabase
    .from("limpezas")
    .update({ status: "confirmada", terceiro_id: corpo.terceiro_id, updated_at: agora })
    .eq("id", id)
    .in("status", ["a_escalar", "convidada"]);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await auth.supabase.from("limpeza_convites").update({ status: "cancelado" }).eq("limpeza_id", id).in("status", ["proposto", "enviado"]);
  await auth.supabase.from("fila_aprovacao").update({ status: "expirado" }).eq("entidade", "limpeza").eq("entidade_id", id).eq("status", "pendente");
  await registroDeEventosSupabase(auth.supabase).registrar({ entidade: "limpeza", entidadeId: id, tipo: "limpeza.atribuida", autorTipo: "humano", autor: auth.user.id, dados: { terceiro_id: corpo.terceiro_id } });
  return NextResponse.json({ ok: true });
}
