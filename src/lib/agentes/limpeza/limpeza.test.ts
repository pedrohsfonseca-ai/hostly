import { describe, expect, it } from "vitest";
import { ModeloSimulado, type PedidoEstruturado } from "@/lib/ia/modelo";
import { interpretarResposta, prazoDoConvite, ranquearDiaristas, textoConvite, type Diarista } from "./escala";
import { planejarLimpezas, reconciliarLimpezas, type ReservaParaLimpeza } from "./janela";
import { situacaoNoPainel } from "./painel";
import { consolidarQA, rodarQA, avaliarFoto } from "./qa";

const r = (id: string, checkin: string, checkout: string, o: Partial<ReservaParaLimpeza> = {}): ReservaParaLimpeza => ({
  id, checkin, checkout, status: "confirmada", tipo: "reserva", ...o,
});

describe("janela de limpeza", () => {
  it("vai do check-out ao próximo check-in; virada no mesmo dia fica apertada", () => {
    const p = planejarLimpezas({
      reservas: [r("a", "2026-12-20", "2026-12-23"), r("b", "2026-12-23", "2026-12-26"), r("c", "2026-12-28", "2027-01-02")],
      checkinHora: "15:00", checkoutHora: "11:00", hoje: "2026-12-19",
    });
    expect(p).toHaveLength(3);
    expect(p[0]).toMatchObject({ reservaSaidaId: "a", reservaEntradaId: "b", data: "2026-12-23", janelaInicio: "2026-12-23T14:00:00.000Z", janelaFim: "2026-12-23T18:00:00.000Z", apertada: true });
    expect(p[1]).toMatchObject({ reservaSaidaId: "b", reservaEntradaId: "c", apertada: false, janelaFim: "2026-12-28T18:00:00.000Z" });
    expect(p[2]).toMatchObject({ reservaEntradaId: null, janelaFim: "2027-01-03T21:00:00.000Z" });
  });

  it("ignora bloqueios, canceladas e saídas passadas", () => {
    const p = planejarLimpezas({
      reservas: [r("x", "2026-12-10", "2026-12-12"), r("y", "2026-12-20", "2026-12-22", { status: "cancelada" }), r("z", "2026-12-24", "2026-12-26", { tipo: "bloqueio" })],
      checkinHora: "15:00", checkoutHora: "11:00", hoje: "2026-12-19",
    });
    expect(p).toEqual([]);
  });

  it("reconcilia: cria nova, atualiza janela, cancela órfã, não mexe em aprovada", () => {
    const planejadas = planejarLimpezas({ reservas: [r("a", "2026-12-20", "2026-12-24"), r("b", "2026-12-26", "2026-12-28")], checkinHora: "15:00", checkoutHora: "11:00", hoje: "2026-12-19" });
    const plano = reconciliarLimpezas(planejadas, [
      { id: "L1", reservaSaidaId: "a", data: "2026-12-23", janelaInicio: "2026-12-23T14:00:00.000Z", janelaFim: "2026-12-23T18:00:00.000Z", status: "confirmada", reservaEntradaId: null },
      { id: "L2", reservaSaidaId: "sumiu", data: "2026-12-30", janelaInicio: "x", janelaFim: "y", status: "a_escalar", reservaEntradaId: null },
      { id: "L3", reservaSaidaId: "velha", data: "2026-12-18", janelaInicio: "x", janelaFim: "y", status: "aprovada", reservaEntradaId: null },
    ]);
    expect(plano.criar.map((c) => c.reservaSaidaId)).toEqual(["b"]);
    expect(plano.atualizar.map((u) => u.id)).toEqual(["L1"]);
    expect(plano.cancelar.map((c) => c.id)).toEqual(["L2"]);
  });
});

const d = (id: string, o: Partial<Diarista> = {}): Diarista => ({ id, nome: id, tipo: "diarista", ativo: true, bairros: [], capacidadeDia: 3, diasIndisponiveis: [], ...o });

