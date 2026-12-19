import "server-only";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { mercadoPorData, percentil, receitaPorPredio, type LinhaColeta, type MercadoDoDia } from "@/lib/agentes/preco/mercado";
import { proporTarifas, resumirLote, type LinhaProposta, type RegraPreco, type TarifaVigente } from "@/lib/agentes/preco/motor";
import { criarItemFila } from "@/lib/dados/fila-supabase";
import { registroDeEventosSupabase } from "@/lib/dados/eventos-supabase";
import { hojeEmJoaoPessoa, somarDias } from "@/lib/dominio/datas";
import { criarChannelManager, OperacaoNaoSuportada, type ChannelManager } from "@/lib/integracoes/channel-manager";
import { registrarExecutor } from "./cockpit";

export const NOME_AGENTE_PRECO = "preco-v1";
export const HORIZONTE_DIAS = 90;

/** O PostgREST devolve no máximo 1000 linhas por chamada: pagina até acabar. */
async function todasAsLinhas<T>(consulta: (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const tamanho = 1000;
  const linhas: T[] = [];
  for (let de = 0; ; de += tamanho) {
    const { data, error } = await consulta(de, de + tamanho - 1);
    if (error) throw error;
    linhas.push(...(data ?? []));
    if (!data || data.length < tamanho) return linhas;
  }
}

type LinhaUltimaLeitura = { concorrente_id: string; data: string; coletado_em: string; disponivel: boolean; preco: number | null; ultimo_preco: number | null };

/** Mercado por noite do comp set de um imóvel, a partir da série histórica. */
export async function carregarMercado(db: SupabaseClient, imovelId: string, de: string, ate: string): Promise<Map<string, MercadoDoDia>> {
  const linhas = await todasAsLinhas<LinhaUltimaLeitura>((a, b) =>
    db
      .from("v_mercado_ultima_leitura")
      .select("concorrente_id, data, coletado_em, disponivel, preco, ultimo_preco")
      .eq("imovel_id", imovelId)
      .gte("data", de)
      .lt("data", ate)
      .order("data")
      .order("concorrente_id")
      .range(a, b),
  );
  const coletas: LinhaColeta[] = [];
  for (const l of linhas) {
    coletas.push({ concorrenteId: l.concorrente_id, coletadoEm: l.coletado_em, data: l.data, disponivel: l.disponivel, preco: l.preco == null ? null : Number(l.preco) });
    // Preço anunciado antes de fechar: entra na mediana geral da noite.
    if (l.preco == null && l.ultimo_preco != null) {
      coletas.push({ concorrenteId: l.concorrente_id, coletadoEm: "0000-00-00", data: l.data, disponivel: true, preco: Number(l.ultimo_preco) });
    }
  }
  return mercadoPorData(coletas);
}

function regraDaLinha(r: Record<string, unknown>): RegraPreco {
  const n = (v: unknown) => Number(v);
  return {
    piso: n(r.piso),
    teto: n(r.teto),
    tarifaBase: r.tarifa_base == null ? null : n(r.tarifa_base),
    premioMin: n(r.premio_min),
    premioMax: n(r.premio_max),
    diasLonge: n(r.dias_longe),
    descontoMax: n(r.desconto_max),
    minimoNoites: n(r.minimo_noites),
    minimoNoitesPerto: n(r.minimo_noites_perto),
  };
}

async function carregarTarifas(db: SupabaseClient, imovelId: string, de: string, ate: string) {
  const { data } = await db.from("tarifas_imovel").select("data, tarifa, minimo_noites").eq("imovel_id", imovelId).gte("data", de).lt("data", ate);
  return new Map<string, TarifaVigente>((data ?? []).map((t) => [t.data as string, { tarifa: Number(t.tarifa), minimoNoites: Number(t.minimo_noites) }]));
}

async function carregarNoitesVendidas(db: SupabaseClient, imovelId: string, de: string, ate: string) {
  const { data } = await db
    .from("reservas")
    .select("checkin, checkout")
    .eq("imovel_id", imovelId)
    .neq("status", "cancelada")
    .lt("checkin", ate)
    .gt("checkout", de);
  const noites = new Set<string>();
  for (const r of data ?? []) {
    for (let d = r.checkin as string; d < (r.checkout as string); d = somarDias(d, 1)) noites.add(d);
  }
  return noites;
}

export interface ResultadoMotor {
  imovelId: string;
  loteId: string | null;
  linhas: number;
  erro?: string;
}

/**
 * Roda o motor para cada imóvel com regra ativa e manda um lote por imóvel
 * para o cockpit. Lote pendente de ontem expira: o mercado mudou.
 */
export async function rodarMotorDePreco(db: SupabaseClient, opcoes: { hoje?: string; imovelId?: string } = {}): Promise<ResultadoMotor[]> {
  const hoje = opcoes.hoje ?? hojeEmJoaoPessoa();
  const ate = somarDias(hoje, HORIZONTE_DIAS);
  let consulta = db.from("regras_preco_imovel").select("*, imoveis(nome, diaria)").eq("ativo", true);
  if (opcoes.imovelId) consulta = consulta.eq("imovel_id", opcoes.imovelId);
  const { data: regras, error } = await consulta;
  if (error) throw error;
  const eventos = registroDeEventosSupabase(db);
  const resultados: ResultadoMotor[] = [];

  for (const r of regras ?? []) {
    const imovelId = r.imovel_id as string;
    const imovel = r.imoveis as unknown as { nome: string; diaria: number | null } | null;
    try {
      const [mercado, tarifasAtuais, noitesVendidas] = await Promise.all([
        carregarMercado(db, imovelId, hoje, ate),
        carregarTarifas(db, imovelId, hoje, ate),
        carregarNoitesVendidas(db, imovelId, hoje, ate),
      ]);
      const linhas = proporTarifas({
        hoje,
        horizonteDias: HORIZONTE_DIAS,
        regra: regraDaLinha(r),
        mercado,
        tarifasAtuais,
        noitesVendidas,
        tarifaPadrao: imovel?.diaria == null ? null : Number(imovel.diaria),
      });

      // Expira o lote anterior ainda pendente deste imóvel.
      const { data: antigos } = await db
        .from("fila_aprovacao")
        .update({ status: "expirado", decidido_em: new Date().toISOString() })
        .eq("entidade", "lote_tarifa")
        .eq("imovel_id", imovelId)
        .eq("status", "pendente")
        .select("entidade_id");
      const lotesAntigos = (antigos ?? []).map((a) => a.entidade_id as string).filter(Boolean);
      if (lotesAntigos.length) await db.from("propostas_tarifa").update({ status: "expirada" }).in("lote_id", lotesAntigos).eq("status", "pendente");

      if (linhas.length === 0) {
        resultados.push({ imovelId, loteId: null, linhas: 0 });
        continue;
      }
      const loteId = await criarLote(db, imovelId, imovel?.nome ?? "Imóvel", linhas);
      await eventos.registrar({ entidade: "lote_tarifa", entidadeId: loteId, tipo: "preco.lote_proposto", autorTipo: "agente", autor: NOME_AGENTE_PRECO, dados: { imovelId, linhas: linhas.length } });
      resultados.push({ imovelId, loteId, linhas: linhas.length });
    } catch (e) {
      resultados.push({ imovelId, loteId: null, linhas: 0, erro: e instanceof Error ? e.message : String(e) });
    }
  }
  return resultados;
}

async function criarLote(db: SupabaseClient, imovelId: string, nomeImovel: string, linhas: LinhaProposta[]): Promise<string> {
  const loteId = randomUUID();
  const { error } = await db.from("propostas_tarifa").insert(
    linhas.map((l) => ({
      lote_id: loteId,
      imovel_id: imovelId,
      data: l.data,
      tarifa_atual: l.atual,
      tarifa_proposta: l.proposto,
      minimo_noites: l.minimo,
      motivo: l.motivo,
      ocupacao_mercado: l.ocupacaoMercado,
      referencia: l.referencia,
      percentil: l.percentil,
    })),
  );
  if (error) throw error;
  const quedaForte = linhas.some((l) => l.atual != null && l.proposto < l.atual * 0.8);
  await criarItemFila(db, {
    tipo: "tarifa",
    categoria: "preco.tarifa",
    prioridade: quedaForte ? 2 : 1,
    risco: quedaForte ? "medio" : "baixo",
    titulo: `Tarifas de ${nomeImovel}: próximos ${HORIZONTE_DIAS} dias`,
    resumo: resumirLote(linhas),
    motivo: "Regra da Yield: 10 a 20% acima do comp set longe da data; perto da data segue a ocupação do mercado, sem furar piso e teto.",
    fontes: [{ chave: "mercado.comp_set", rotulo: "Comp set do Modo Watch", trecho: `Última coleta, ${linhas.length} noites com mudança` }],
    imovelId,
    entidade: "lote_tarifa",
    entidadeId: loteId,
    agente: NOME_AGENTE_PRECO,
    dados: {
      linhas: linhas.map((l) => ({
        data: l.data,
        atual: l.atual,
        proposto: l.proposto,
        minimo: l.minimo,
        motivo: l.motivo,
        ocupacao: l.ocupacaoMercado,
        percentil: l.percentil,
      })),
    },
  });
  return loteId;
}

/**
 * Lote aprovado: publica no channel manager quando ele suporta tarifas;
 * senão grava como vigente e marca "pronta para lançar" manualmente.
 */
export async function aplicarLote(db: SupabaseClient, loteId: string, provedor: ChannelManager = criarChannelManager()) {
  const { data: linhas } = await db.from("propostas_tarifa").select("id, imovel_id, data, tarifa_proposta, minimo_noites").eq("lote_id", loteId).eq("status", "pendente").order("data");
  if (!linhas?.length) return { status: "vazio" as const, linhas: 0 };
  const imovelId = linhas[0].imovel_id as string;
  const { data: im } = await db.from("imoveis").select("id, ical_url, channel_manager_id").eq("id", imovelId).single();

  let status: "publicada" | "pronta_manual" | "falhou" = "pronta_manual";
  let erro: string | null = null;
  if (provedor.capacidades.publicarTarifas && im?.channel_manager_id) {
    try {
      await provedor.publicarTarifas(
        { imovelId, idNoProvedor: im.channel_manager_id as string, icalUrl: im.ical_url as string | null },
        linhas.map((l) => ({ data: l.data as string, preco: Number(l.tarifa_proposta), minimoNoites: Number(l.minimo_noites) })),
      );
      status = "publicada";
    } catch (e) {
      if (!(e instanceof OperacaoNaoSuportada)) {
        status = "falhou";
        erro = e instanceof Error ? e.message : String(e);
      }
    }
  }

  if (status !== "falhou") {
    await db.from("tarifas_imovel").upsert(
      linhas.map((l) => ({
        imovel_id: imovelId,
        data: l.data,
        tarifa: l.tarifa_proposta,
        minimo_noites: l.minimo_noites,
        origem: "motor",
        publicada: status === "publicada",
        atualizado_em: new Date().toISOString(),
      })),
      { onConflict: "imovel_id,data" },
    );
  }
  await db.from("propostas_tarifa").update({ status }).eq("lote_id", loteId).eq("status", "pendente");
  return { status, linhas: linhas.length, erro, provedor: provedor.nome };
}

registrarExecutor("lote_tarifa", async ({ db, item, decisao }) => {
  const loteId = item.entidade_id!;
  if (!decisao.executar) {
    await db.from("propostas_tarifa").update({ status: "rejeitada" }).eq("lote_id", loteId).eq("status", "pendente");
    return;
  }
  return aplicarLote(db, loteId);
});

/** Painel de mercado de um imóvel: ocupação por data, percentil e receita por prédio. */
export async function painelMercado(db: SupabaseClient, imovelId: string, opcoes: { hoje?: string; dias?: number } = {}) {
  const hoje = opcoes.hoje ?? hojeEmJoaoPessoa();
  const dias = opcoes.dias ?? 30;
  const ate = somarDias(hoje, dias);
  const [mercado, tarifas, regra, concorrentes, vendidas] = await Promise.all([
    carregarMercado(db, imovelId, hoje, ate),
    carregarTarifas(db, imovelId, hoje, ate),
    db.from("regras_preco_imovel").select("*").eq("imovel_id", imovelId).maybeSingle(),
    db.from("watch_concorrentes").select("id, predio").eq("imovel_id", imovelId).eq("ativo", true),
    todasAsLinhas<{ concorrente_id: string; data: string; vista_ocupada_em: string; vista_disponivel_em: string; preco: number }>((a, b) =>
      db
        .from("v_mercado_noites_vendidas")
        .select("concorrente_id, data, vista_ocupada_em, vista_disponivel_em, preco")
        .eq("imovel_id", imovelId)
        .gte("data", somarDias(hoje, -30))
        .lt("data", ate)
        .range(a, b),
    ),
  ]);

  const datas = [...mercado.values()]
    .sort((x, y) => x.data.localeCompare(y.data))
    .map((m) => {
      const t = tarifas.get(m.data)?.tarifa ?? null;
      return {
        data: m.data,
        ocupacao: m.ocupacao,
        amostra: m.amostra,
        mediana: m.medianaDisponiveis ?? m.medianaGeral,
        nossaTarifa: t,
        percentil: t == null ? null : percentil(t, m.precosDisponiveis),
      };
    });

  // Reconstrói as duas leituras de cada noite vendida para a função pura.
  const linhas: LinhaColeta[] = vendidas.flatMap((v) => [
    { concorrenteId: v.concorrente_id, coletadoEm: v.vista_disponivel_em, data: v.data, disponivel: true, preco: Number(v.preco) },
    { concorrenteId: v.concorrente_id, coletadoEm: v.vista_ocupada_em, data: v.data, disponivel: false, preco: null },
  ]);
  const ccs = (concorrentes.data ?? []).map((c) => ({ id: c.id as string, predio: c.predio as string | null }));
  return {
    hoje,
    regra: regra.data ?? null,
    concorrentes: ccs.length,
    datas,
    receitaPassada: receitaPorPredio(ccs, linhas, somarDias(hoje, -30), hoje),
    receitaFutura: receitaPorPredio(ccs, linhas, hoje, ate),
  };
}
