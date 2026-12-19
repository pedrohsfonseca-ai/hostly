import { NextRequest, NextResponse } from "next/server";
import { exigirUtilizador } from "@/lib/supabase-server";
import { normalizarTelefone } from "@/lib/dados/sincronizacao-supabase";

const TIPOS = ["diarista", "lavanderia", "faz_tudo", "vistoria", "chaveiro"];

/** GET /api/terceiros */
export async function GET() {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const { data, error } = await auth.supabase.from("terceiros").select("*").order("nome");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ terceiros: data });
}

/** POST /api/terceiros { id?, nome, telefone, tipo, bairros, capacidade_dia, valor_padrao, ativo, dias_indisponiveis } */
export async function POST(req: NextRequest) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const c = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const telefone = normalizarTelefone(String(c.telefone ?? ""));
  if (!String(c.nome ?? "").trim() || !telefone) return NextResponse.json({ error: "Nome e telefone (com DDD) são obrigatórios" }, { status: 400 });
  const tipo = TIPOS.includes(String(c.tipo)) ? String(c.tipo) : "diarista";
  const bairros = Array.isArray(c.bairros) ? c.bairros : String(c.bairros ?? "").split(",");
  const linha = {
    ...(c.id ? { id: c.id } : {}),
    nome: String(c.nome).trim(),
    telefone,
    tipo,
    bairros: bairros.map((b) => String(b).trim()).filter(Boolean),
    capacidade_dia: Math.max(1, Number(c.capacidade_dia ?? 3) || 3),
    valor_padrao: c.valor_padrao === "" || c.valor_padrao == null ? null : Number(c.valor_padrao),
    ativo: c.ativo !== false,
    dias_indisponiveis: Array.isArray(c.dias_indisponiveis) ? c.dias_indisponiveis : [],
  };
  const { data, error } = await auth.supabase.from("terceiros").upsert(linha, { onConflict: c.id ? "id" : "telefone" }).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ terceiro: data });
}
