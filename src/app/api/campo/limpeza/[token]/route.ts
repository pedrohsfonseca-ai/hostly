import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { assinar, finalizarLimpeza, limpezaPorToken } from "@/lib/servidor/limpeza";
import { registroDeEventosSupabase } from "@/lib/dados/eventos-supabase";
import { ModeloClaude } from "@/lib/ia/claude";
import { ModeloSimulado, type ModeloIA } from "@/lib/ia/modelo";
import "@/lib/servidor/executores";

/**
 * Página da diarista, sem login: o token aleatório do link é a credencial.
 * GET  devolve imóvel, janela, cômodos com foto de referência e fotos enviadas.
 * POST { acao: confirmar | iniciar | finalizar }
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = createSupabaseAdminClient();
  const l = await limpezaPorToken(db, token);
  if (!l) return NextResponse.json({ error: "Link inválido" }, { status: 404 });
  const [{ data: refs }, { data: fotos }, { data: manual }] = await Promise.all([
    db.from("fotos_referencia").select("comodo, descricao, caminho").eq("imovel_id", l.imovel_id).order("ordem"),
    db.from("limpeza_fotos").select("comodo, caminho, enviada_em, qa_ok, qa_falhas").eq("limpeza_id", l.id).order("enviada_em", { ascending: false }),
    db.from("manuais_imovel").select("endereco, acesso_instrucoes, enxoval_amenidades").eq("imovel_id", l.imovel_id).maybeSingle(),
  ]);
  const ultimas = new Map<string, NonNullable<typeof fotos>[number]>();
  for (const f of fotos ?? []) if (!ultimas.has(f.comodo)) ultimas.set(f.comodo, f);
  const comodos = await Promise.all(
    (refs ?? []).map(async (r) => {
      const f = ultimas.get(r.comodo);
      return {
        comodo: r.comodo,
        descricao: r.descricao,
        referencia: await assinar(db, r.caminho),
        foto: f ? { url: await assinar(db, f.caminho), enviadaEm: f.enviada_em, ok: f.qa_ok, falhas: f.qa_falhas } : null,
      };
    }),
  );
  const imovel = l.imoveis as unknown as { nome: string; bairro: string } | null;
  // Endereço e acesso só aparecem para a limpeza confirmada.
  const confirmada = !["a_escalar", "convidada", "cancelada"].includes(l.status);
  return NextResponse.json({
    limpeza: { status: l.status, data: l.data, janelaInicio: l.janela_inicio, janelaFim: l.janela_fim, qaMotivo: l.qa_motivo },
    imovel: { nome: imovel?.nome, bairro: imovel?.bairro, endereco: confirmada ? manual?.endereco ?? null : null, acesso: confirmada ? manual?.acesso_instrucoes ?? null : null, enxoval: manual?.enxoval_amenidades ?? null },
    comodos,
  });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = createSupabaseAdminClient();
  const l = await limpezaPorToken(db, token);
  if (!l) return NextResponse.json({ error: "Link inválido" }, { status: 404 });
  const { acao } = (await req.json().catch(() => ({}))) as { acao?: string };
  const agora = new Date().toISOString();
  const eventos = registroDeEventosSupabase(db);

  if (acao === "confirmar") {
    if (l.status !== "convidada") return NextResponse.json({ error: "Esta limpeza não está aguardando confirmação." }, { status: 409 });
    const { data: convite } = await db.from("limpeza_convites").select("id, terceiro_id").eq("limpeza_id", l.id).eq("status", "enviado").maybeSingle();
    if (!convite) return NextResponse.json({ error: "Convite expirado." }, { status: 409 });
    await db.from("limpeza_convites").update({ status: "aceito", respondido_em: agora }).eq("id", convite.id);
    await db.from("limpezas").update({ status: "confirmada", terceiro_id: convite.terceiro_id, updated_at: agora }).eq("id", l.id);
    await eventos.registrar({ entidade: "limpeza", entidadeId: l.id, tipo: "convite.aceito", autorTipo: "humano", autor: `terceiro:${convite.terceiro_id}`, fonte: "link" });
    return NextResponse.json({ ok: true, status: "confirmada" });
  }
  if (acao === "iniciar") {
    if (!["confirmada", "correcao"].includes(l.status)) return NextResponse.json({ error: "Limpeza não confirmada." }, { status: 409 });
    await db.from("limpezas").update({ status: "em_andamento", iniciada_em: l.status === "confirmada" ? agora : undefined, updated_at: agora }).eq("id", l.id);
    return NextResponse.json({ ok: true, status: "em_andamento" });
  }
  if (acao === "finalizar") {
    if (!["em_andamento", "correcao"].includes(l.status)) return NextResponse.json({ error: "Inicie a limpeza antes de finalizar." }, { status: 409 });
    let modelo: ModeloIA;
    try {
      modelo = new ModeloClaude();
    } catch (e) {
      const motivo = e instanceof Error ? e.message : "modelo indisponível";
      modelo = new ModeloSimulado(() => new Error(motivo));
    }
    const r = await finalizarLimpeza(db, modelo, l.id);
    return NextResponse.json({ ok: true, status: r.status, resumo: r.resultado.resumo });
  }
  return NextResponse.json({ error: "acao inválida" }, { status: 400 });
}
