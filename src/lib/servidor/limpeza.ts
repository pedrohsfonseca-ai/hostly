import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { interpretarResposta, prazoDoConvite, ranquearDiaristas, textoConvite, type Diarista } from "@/lib/agentes/limpeza/escala";
import { planejarLimpezas, reconciliarLimpezas, type LimpezaExistente } from "@/lib/agentes/limpeza/janela";
import { NOME_AGENTE_QA, rodarQA, type EntradaQA } from "@/lib/agentes/limpeza/qa";
import { criarItemFila, existePendente } from "@/lib/dados/fila-supabase";
import { registroDeEventosSupabase } from "@/lib/dados/eventos-supabase";
import { normalizarTelefone } from "@/lib/dados/sincronizacao-supabase";
import { hojeEmJoaoPessoa, somarDias } from "@/lib/dominio/datas";
import type { ModeloIA } from "@/lib/ia/modelo";
import type { MensagemRecebida } from "@/lib/integracoes/whatsapp";
import { registrarExecutor } from "./cockpit";
import { aoSincronizar } from "./sincronizar-reservas";

const AGENTE_ESCALA = "escala-limpeza-v1";
export const BUCKET = "limpezas";

function urlApp() {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "https://hostly.vercel.app").replace(/\/$/, "");
}

// ── Reserva → limpeza ────────────────────────────────────────────────

export async function reconciliarLimpezasDoImovel(db: SupabaseClient, imovelId: string) {
  const hoje = hojeEmJoaoPessoa();
  const [{ data: reservas }, { data: manual }, { data: existentes }, { data: imovel }] = await Promise.all([
    db.from("reservas").select("id, checkin, checkout, status, tipo").eq("imovel_id", imovelId).gte("checkout", somarDias(hoje, -1)),
    db.from("manuais_imovel").select("checkin_hora, checkout_hora").eq("imovel_id", imovelId).maybeSingle(),
    db.from("limpezas").select("id, reserva_saida_id, reserva_entrada_id, data, janela_inicio, janela_fim, status").eq("imovel_id", imovelId).gte("data", somarDias(hoje, -1)),
    db.from("imoveis").select("valor_limpeza").eq("id", imovelId).single(),
  ]);
  const planejadas = planejarLimpezas({
    reservas: (reservas ?? []).map((r) => ({ ...r, tipo: r.tipo ?? "reserva" })),
    checkinHora: manual?.checkin_hora ?? "15:00",
    checkoutHora: manual?.checkout_hora ?? "11:00",
    hoje,
  });
  const atuais: LimpezaExistente[] = (existentes ?? []).map((e) => ({
    id: e.id, reservaSaidaId: e.reserva_saida_id, reservaEntradaId: e.reserva_entrada_id, data: e.data,
    janelaInicio: new Date(e.janela_inicio).toISOString(), janelaFim: new Date(e.janela_fim).toISOString(), status: e.status,
  }));
  const plano = reconciliarLimpezas(planejadas, atuais);
  const eventos = registroDeEventosSupabase(db);

  for (const p of plano.criar) {
    const { data } = await db.from("limpezas").insert({
      imovel_id: imovelId, reserva_saida_id: p.reservaSaidaId, reserva_entrada_id: p.reservaEntradaId, data: p.data,
      janela_inicio: p.janelaInicio, janela_fim: p.janelaFim, valor: imovel?.valor_limpeza ?? null,
    }).select("id").single();
    if (data) await eventos.registrar({ entidade: "limpeza", entidadeId: data.id, tipo: "limpeza.criada", autorTipo: "sistema", fonte: `reserva:${p.reservaSaidaId}`, dados: { apertada: p.apertada } });
  }
  for (const u of plano.atualizar) {
    await db.from("limpezas").update({ data: u.planejada.data, janela_inicio: u.planejada.janelaInicio, janela_fim: u.planejada.janelaFim, reserva_entrada_id: u.planejada.reservaEntradaId, updated_at: new Date().toISOString() }).eq("id", u.id);
    await eventos.registrar({ entidade: "limpeza", entidadeId: u.id, tipo: "limpeza.janela_alterada", autorTipo: "sistema", motivo: "Reserva alterada" });
  }
  for (const c of plano.cancelar) {
    await db.from("limpezas").update({ status: "cancelada", updated_at: new Date().toISOString() }).eq("id", c.id);
    await db.from("limpeza_convites").update({ status: "cancelado" }).eq("limpeza_id", c.id).in("status", ["proposto", "enviado", "aceito"]);
    await eventos.registrar({ entidade: "limpeza", entidadeId: c.id, tipo: "limpeza.cancelada", autorTipo: "sistema", motivo: "Reserva cancelada ou removida" });
  }
  return { criadas: plano.criar.length, atualizadas: plano.atualizar.length, canceladas: plano.cancelar.length };
}

