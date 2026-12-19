import type { SupabaseClient } from "@supabase/supabase-js";
import type { ReservaExterna } from "@/lib/integracoes/channel-manager/tipos";
import {
  nomeExibicao,
  type MudancaReserva,
  type OrigemReserva,
  type RepositorioSincronizacao,
  type ReservaLocal,
} from "@/lib/integracoes/sincronizacao";
import { registroDeEventosSupabase } from "./eventos-supabase";

/** Normaliza telefone para dígitos com DDI (padrão Brasil). */
export function normalizarTelefone(bruto: string | null | undefined): string | null {
  if (!bruto) return null;
  const digitos = bruto.replace(/\D/g, "");
  if (digitos.length < 10) return null;
  return digitos.length <= 11 ? `55${digitos}` : digitos;
}

async function garantirHospede(db: SupabaseClient, r: ReservaExterna): Promise<string | null> {
  if (r.tipo === "bloqueio" || !r.hospedeNome) return null;
  const telefone = normalizarTelefone(r.hospedeTelefone);
  if (telefone) {
    const { data } = await db
      .from("hospedes")
      .upsert({ nome: r.hospedeNome, telefone, email: r.hospedeEmail ?? null, updated_at: new Date().toISOString() }, { onConflict: "telefone" })
      .select("id")
      .single();
    return (data?.id as string) ?? null;
  }
  const { data } = await db.from("hospedes").insert({ nome: r.hospedeNome, email: r.hospedeEmail ?? null }).select("id").single();
  return (data?.id as string) ?? null;
}

export function repositorioSincronizacaoSupabase(db: SupabaseClient): RepositorioSincronizacao {
  const eventos = registroDeEventosSupabase(db);
  return {
    async reservasDoImovel(imovelId: string, origem: OrigemReserva): Promise<ReservaLocal[]> {
      const { data, error } = await db
        .from("reservas")
        .select("id, id_externo, checkin, checkout, status, tipo, hospede, valor")
        .eq("imovel_id", imovelId)
        .eq("origem", origem)
        .not("id_externo", "is", null);
      if (error) throw error;
      return (data ?? []).map((r) => ({
        id: r.id as string,
        idExterno: r.id_externo as string,
        checkin: r.checkin as string,
        checkout: r.checkout as string,
        status: r.status as string,
        tipo: (r.tipo as "reserva" | "bloqueio") ?? "reserva",
        hospede: r.hospede as string,
        valor: Number(r.valor ?? 0),
      }));
    },

    async criarReserva(imovelId: string, origem: OrigemReserva, r: ReservaExterna) {
      const hospedeId = await garantirHospede(db, r);
      const { data, error } = await db
        .from("reservas")
        .insert({
          imovel_id: imovelId,
          origem,
          id_externo: r.idExterno,
          // Compatível com o sync iCal anterior, que deduplicava por ical_uid.
          ical_uid: origem === "ical" ? `${imovelId}#${r.idExterno}` : null,
          hospede: nomeExibicao(r),
          hospede_id: hospedeId,
          hospede_telefone: normalizarTelefone(r.hospedeTelefone),
          hospede_email: r.hospedeEmail ?? null,
          checkin: r.checkin,
          checkout: r.checkout,
          valor: r.valorTotal ?? 0,
          plataforma: r.canal,
          tipo: r.tipo,
          status: r.status,
          pagamento: "pendente",
          codigo_confirmacao: r.codigoConfirmacao ?? null,
          num_adultos: r.numHospedes ?? null,
          data_reserva: new Date().toISOString().slice(0, 10),
        })
        .select("id")
        .single();
      if (error) throw error;
      return data.id as string;
    },

    async atualizarReserva(id: string, mudancas: MudancaReserva["mudancas"]) {
      const { error } = await db
        .from("reservas")
        .update({
          ...mudancas,
          ...(mudancas.status === "cancelada" ? { data_cancelamento: new Date().toISOString().slice(0, 10) } : {}),
          atualizado_em: new Date().toISOString(),
        })
        .eq("id", id);
      if (error) throw error;
    },

    async cancelarReserva(id: string) {
      const { error } = await db
        .from("reservas")
        .update({ status: "cancelada", data_cancelamento: new Date().toISOString().slice(0, 10), atualizado_em: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },

    registrarEvento: eventos.registrar,
  };
}
