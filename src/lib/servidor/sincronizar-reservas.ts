import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { criarChannelManager, type ChannelManager } from "@/lib/integracoes/channel-manager";
import { sincronizarImovel, type ResultadoSincronizacao } from "@/lib/integracoes/sincronizacao";
import { repositorioSincronizacaoSupabase } from "@/lib/dados/sincronizacao-supabase";
import { criarTarefasParaReserva } from "@/lib/queries";
import { hojeEmJoaoPessoa } from "@/lib/dominio/datas";

/** Chamado depois de cada imóvel sincronizado (o módulo de limpeza se pendura aqui). */
export type AposSincronizar = (db: SupabaseClient, resultado: ResultadoSincronizacao) => Promise<void>;
const ganchos: AposSincronizar[] = [];
export function aoSincronizar(gancho: AposSincronizar) {
  ganchos.push(gancho);
}

export async function sincronizarReservas(
  db: SupabaseClient,
  opcoes: { imovelId?: string; provedor?: ChannelManager } = {},
) {
  const provedor = opcoes.provedor ?? criarChannelManager();
  let consulta = db.from("imoveis").select("id, nome, ical_url, channel_manager_id");
  if (opcoes.imovelId) consulta = consulta.eq("id", opcoes.imovelId);
  const { data: imoveis, error } = await consulta;
  if (error) throw error;

  const repo = repositorioSincronizacaoSupabase(db);
  const hoje = hojeEmJoaoPessoa();
  const resultados: (ResultadoSincronizacao | { imovelId: string; erro: string })[] = [];

  for (const im of imoveis ?? []) {
    const imovel = { imovelId: im.id as string, icalUrl: im.ical_url as string | null, idNoProvedor: im.channel_manager_id as string | null };
    if (provedor.nome === "ical" && !imovel.icalUrl) continue;
    if (provedor.nome === "stays" && !imovel.idNoProvedor) continue;

    const { data: log } = await db.from("sincronizacoes").insert({ imovel_id: imovel.imovelId, provedor: provedor.nome }).select("id").single();
    try {
      const r = await sincronizarImovel({ imovel, provedor, repo, hoje });
      // Mantém o comportamento anterior: tarefas padrão para cada reserva nova.
      for (const id of r.criadas) {
        const { data: res } = await db.from("reservas").select("checkin, checkout, tipo").eq("id", id).single();
        if (res && res.tipo !== "bloqueio") {
          await criarTarefasParaReserva(id, res.checkin as string, res.checkout as string, imovel.imovelId, db).catch((e) =>
            console.error("[sincronizar] tarefas padrão falharam", id, e),
          );
        }
      }
      for (const g of ganchos) await g(db, r);
      await db.from("imoveis").update({ ical_last_sync: new Date().toISOString() }).eq("id", imovel.imovelId);
      if (log) {
        await db.from("sincronizacoes").update({
          status: "ok", concluida_em: new Date().toISOString(),
          criadas: r.criadas.length, atualizadas: r.atualizadas.length, canceladas: r.canceladas.length,
        }).eq("id", log.id);
      }
      resultados.push(r);
    } catch (e) {
      const erro = e instanceof Error ? e.message : String(e);
      if (log) await db.from("sincronizacoes").update({ status: "erro", erro, concluida_em: new Date().toISOString() }).eq("id", log.id);
      resultados.push({ imovelId: imovel.imovelId, erro });
    }
  }
  return { provedor: provedor.nome, resultados };
}