aoSincronizar(async (db, r) => {
  if (r.criadas.length || r.atualizadas.length || r.canceladas.length) await reconciliarLimpezasDoImovel(db, r.imovelId);
});

// ── Escala ───────────────────────────────────────────────────────────

function paraDiarista(t: Record<string, unknown>): Diarista {
  return {
    id: t.id as string, nome: t.nome as string, tipo: t.tipo as string, ativo: t.ativo as boolean,
    bairros: (t.bairros as string[]) ?? [], capacidadeDia: t.capacidade_dia as number, diasIndisponiveis: (t.dias_indisponiveis as string[]) ?? [],
  };
}

export async function rodarEscala(db: SupabaseClient, agora = new Date()) {
  const agoraIso = agora.toISOString();
  const hoje = hojeEmJoaoPessoa(agora);
  const resumo = { expirados: 0, propostos: 0, semDiarista: 0 };

  // 1. Convites sem resposta em 2h: expira, volta para a escala e avisa o humano.
  const { data: expirados } = await db
    .from("limpeza_convites")
    .select("id, limpeza_id, terceiros(nome), limpezas(imovel_id, data, imoveis(nome))")
    .eq("status", "enviado")
    .lt("expira_em", agoraIso);
  for (const c of expirados ?? []) {
    await db.from("limpeza_convites").update({ status: "expirado" }).eq("id", c.id);
    await db.from("limpezas").update({ status: "a_escalar", updated_at: agoraIso }).eq("id", c.limpeza_id).eq("status", "convidada");
    const l = c.limpezas as unknown as { imovel_id: string; data: string; imoveis: { nome: string } | null } | null;
    await criarItemFila(db, {
      tipo: "alerta", categoria: "limpeza.escala", prioridade: 1, risco: "medio",
      titulo: `${(c.terceiros as unknown as { nome: string } | null)?.nome ?? "Diarista"} não respondeu · ${l?.imoveis?.nome ?? ""} ${l?.data ?? ""}`,
      motivo: "Sem resposta em 2 horas: o convite expirou e a próxima diarista será proposta.",
      imovelId: l?.imovel_id ?? null, entidade: "limpeza", entidadeId: c.limpeza_id, agente: AGENTE_ESCALA,
    });
    resumo.expirados++;
  }

  // 2. Limpezas dos próximos 7 dias sem diarista: propõe a próxima da fila.
  const { data: abertas } = await db
    .from("limpezas")
    .select("id, imovel_id, data, janela_inicio, janela_fim, valor, token, imoveis(nome, bairro)")
    .eq("status", "a_escalar")
    .gte("data", hoje)
    .lte("data", somarDias(hoje, 7))
    .order("janela_inicio");
  if (!abertas?.length) return resumo;

  const [{ data: terceiros }, { data: ocupacao }] = await Promise.all([
    db.from("terceiros").select("*").eq("ativo", true).eq("tipo", "diarista"),
    db.from("limpezas").select("data, terceiro_id").in("status", ["confirmada", "em_andamento", "em_qa", "correcao", "aprovada"]).gte("data", hoje).not("terceiro_id", "is", null),
  ]);
  const diaristas = (terceiros ?? []).map(paraDiarista);

  for (const l of abertas) {
    const { data: convites } = await db.from("limpeza_convites").select("terceiro_id, status").eq("limpeza_id", l.id);
    if ((convites ?? []).some((c) => c.status === "proposto" || c.status === "enviado")) continue;

    const carga = new Map<string, number>();
    for (const o of ocupacao ?? []) if (o.data === l.data) carga.set(o.terceiro_id, (carga.get(o.terceiro_id) ?? 0) + 1);
    const imovel = l.imoveis as unknown as { nome: string; bairro: string } | null;
    const ranking = ranquearDiaristas({
      data: l.data, bairro: imovel?.bairro ?? "", diaristas, cargaNoDia: carga, jaConvidadas: new Set((convites ?? []).map((c) => c.terceiro_id)),
    });

    if (!ranking.length) {
      if (!(await existePendente(db, "limpeza", l.id))) {
        await criarItemFila(db, {
          tipo: "alerta", categoria: "limpeza.escala", prioridade: 0, risco: "alto",
          titulo: `Sem diarista disponível · ${imovel?.nome ?? ""} ${l.data}`,
          motivo: "Todas as diaristas ativas recusaram, não responderam ou estão lotadas. Escalar à mão.",
          imovelId: l.imovel_id, entidade: "limpeza", entidadeId: l.id, agente: AGENTE_ESCALA,
        });
      }
      resumo.semDiarista++;
      continue;
    }

    const escolhida = ranking[0];
    const valor = l.valor != null ? Number(l.valor) : null;
    const texto = textoConvite({
      nomeDiarista: escolhida.diarista.nome, imovel: imovel?.nome ?? "apartamento", bairro: imovel?.bairro ?? "", data: l.data,
      inicio: l.janela_inicio, fim: l.janela_fim, valor, link: `${urlApp()}/campo/limpeza/${l.token}`,
    });
    const { data: convite, error } = await db.from("limpeza_convites").insert({ limpeza_id: l.id, terceiro_id: escolhida.diarista.id, texto }).select("id").single();
    if (error || !convite) continue;
    await criarItemFila(db, {
      tipo: "limpeza", categoria: "limpeza.escala", prioridade: 1, risco: "baixo",
      titulo: `Convidar ${escolhida.diarista.nome} · ${imovel?.nome ?? ""} ${l.data.slice(8, 10)}/${l.data.slice(5, 7)}`,
      motivo: `Melhor opção: ${escolhida.motivo}.${ranking[1] ? ` Próxima: ${ranking[1].diarista.nome}.` : ""}`,
      imovelId: l.imovel_id, entidade: "convite", entidadeId: convite.id, conteudoProposto: texto, agente: AGENTE_ESCALA,
      dados: { limpeza_id: l.id, terceiro_id: escolhida.diarista.id },
    });
    resumo.propostos++;
  }
  return resumo;
}

