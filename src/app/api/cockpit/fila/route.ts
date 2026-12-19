import { NextRequest, NextResponse } from "next/server";
import { exigirUtilizador } from "@/lib/supabase-server";

/** GET /api/cockpit/fila?status=pendente : fila única do cockpit, urgente primeiro. */
export async function GET(req: NextRequest) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const status = req.nextUrl.searchParams.get("status") ?? "pendente";
  let q = auth.supabase
    .from("fila_aprovacao")
    .select("*, imoveis(nome)")
    .limit(100);
  q = status === "pendente"
    ? q.eq("status", "pendente").order("prioridade", { ascending: true }).order("criado_em", { ascending: true })
    : q.neq("status", "pendente").order("decidido_em", { ascending: false });
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ itens: data });
}
