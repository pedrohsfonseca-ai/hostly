import { NextResponse } from "next/server";
import { exigirUtilizador } from "@/lib/supabase-server";
import { completudeManual } from "@/lib/agentes/atendimento/manual";

/** GET /api/manuais : imóveis com a completude do manual. */
export async function GET() {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const [{ data: imoveis, error }, { data: manuais }] = await Promise.all([
    auth.supabase.from("imoveis").select("id, nome, bairro").order("nome"),
    auth.supabase.from("manuais_imovel").select("*"),
  ]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const porImovel = new Map((manuais ?? []).map((m) => [m.imovel_id as string, m]));
  return NextResponse.json({
    imoveis: (imoveis ?? []).map((i) => ({ ...i, ...completudeManual(porImovel.get(i.id) ?? null), atualizado_em: porImovel.get(i.id)?.atualizado_em ?? null })),
  });
}
