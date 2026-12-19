import { NextRequest, NextResponse } from "next/server";
import { exigirUtilizador } from "@/lib/supabase-server";
import { REGRA_PADRAO, validarRegra, type RegraPreco } from "@/lib/agentes/preco/motor";

/** GET /api/precos/regras: imóveis com a regra de preço de cada um (ou null). */
export async function GET() {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const [{ data: imoveis, error }, { data: regras }, { data: concorrentes }] = await Promise.all([
    auth.supabase.from("imoveis").select("id, nome, bairro, diaria").order("nome"),
    auth.supabase.from("regras_preco_imovel").select("*"),
    auth.supabase.from("watch_concorrentes").select("imovel_id").eq("ativo", true),
  ]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const porImovel = new Map((regras ?? []).map((r) => [r.imovel_id, r]));
  const contagem = new Map<string, number>();
  for (const c of concorrentes ?? []) contagem.set(c.imovel_id, (contagem.get(c.imovel_id) ?? 0) + 1);
  return NextResponse.json({
    padrao: REGRA_PADRAO,
    imoveis: (imoveis ?? []).map((i) => ({ ...i, regra: porImovel.get(i.id) ?? null, concorrentes: contagem.get(i.id) ?? 0 })),
  });
}

/** PUT /api/precos/regras { imovelId, piso, teto, ... }: cria ou atualiza a regra. */
export async function PUT(req: NextRequest) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const b = await req.json().catch(() => null);
  if (!b?.imovelId) return NextResponse.json({ error: "imovelId é obrigatório" }, { status: 400 });
  const num = (v: unknown, padrao: number) => (v === undefined || v === null || v === "" ? padrao : Number(v));
  const regra: RegraPreco = {
    piso: num(b.piso, NaN),
    teto: num(b.teto, NaN),
    tarifaBase: b.tarifaBase === "" || b.tarifaBase == null ? null : Number(b.tarifaBase),
    premioMin: num(b.premioMin, REGRA_PADRAO.premioMin),
    premioMax: num(b.premioMax, REGRA_PADRAO.premioMax),
    diasLonge: num(b.diasLonge, REGRA_PADRAO.diasLonge),
    descontoMax: num(b.descontoMax, REGRA_PADRAO.descontoMax),
    minimoNoites: num(b.minimoNoites, REGRA_PADRAO.minimoNoites),
    minimoNoitesPerto: num(b.minimoNoitesPerto, REGRA_PADRAO.minimoNoitesPerto),
  };
  const erros = Object.values(regra).some((v) => typeof v === "number" && Number.isNaN(v)) ? ["piso e teto são obrigatórios"] : validarRegra(regra);
  if (erros.length) return NextResponse.json({ error: erros.join("; ") }, { status: 400 });
  const { data, error } = await auth.supabase
    .from("regras_preco_imovel")
    .upsert({
      imovel_id: b.imovelId,
      ativo: b.ativo !== false,
      piso: regra.piso,
      teto: regra.teto,
      tarifa_base: regra.tarifaBase,
      premio_min: regra.premioMin,
      premio_max: regra.premioMax,
      dias_longe: regra.diasLonge,
      desconto_max: regra.descontoMax,
      minimo_noites: regra.minimoNoites,
      minimo_noites_perto: regra.minimoNoitesPerto,
      atualizado_em: new Date().toISOString(),
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ regra: data });
}
