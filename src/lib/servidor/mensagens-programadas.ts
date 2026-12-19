import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { planejarMensagensProgramadas } from "@/lib/agentes/atendimento/etapas";
import type { ManualImovel } from "@/lib/agentes/atendimento/contexto";
import { criarItemFila, existePendente } from "@/lib/dados/fila-supabase";
import { hojeEmJoaoPessoa, somarDias } from "@/lib/dominio/datas";
import type { ProvedorWhatsApp } from "@/lib/integracoes/whatsapp";
import { enviarMensagemAprovada } from "./cockpit";

const AGENTE = "mensagens-programadas-v1";
const ANTECEDENCIA_FILA_HORAS = 12;

const ROTULO_ETAPA: Record<string, string> = {
  confirmacao: "Confirmação",
  tres_dias_antes: "3 dias antes",
  vespera: "Véspera (acesso)",
  checkin: "Check-in",
  dia_2: "Dia 2",
  vespera_saida: "Véspera da saída",
  pos_estadia: "Pós-estadia",
};

/**
 * 1. Programa as mensagens de cada reserva confirmada (idempotente por etapa).
 * 2. Põe na fila do cockpit as que vencem nas próximas 12 horas.
 * 3. Envia (ou simula) as já aprovadas cujo horário chegou.
 */
export async function rodarMensagensProgramadas(db: SupabaseClient, whatsapp: ProvedorWhatsApp, agora = new Date()) {
  const agoraIso = agora.toISOString();
  const hoje = hojeEmJoaoPessoa(agora);
  const resumo = { programadas: 0, naFila: 0, enviadas: 0 };

  const { data: reservas, error } = await db
    .from("reservas")
    .select("id, imovel_id, checkin, checkout, hospede, created_at, imoveis(nome)")
    .eq("tipo", "reserva")
    .neq("status", "cancelada")
    .gte("checkout", somarDias(hoje, -2));
  if (error) throw error;

  const manuais = new Map<string, ManualImovel | null>();
  for (const r of reservas ?? []) {
    if (!manuais.has(r.imovel_id)) {
      const { data } = await db.from("manuais_imovel").select("*").eq("imovel_id", r.imovel_id).maybeSingle();
      manuais.set(r.imovel_id, (data as ManualImovel | null) ?? null);
    }
    const planejadas = planejarMensagensProgramadas({
      reserva: { checkin: r.checkin, checkout: r.checkout, hospede: r.hospede, criadaEm: r.created_at },
      imovelNome: (r.imoveis as unknown as { nome: string } | null)?.nome ?? "apartamento",
      manual: manuais.get(r.imovel_id) ?? null,
      agora: agoraIso,
    });
    if (!planejadas.length) continue;
    const { data: inseridas } = await db
      .from("mensagens")
      .upsert(
        planejadas.map((p) => ({
          reserva_id: r.id, direcao: "saida", autor: "agente", texto: p.texto, status: "rascunho", etapa: p.etapa, agendada_para: p.agendadaPara,
        })),
        { onConflict: "reserva_id,etapa", ignoreDuplicates: true },
      )
      .select("id");
    resumo.programadas += inseridas?.length ?? 0;
  }

  // 2. Rascunhos que vencem em breve entram na fila.
  const limite = new Date(agora.getTime() + ANTECEDENCIA_FILA_HORAS * 3600_000).toISOString();
  const { data: vencendo } = await db
    .from("mensagens")
    .select("id, etapa, texto, agendada_para, reserva_id, reservas(imovel_id, hospede, checkin, checkout, imoveis(nome))")
    .eq("status", "rascunho")
    .not("etapa", "is", null)
    .lte("agendada_para", limite);
  for (const m of vencendo ?? []) {
    if (await existePendente(db, "mensagem", m.id)) continue;
    const res = m.reservas as unknown as { imovel_id: string; hospede: string; imoveis: { nome: string } | null } | null;
    const pendencias = /\[PREENCHER/.test(m.texto);
    await criarItemFila(db, {
      tipo: "mensagem",
      categoria: "atendimento.programada",
      prioridade: pendencias ? 1 : 2,
      risco: pendencias ? "medio" : "baixo",
      titulo: `${ROTULO_ETAPA[m.etapa!] ?? m.etapa} · ${res?.hospede ?? "Hóspede"} · ${res?.imoveis?.nome ?? ""}`,
      resumo: `Envio previsto para ${new Date(m.agendada_para!).toLocaleString("pt-BR", { timeZone: "America/Fortaleza" })}`,
      motivo: pendencias ? "Manual incompleto: preencha os campos marcados antes de aprovar." : `Mensagem programada da etapa ${ROTULO_ETAPA[m.etapa!] ?? m.etapa}.`,
      imovelId: res?.imovel_id ?? null,
      reservaId: m.reserva_id,
      entidade: "mensagem",
      entidadeId: m.id,
      conteudoProposto: m.texto,
      agente: AGENTE,
      dados: { etapa: m.etapa, agendada_para: m.agendada_para },
    });
    resumo.naFila++;
  }

  // 3. Aprovadas cujo horário chegou.
  const { data: prontas } = await db.from("mensagens").select("id").eq("status", "aprovada").lte("agendada_para", agoraIso);
  for (const m of prontas ?? []) {
    const r = await enviarMensagemAprovada(db, whatsapp, m.id);
    if (r.status !== "falhou") resumo.enviadas++;
  }
  return resumo;
}
