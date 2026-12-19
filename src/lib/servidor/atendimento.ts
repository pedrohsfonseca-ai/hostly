import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { atenderMensagem, NOME_AGENTE } from "@/lib/agentes/atendimento/agente";
import type { ContextoAtendimento, ManualImovel } from "@/lib/agentes/atendimento/contexto";
import { criarItemFila } from "@/lib/dados/fila-supabase";
import { registroDeEventosSupabase } from "@/lib/dados/eventos-supabase";
import { normalizarTelefone } from "@/lib/dados/sincronizacao-supabase";
import { somarDias, hojeEmJoaoPessoa } from "@/lib/dominio/datas";
import type { ModeloIA } from "@/lib/ia/modelo";
import type { MensagemRecebida } from "@/lib/integracoes/whatsapp";

/** Encontra a reserva ativa (ou a próxima) do hóspede pelo telefone. */
async function reservaDoTelefone(db: SupabaseClient, telefone: string) {
  const hoje = hojeEmJoaoPessoa();
  const { data } = await db
    .from("reservas")
    .select("id, imovel_id, hospede_id, checkin, checkout, hospede, num_adultos, plataforma, status")
    .eq("hospede_telefone", telefone)
    .neq("status", "cancelada")
    .gte("checkout", somarDias(hoje, -2))
    .order("checkin", { ascending: true })
    .limit(1);
  return data?.[0] ?? null;
}

async function conversaPara(db: SupabaseClient, telefone: string, reserva: Awaited<ReturnType<typeof reservaDoTelefone>>) {
  const { data: existente } = await db
    .from("conversas")
    .select("id, reserva_id, imovel_id, status")
    .eq("canal", "whatsapp")
    .eq("contato", telefone)
    .neq("status", "encerrada")
    .order("ultima_mensagem_em", { ascending: false })
    .limit(1);
  if (existente?.[0]) {
    const c = existente[0];
    if (reserva && c.reserva_id !== reserva.id) {
      await db.from("conversas").update({ reserva_id: reserva.id, imovel_id: reserva.imovel_id }).eq("id", c.id);
      return { ...c, reserva_id: reserva.id, imovel_id: reserva.imovel_id };
    }
    return c;
  }
  const { data, error } = await db
    .from("conversas")
    .insert({ canal: "whatsapp", contato: telefone, reserva_id: reserva?.id ?? null, imovel_id: reserva?.imovel_id ?? null, hospede_id: reserva?.hospede_id ?? null })
    .select("id, reserva_id, imovel_id, status")
    .single();
  if (error) throw error;
  return data;
}

export async function carregarContexto(db: SupabaseClient, conversaId: string, reservaId: string | null, imovelId: string | null): Promise<ContextoAtendimento | null> {
  if (!imovelId) return null;
  const [{ data: imovel }, { data: manual }, { data: reserva }, { data: historico }] = await Promise.all([
    db.from("imoveis").select("id, nome, bairro, cidade").eq("id", imovelId).single(),
    db.from("manuais_imovel").select("*").eq("imovel_id", imovelId).maybeSingle(),
    reservaId ? db.from("reservas").select("id, checkin, checkout, hospede, num_adultos, plataforma, status").eq("id", reservaId).single() : Promise.resolve({ data: null }),
    db.from("mensagens").select("autor, texto, criado_em, status").eq("conversa_id", conversaId).in("status", ["recebida", "enviada", "envio_simulado"]).order("criado_em", { ascending: true }).limit(30),
  ]);
  if (!imovel) return null;
  return {
    imovel: { id: imovel.id, nome: imovel.nome, bairro: imovel.bairro, cidade: imovel.cidade },
    manual: (manual as ManualImovel | null) ?? null,
    reserva: reserva
      ? { id: reserva.id, checkin: reserva.checkin, checkout: reserva.checkout, hospede: reserva.hospede, numHospedes: reserva.num_adultos, plataforma: reserva.plataforma, status: reserva.status }
      : null,
    historico: (historico ?? []).map((h) => ({ autor: h.autor, texto: h.texto, em: h.criado_em })),
    agora: new Date().toISOString(),
  };
}

/**
 * Entrada de mensagem de hóspede pelo WhatsApp: grava, roda o agente e põe o
 * rascunho (ou a escalada) na fila. Nunca envia nada.
 */
