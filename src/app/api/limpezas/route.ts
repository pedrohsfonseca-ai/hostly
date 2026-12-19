import { NextRequest, NextResponse } from "next/server";
import { exigirUtilizador } from "@/lib/supabase-server";
import { situacaoNoPainel } from "@/lib/agentes/limpeza/painel";
import { hojeEmJoaoPessoa, somarDias } from "@/lib/dominio/datas";

/** GET /api/limpezas?data=AAAA-MM-DD : painel do dia (padrão hoje) com o dia seguinte. */
export async function GET(req: NextRequest) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const data = req.nextUrl.searchParams.get("data") ?? hojeEmJoaoPessoa();
  const { data: limpezas, error } = await auth.supabase
    .from("limpezas")
    .select("id, data, janela_inicio, janela_fim, status, valor, qa_motivo, token, imoveis(nome, bairro), terceiros(id, nome, telefone)")
    .gte("data", data)
    .lte("data", somarDias(data, 1))
    .order("janela_inicio");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const agora = new Date();
  const { data: pagamentos } = await auth.supabase.from("pagamentos_terceiros").select("valor").eq("status", "a_pagar");
  return NextResponse.json({
    limpezas: (limpezas ?? []).map((l) => ({ ...l, situacao: situacaoNoPainel({ status: l.status, janelaInicio: l.janela_inicio, janelaFim: l.janela_fim }, agora) })),
    aPagar: (pagamentos ?? []).reduce((s, p) => s + Number(p.valor), 0),
  });
}