registrarExecutor("convite", async ({ db, item, decisao, whatsapp }) => {
  const conviteId = item.entidade_id!;
  if (!decisao.executar) {
    await db.from("limpeza_convites").update({ status: "cancelado" }).eq("id", conviteId);
    return;
  }
  const { data: c } = await db.from("limpeza_convites").select("id, limpeza_id, terceiros(telefone)").eq("id", conviteId).single();
  if (!c) throw new Error("Convite não encontrado");
  const telefone = (c.terceiros as unknown as { telefone: string } | null)?.telefone;
  const agora = new Date();
  const envio = await whatsapp.enviarTexto(telefone!, decisao.conteudoFinal ?? "");
  await db.from("limpeza_convites").update({ status: "enviado", texto: decisao.conteudoFinal, enviado_em: agora.toISOString(), expira_em: prazoDoConvite(agora) }).eq("id", c.id);
  await db.from("limpezas").update({ status: "convidada", updated_at: agora.toISOString() }).eq("id", c.limpeza_id).eq("status", "a_escalar");
  return { envio: whatsapp.real ? "enviado" : "simulado", idExterno: envio.idExterno };
});

// ── Respostas de terceiros pelo WhatsApp ─────────────────────────────

export async function processarMensagemTerceiro(db: SupabaseClient, msg: MensagemRecebida): Promise<Record<string, unknown> | null> {
  const telefone = normalizarTelefone(msg.telefone) ?? msg.telefone;
  const { data: terceiro } = await db.from("terceiros").select("id, nome").eq("telefone", telefone).maybeSingle();
  if (!terceiro) return null;

  const { data: convites } = await db
    .from("limpeza_convites")
    .select("id, limpeza_id, limpezas(imovel_id, data, imoveis(nome))")
    .eq("terceiro_id", terceiro.id)
    .eq("status", "enviado")
    .order("enviado_em", { ascending: false })
    .limit(1);
  const convite = convites?.[0];
  const resposta = interpretarResposta(msg.texto);
  const eventos = registroDeEventosSupabase(db);

  if (convite && resposta) {
    const agora = new Date().toISOString();
    await db.from("limpeza_convites").update({ status: resposta, respondido_em: agora }).eq("id", convite.id);
    if (resposta === "aceito") {
      await db.from("limpezas").update({ status: "confirmada", terceiro_id: terceiro.id, updated_at: agora }).eq("id", convite.limpeza_id);
    } else {
      await db.from("limpezas").update({ status: "a_escalar", updated_at: agora }).eq("id", convite.limpeza_id).eq("status", "convidada");
    }
    await eventos.registrar({ entidade: "limpeza", entidadeId: convite.limpeza_id, tipo: `convite.${resposta}`, autorTipo: "humano", autor: `terceiro:${terceiro.id}`, fonte: `whatsapp:${msg.idExterno}`, dados: { texto: msg.texto } });
    return { terceiro: terceiro.id, convite: convite.id, resposta };
  }

  const l = convite?.limpezas as unknown as { imovel_id: string; imoveis: { nome: string } | null } | null;
  await criarItemFila(db, {
    tipo: "alerta", categoria: "limpeza.escala", prioridade: 1, risco: "medio",
    titulo: `Mensagem de ${terceiro.nome}`, resumo: msg.texto.slice(0, 500),
    motivo: convite ? `Não entendi como SIM ou NÃO para o convite do ${l?.imoveis?.nome ?? "imóvel"}. Responder à mão.` : "Mensagem de terceiro sem convite aberto.",
    imovelId: l?.imovel_id ?? null, entidade: "terceiro", entidadeId: terceiro.id, agente: AGENTE_ESCALA, dados: { telefone },
  });
  return { terceiro: terceiro.id, resposta: null };
}