export async function processarMensagemHospede(db: SupabaseClient, modelo: ModeloIA, msg: MensagemRecebida) {
  const eventos = registroDeEventosSupabase(db);
  const telefone = normalizarTelefone(msg.telefone) ?? msg.telefone;
  const reserva = await reservaDoTelefone(db, telefone);
  const conversa = await conversaPara(db, telefone, reserva);

  const { data: entrada, error: erroEntrada } = await db
    .from("mensagens")
    .insert({ conversa_id: conversa.id, reserva_id: conversa.reserva_id, direcao: "entrada", autor: "hospede", texto: msg.texto, status: "recebida", id_externo: msg.idExterno, criado_em: msg.recebidaEm })
    .select("id")
    .single();
  if (erroEntrada) {
    if (erroEntrada.code === "23505") return { duplicada: true as const };
    throw erroEntrada;
  }
  await db.from("conversas").update({ ultima_mensagem_em: msg.recebidaEm }).eq("id", conversa.id);

  // Conversa assumida por humano: o agente não interfere, só avisa.
  if (conversa.status === "humano") {
    await criarItemFila(db, {
      tipo: "alerta", categoria: "atendimento.geral", prioridade: 1, risco: "medio",
      titulo: `Nova mensagem em conversa assumida (${msg.nome ?? telefone})`, resumo: msg.texto.slice(0, 200),
      motivo: "Conversa está com humano: o agente não responde.", imovelId: conversa.imovel_id, reservaId: conversa.reserva_id,
      entidade: "conversa", entidadeId: conversa.id, agente: NOME_AGENTE,
    });
    return { conversaId: conversa.id, mensagemId: entrada.id, acao: "humano" as const };
  }

  const contexto = await carregarContexto(db, conversa.id, conversa.reserva_id, conversa.imovel_id);
  if (!contexto) {
    const id = await criarItemFila(db, {
      tipo: "alerta", categoria: "atendimento.geral", prioridade: 1, risco: "medio",
      titulo: `Mensagem de número sem reserva (${msg.nome ?? telefone})`, resumo: msg.texto.slice(0, 200),
      motivo: "Telefone não bate com nenhuma reserva ativa: identificar o hóspede ou responder à mão.",
      entidade: "conversa", entidadeId: conversa.id, agente: NOME_AGENTE, dados: { telefone },
    });
    return { conversaId: conversa.id, mensagemId: entrada.id, filaId: id, acao: "sem_reserva" as const };
  }

  const r = await atenderMensagem({ texto: msg.texto, contexto, modelo });
  const { data: rascunho, error: erroRascunho } = await db
    .from("mensagens")
    .insert({ conversa_id: conversa.id, reserva_id: conversa.reserva_id, direcao: "saida", autor: "agente", texto: r.resposta, status: "rascunho" })
    .select("id")
    .single();
  if (erroRascunho) throw erroRascunho;

  const filaId = await criarItemFila(db, {
    tipo: r.acao === "escalar" ? "alerta" : "mensagem",
    categoria: r.categoria,
    prioridade: r.prioridade,
    risco: r.risco,
    titulo: `${contexto.reserva?.hospede ?? msg.nome ?? telefone} · ${contexto.imovel.nome}`,
    resumo: `${r.resumo}\n\nMensagem: "${msg.texto.slice(0, 500)}"`,
    motivo: r.motivo,
    fontes: r.fontes,
    imovelId: contexto.imovel.id,
    reservaId: contexto.reserva?.id ?? null,
    entidade: "mensagem",
    entidadeId: rascunho.id,
    conteudoProposto: r.resposta,
    agente: NOME_AGENTE,
    dados: { idioma: r.idioma, mensagem_entrada_id: entrada.id, telefone },
  });

  await eventos.registrar({
    entidade: "mensagem", entidadeId: rascunho.id, tipo: r.acao === "escalar" ? "mensagem.escalada" : "mensagem.rascunho",
    autorTipo: "agente", autor: NOME_AGENTE, motivo: r.motivo, fonte: r.fontes.map((f) => f.chave).join(", ") || null,
    dados: { categoria: r.categoria, risco: r.risco, fila_id: filaId },
  });
  return { conversaId: conversa.id, mensagemId: entrada.id, filaId, acao: r.acao };
}
