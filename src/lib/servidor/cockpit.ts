import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { decidir, type AcaoCockpit, type Decisao } from "@/lib/dominio/cockpit";
import { registroDeEventosSupabase } from "@/lib/dados/eventos-supabase";
import { criarWhatsApp, type ProvedorWhatsApp } from "@/lib/integracoes/whatsapp";

export interface ItemFila {
  id: string;
  tipo: string;
  categoria: string;
  status: string;
  entidade: string | null;
  entidade_id: string | null;
  conteudo_proposto: string | null;
  agente: string;
  resumo: string | null;
  motivo: string;
  imovel_id: string | null;
  reserva_id: string | null;
  dados: Record<string, unknown>;
}

export interface ContextoExecucao {
  db: SupabaseClient;
  item: ItemFila;
  decisao: Decisao;
  acao: AcaoCockpit;
  utilizadorId: string;
  whatsapp: ProvedorWhatsApp;
}

/** Efeito de uma decisão por tipo de entidade (mensagem, lote de tarifa, limpeza...). */
export type Executor = (ctx: ContextoExecucao) => Promise<Record<string, unknown> | void>;
const executores = new Map<string, Executor>();
export function registrarExecutor(entidade: string, executor: Executor) {
  executores.set(entidade, executor);
}

/** Envia (ou simula) uma mensagem de saída já aprovada. */
export async function enviarMensagemAprovada(db: SupabaseClient, whatsapp: ProvedorWhatsApp, mensagemId: string) {
  const { data: m } = await db
    .from("mensagens")
    .select("id, texto, conversa_id, reserva_id, conversas(contato, canal), reservas(hospede_telefone)")
    .eq("id", mensagemId)
    .single();
  if (!m) throw new Error("Mensagem não encontrada");
  const conversa = m.conversas as unknown as { contato: string; canal: string } | null;
  const reserva = m.reservas as unknown as { hospede_telefone: string | null } | null;
  const telefone = conversa?.canal === "whatsapp" ? conversa.contato : reserva?.hospede_telefone;
  if (!telefone) {
    await db.from("mensagens").update({ status: "falhou", erro: "Sem telefone do hóspede" }).eq("id", m.id);
    return { status: "falhou" as const, erro: "Sem telefone do hóspede" };
  }
  try {
    const r = await whatsapp.enviarTexto(telefone, m.texto);
    const status = whatsapp.real ? "enviada" : "envio_simulado";
    await db.from("mensagens").update({ status, enviada_em: new Date().toISOString(), id_externo: r.idExterno }).eq("id", m.id);
    return { status, idExterno: r.idExterno };
  } catch (e) {
    const erro = e instanceof Error ? e.message : String(e);
    await db.from("mensagens").update({ status: "falhou", erro }).eq("id", m.id);
    return { status: "falhou" as const, erro };
  }
}

registrarExecutor("mensagem", async ({ db, item, decisao, acao, whatsapp }) => {
  const id = item.entidade_id!;
  if (!decisao.executar) {
    await db.from("mensagens").update({ status: "descartada" }).eq("id", id);
    if (acao === "assumir") {
      const { data: m } = await db.from("mensagens").select("conversa_id").eq("id", id).single();
      if (m?.conversa_id) await db.from("conversas").update({ status: "humano" }).eq("id", m.conversa_id);
    }
    return;
  }
  const { data: m } = await db.from("mensagens").select("agendada_para").eq("id", id).single();
  await db.from("mensagens").update({ texto: decisao.conteudoFinal, status: "aprovada", autor: decisao.status === "editado" ? "humano" : "agente" }).eq("id", id);
  // Programada para o futuro: o cron envia na hora. Senão, sai agora.
  if (m?.agendada_para && m.agendada_para > new Date().toISOString()) return { agendada_para: m.agendada_para };
  return enviarMensagemAprovada(db, whatsapp, id);
});

registrarExecutor("conversa", async ({ db, item, acao }) => {
  if (acao === "assumir" && item.entidade_id) await db.from("conversas").update({ status: "humano" }).eq("id", item.entidade_id);
});

export async function decidirItem(
  db: SupabaseClient,
  args: { itemId: string; acao: AcaoCockpit; texto?: string | null; utilizadorId: string; whatsapp?: ProvedorWhatsApp },
) {
  const { data: item, error } = await db.from("fila_aprovacao").select("*").eq("id", args.itemId).single();
  if (error || !item) throw new Error("Item não encontrado");
  if (item.status !== "pendente") throw new Error(`Item já decidido (${item.status})`);

  const decisao = decidir(args.acao, item.conteudo_proposto, args.texto);

  // Trava otimista: só decide se ainda estiver pendente (dois sócios no celular).
  const { data: atualizado } = await db
    .from("fila_aprovacao")
    .update({ status: decisao.status, conteudo_final: decisao.conteudoFinal, decidido_por: args.utilizadorId, decidido_em: new Date().toISOString() })
    .eq("id", item.id)
    .eq("status", "pendente")
    .select("id");
  if (!atualizado?.length) throw new Error("Item decidido por outra pessoa agora há pouco");

  await db.from("casos_avaliacao").insert({
    fila_item_id: item.id,
    categoria: item.categoria,
    agente: item.agente,
    entrada: { resumo: item.resumo, motivo: item.motivo, dados: item.dados, fontes: item.fontes },
    saida_agente: item.conteudo_proposto,
    saida_humana: decisao.conteudoFinal,
    resultado: decisao.resultadoCaso,
  });

  const executor = item.entidade ? executores.get(item.entidade) : undefined;
  const efeito = executor
    ? await executor({ db, item: item as ItemFila, decisao, acao: args.acao, utilizadorId: args.utilizadorId, whatsapp: args.whatsapp ?? criarWhatsApp() })
    : undefined;

  await registroDeEventosSupabase(db).registrar({
    entidade: item.entidade ?? "fila", entidadeId: item.entidade_id ?? item.id, tipo: `cockpit.${decisao.status}`,
    autorTipo: "humano", autor: args.utilizadorId, motivo: item.motivo, dados: { fila_id: item.id, efeito: efeito ?? null },
  });
  return { status: decisao.status, efeito: efeito ?? null };
}