describe("escala", () => {
  it("prioriza bairro e menor carga, respeita disponibilidade e capacidade", () => {
    const ranking = ranquearDiaristas({
      data: "2026-12-23",
      bairro: "Tambaú",
      diaristas: [
        d("Ana", { bairros: ["tambau"] }),
        d("Bia", { bairros: ["Manaíra"] }),
        d("Cris", { bairros: ["Tambaú"], diasIndisponiveis: ["2026-12-23"] }),
        d("Dora", { bairros: ["Tambaú"], capacidadeDia: 2 }),
        d("Eva", { ativo: false }),
        d("Fábio", { tipo: "faz_tudo" }),
        d("Gal", { bairros: ["Tambaú"] }),
      ],
      cargaNoDia: new Map([["Dora", 2], ["Gal", 2]]),
      jaConvidadas: new Set(),
    });
    expect(ranking.map((c) => c.diarista.id)).toEqual(["Ana", "Gal", "Bia"]);
    expect(ranking[0].motivo).toContain("atende Tambaú");
  });

  it("não chama de novo quem já foi convidada", () => {
    const ranking = ranquearDiaristas({ data: "2026-12-23", bairro: "X", diaristas: [d("Ana"), d("Bia")], cargaNoDia: new Map(), jaConvidadas: new Set(["Ana"]) });
    expect(ranking.map((c) => c.diarista.id)).toEqual(["Bia"]);
  });

  it("prazo de resposta é de 2 horas", () => {
    expect(prazoDoConvite(new Date("2026-12-22T12:00:00Z"))).toBe("2026-12-22T14:00:00.000Z");
  });

  it.each([
    ["SIM", "aceito"], ["sim, posso", "aceito"], ["Ok!", "aceito"], ["👍", "aceito"], ["Pode deixar", "aceito"],
    ["Não", "recusado"], ["nao posso nesse dia", "recusado"], ["Infelizmente não", "recusado"],
    ["que horas?", null], ["qual o endereço", null],
  ])("interpreta %s", (texto, esperado) => {
    expect(interpretarResposta(texto)).toBe(esperado);
  });

  it("monta o convite com horário local, valor e link", () => {
    const t = textoConvite({ nomeDiarista: "Ana Maria", imovel: "Tambaú 302", bairro: "Tambaú", data: "2026-12-23", inicio: "2026-12-23T14:00:00.000Z", fim: "2026-12-23T18:00:00.000Z", valor: 120, link: "https://x/campo/limpeza/abc" });
    expect(t).toContain("Oi, Ana!");
    expect(t).toContain("dia 23/12, entre 11:00 e 15:00");
    expect(t).toContain("R$ 120,00");
    expect(t).toContain("https://x/campo/limpeza/abc");
  });
});

describe("painel do dia", () => {
  const base = { janelaInicio: "2026-12-23T14:00:00Z", janelaFim: "2026-12-23T18:00:00Z" };
  it.each([
    ["aprovada", "2026-12-23T15:00:00Z", "limpo"],
    ["correcao", "2026-12-23T15:00:00Z", "com_problema"],
    ["em_andamento", "2026-12-23T19:00:00Z", "atrasado"],
    ["a_escalar", "2026-12-23T12:00:00Z", "sem_diarista"],
    ["a_escalar", "2026-12-22T12:00:00Z", "agendado"],
    ["confirmada", "2026-12-23T15:30:00Z", "atrasado"],
    ["confirmada", "2026-12-23T14:30:00Z", "agendado"],
  ])("%s às %s = %s", (status, agora, esperado) => {
    expect(situacaoNoPainel({ status, ...base }, new Date(agora))).toBe(esperado);
  });
});

describe("QA por visão", () => {
  it("falha grave reprova; leve passa", () => {
    expect(avaliarFoto("Quarto", { foto_corresponde_ao_comodo: true, falhas: [{ item: "cama", gravidade: "grave", descricao: "Cama desfeita" }] }).ok).toBe(false);
    expect(avaliarFoto("Quarto", { foto_corresponde_ao_comodo: true, falhas: [{ item: "organizacao", gravidade: "leve", descricao: "Almofada torta" }] }).ok).toBe(true);
    expect(avaliarFoto("Quarto", { foto_corresponde_ao_comodo: false, falhas: [] }).ok).toBe(false);
  });

  it("cômodo sem foto reprova", () => {
    const r = consolidarQA(["Quarto", "Banheiro"], [{ comodo: "Quarto", ok: true, falhas: [], motivo: "ok" }]);
    expect(r).toMatchObject({ aprovado: false, faltando: ["Banheiro"] });
    expect(r.resumo).toContain("Faltam fotos de: Banheiro");
  });

  it("roda o modelo por cômodo com referência e foto; erro do modelo não aprova", async () => {
    const modelo = new ModeloSimulado((p: PedidoEstruturado<unknown>) => {
      const texto = (p.conteudo[0] as { texto: string }).texto;
      if (texto.includes("Banheiro")) return new Error("timeout");
      return { foto_corresponde_ao_comodo: true, falhas: [] };
    });
    const img = { tipo: "imagem_url" as const, url: "https://x/a.jpg" };
    const r = await rodarQA(modelo, [
      { comodo: "Quarto", descricaoReferencia: "Cama casal, 2 toalhas", referencia: img, foto: img },
      { comodo: "Banheiro", descricaoReferencia: null, referencia: img, foto: img },
    ], ["Quarto", "Banheiro"]);
    expect(modelo.pedidos[0].conteudo).toHaveLength(4);
    expect(modelo.pedidos[0].papel).toBe("visao");
    expect(r.aprovado).toBe(false);
    expect(r.comodos.find((c) => c.comodo === "Banheiro")!.motivo).toMatch(/indisponível/);
    expect(r.comodos.find((c) => c.comodo === "Quarto")!.ok).toBe(true);
  });
});
