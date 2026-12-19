import { NextRequest, NextResponse } from "next/server";
import { exigirUtilizador } from "@/lib/supabase-server";
import { decidirItem } from "@/lib/servidor/cockpit";
import "@/lib/servidor/executores";
import type { AcaoCockpit } from "@/lib/dominio/cockpit";

const ACOES: AcaoCockpit[] = ["aprovar", "editar", "rejeitar", "assumir"];

/** POST /api/cockpit/fila/[id]  { acao: aprovar|editar|rejeitar|assumir, texto? } */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const { id } = await params;
  const corpo = (await req.json().catch(() => ({}))) as { acao?: AcaoCockpit; texto?: string };
  if (!corpo.acao || !ACOES.includes(corpo.acao)) {
    return NextResponse.json({ error: "acao deve ser aprovar, editar, rejeitar ou assumir" }, { status: 400 });
  }
  try {
    const r = await decidirItem(auth.supabase, { itemId: id, acao: corpo.acao, texto: corpo.texto, utilizadorId: auth.user.id });
    return NextResponse.json({ ok: true, ...r });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Falha" }, { status: 409 });
  }
}
