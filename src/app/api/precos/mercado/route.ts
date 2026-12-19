import { NextRequest, NextResponse } from "next/server";
import { exigirUtilizador } from "@/lib/supabase-server";
import { painelMercado } from "@/lib/servidor/precos";

/** GET /api/precos/mercado?imovelId=: ocupação do comp set, percentil e receita por prédio. */
export async function GET(req: NextRequest) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const imovelId = req.nextUrl.searchParams.get("imovelId");
  if (!imovelId) return NextResponse.json({ error: "imovelId é obrigatório" }, { status: 400 });
  try {
    return NextResponse.json(await painelMercado(auth.supabase, imovelId));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