// ── Página da diarista (link com token) ──────────────────────────────

export async function limpezaPorToken(db: SupabaseClient, token: string) {
  if (!/^[a-f0-9]{32,64}$/.test(token)) return null;
  const { data } = await db
    .from("limpezas")
    .select("id, imovel_id, data, janela_inicio, janela_fim, status, qa_motivo, qa_resultado, terceiro_id, imoveis(nome, bairro)")
    .eq("token", token)
    .maybeSingle();
  return data;
}

export async function assinar(db: SupabaseClient, caminho: string, segundos = 3600) {
  const { data } = await db.storage.from(BUCKET).createSignedUrl(caminho, segundos);
  return data?.signedUrl ?? null;
}

async function baixarBase64(db: SupabaseClient, caminho: string) {
  const { data, error } = await db.storage.from(BUCKET).download(caminho);
  if (error || !data) throw new Error(`Foto indisponível: ${caminho}`);
  const mediaType = (["image/png", "image/webp"].includes(data.type) ? data.type : "image/jpeg") as "image/jpeg" | "image/png" | "image/webp";
  return { tipo: "imagem_base64" as const, mediaType, dados: Buffer.from(await data.arrayBuffer()).toString("base64") };
}

/**
 * Diarista finalizou: roda o QA por visão. Falha grave volta para correção
 * na hora (a diarista vê o motivo na página). Sem falha grave, vai para o
 * cockpit para o humano dar o "pronto" (tudo começa em rascunho).
 */
