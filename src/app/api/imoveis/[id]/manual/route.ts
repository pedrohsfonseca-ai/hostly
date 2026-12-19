import { NextRequest, NextResponse } from "next/server";
import { exigirUtilizador } from "@/lib/supabase-server";

const CAMPOS = [
  "endereco", "como_chegar", "wifi_rede", "wifi_senha", "acesso_tipo", "acesso_instrucoes", "portaria", "garagem",
  "checkin_hora", "checkout_hora", "regras_condominio", "regras_casa", "lixo", "aparelhos", "enxoval_amenidades",
  "dicas_regiao", "emergencia", "observacoes", "fotos",
] as const;

/** GET /api/imoveis/[id]/manual */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const { id } = await params;
  const [{ data: imovel }, { data: manual }] = await Promise.all([
    auth.supabase.from("imoveis").select("id, nome, bairro, predio").eq("id", id).single(),
    auth.supabase.from("manuais_imovel").select("*").eq("imovel_id", id).maybeSingle(),
  ]);
  if (!imovel) return NextResponse.json({ error: "Imóvel não encontrado" }, { status: 404 });
  return NextResponse.json({ imovel, manual });
}

/** PUT /api/imoveis/[id]/manual  (campos do manual) */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const { id } = await params;
  const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const linha: Record<string, unknown> = { imovel_id: id, atualizado_em: new Date().toISOString(), atualizado_por: auth.user.id };
  for (const c of CAMPOS) {
    if (c in corpo) {
      const v = corpo[c];
      linha[c] = typeof v === "string" ? v.trim() || null : v;
    }
  }
  if (Array.isArray(linha.aparelhos)) {
    linha.aparelhos = (linha.aparelhos as { nome?: string; instrucoes?: string }[]).filter((a) => a?.nome?.trim() && a?.instrucoes?.trim());
  }
  const { data, error } = await auth.supabase.from("manuais_imovel").upsert(linha, { onConflict: "imovel_id" }).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ manual: data });
}
