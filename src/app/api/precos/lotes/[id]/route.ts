import { NextRequest, NextResponse } from "next/server";
import { exigirUtilizador } from "@/lib/supabase-server";

/**
 * GET /api/precos/lotes/{loteId}: CSV do lote para lançar à mão no Airbnb ou
 * Booking enquanto não há channel manager publicando tarifas.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const { id } = await params;
  const { data, error } = await auth.supabase
    .from("propostas_tarifa")
    .select("data, tarifa_atual, tarifa_proposta, minimo_noites, status, motivo, imoveis(nome)")
    .eq("lote_id", id)
    .order("data");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data?.length) return NextResponse.json({ error: "Lote não encontrado" }, { status: 404 });
  const campo = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const linhas = [
    ["imovel", "data", "tarifa_atual", "tarifa_proposta", "estadia_minima", "status", "motivo"].join(";"),
    ...data.map((l) =>
      [(l.imoveis as unknown as { nome: string } | null)?.nome, l.data, l.tarifa_atual, l.tarifa_proposta, l.minimo_noites, l.status, l.motivo].map(campo).join(";"),
    ),
  ];
  return new NextResponse("\uFEFF" + linhas.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="tarifas-${id.slice(0, 8)}.csv"`,
    },
  });
}