export async function finalizarLimpeza(db: SupabaseClient, modelo: ModeloIA, limpezaId: string) {
  const { data: l } = await db.from("limpezas").select("id, imovel_id, data, terceiro_id, imoveis(nome)").eq("id", limpezaId).single();
  if (!l) throw new Error("Limpeza não encontrada");
  const [{ data: referencias }, { data: fotos }] = await Promise.all([
    db.from("fotos_referencia").select("comodo, descricao, caminho").eq("imovel_id", l.imovel_id).order("ordem"),
    db.from("limpeza_fotos").select("id, comodo, caminho, enviada_em").eq("limpeza_id", limpezaId).order("enviada_em", { ascending: false }),
  ]);
  // Última foto de cada cômodo.
  const ultima = new Map<string, { id: string; caminho: string }>();
  for (const f of fotos ?? []) if (!ultima.has(f.comodo)) ultima.set(f.comodo, f);

  const entradas: (EntradaQA & { fotoId: string; caminho: string })[] = [];
  for (const ref of referencias ?? []) {
    const f = ultima.get(ref.comodo);
    if (!f) continue;
    entradas.push({ comodo: ref.comodo, descricaoReferencia: ref.descricao, referencia: await baixarBase64(db, ref.caminho), foto: await baixarBase64(db, f.caminho), fotoId: f.id, caminho: f.caminho });
  }
  const comodos = (referencias ?? []).map((r) => r.comodo);
  const resultado = comodos.length
    ? await rodarQA(modelo, entradas, comodos)
    : { aprovado: false, comodos: [], faltando: [], resumo: "Imóvel sem fotos de referência cadastradas: QA manual." };

  const agora = new Date().toISOString();
  for (const c of resultado.comodos) {
    const e = entradas.find((x) => x.comodo === c.comodo);
    if (e) await db.from("limpeza_fotos").update({ qa_ok: c.ok, qa_falhas: c.falhas, qa_em: agora }).eq("id", e.fotoId);
  }
  const grave = resultado.comodos.some((c) => !c.ok && c.falhas.some((f) => f.gravidade === "grave")) || resultado.faltando.length > 0;
  const status = grave ? "correcao" : "em_qa";
  await db.from("limpezas").update({ status, qa_resultado: resultado, qa_motivo: resultado.resumo, concluida_em: agora, updated_at: agora }).eq("id", limpezaId);

  const imovel = (l.imoveis as unknown as { nome: string } | null)?.nome ?? "";
  if (status === "em_qa" && !(await existePendente(db, "limpeza", limpezaId))) {
    await criarItemFila(db, {
      tipo: "limpeza", categoria: "limpeza.qa", prioridade: 2, risco: resultado.aprovado ? "baixo" : "medio",
      titulo: `Limpeza concluída · ${imovel} ${l.data.slice(8, 10)}/${l.data.slice(5, 7)}`,
      motivo: resultado.aprovado ? `QA por foto aprovou: ${resultado.resumo}` : `QA não conseguiu avaliar tudo: ${resultado.resumo}`,
      imovelId: l.imovel_id, entidade: "limpeza", entidadeId: limpezaId, agente: NOME_AGENTE_QA,
      dados: { fotos: entradas.map((e) => ({ caminho: e.caminho, comodo: e.comodo, ok: resultado.comodos.find((c) => c.comodo === e.comodo)?.ok ?? false, motivo: resultado.comodos.find((c) => c.comodo === e.comodo)?.motivo })) },
    });
  }
  await registroDeEventosSupabase(db).registrar({
    entidade: "limpeza", entidadeId: limpezaId, tipo: grave ? "qa.reprovado" : "qa.aprovado", autorTipo: "agente", autor: NOME_AGENTE_QA, motivo: resultado.resumo,
  });
  return { status, resultado };
}

registrarExecutor("limpeza", async ({ db, item, decisao, acao }) => {
  const id = item.entidade_id!;
  if (item.categoria !== "limpeza.qa") return; // alertas de escala: só registro
  const agora = new Date().toISOString();
  if (acao === "rejeitar") {
    await db.from("limpezas").update({ status: "correcao", qa_motivo: "Reprovada na revisão humana", updated_at: agora }).eq("id", id);
    return { status: "correcao" };
  }
  if (!decisao.executar) return;
  const { data: l } = await db.from("limpezas").select("id, terceiro_id, valor, data, imoveis(nome), terceiros(valor_padrao)").eq("id", id).single();
  await db.from("limpezas").update({ status: "aprovada", updated_at: agora }).eq("id", id);
  // Valor da limpeza do imóvel; na falta, o valor padrão da diarista.
  const valor = l?.valor ?? (l?.terceiros as unknown as { valor_padrao: number | null } | null)?.valor_padrao ?? null;
  if (l?.terceiro_id && valor != null) {
    await db.from("pagamentos_terceiros").upsert(
      { terceiro_id: l.terceiro_id, limpeza_id: id, valor, descricao: `Limpeza ${(l.imoveis as unknown as { nome: string } | null)?.nome ?? ""} ${l.data}` },
      { onConflict: "limpeza_id", ignoreDuplicates: true },
    );
  }
  return { status: "aprovada", pagamento: valor };
});

