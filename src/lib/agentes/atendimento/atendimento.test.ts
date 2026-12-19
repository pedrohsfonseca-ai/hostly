import { describe, expect, it } from "vitest";
import { ModeloSimulado, ModeloRecusou, type PedidoEstruturado } from "@/lib/ia/modelo";
import { atenderMensagem } from "./agente";
import { CASOS_ATENDIMENTO } from "./casos-avaliacao";
import { contextoParaPrompt, fontesDoContexto, type ContextoAtendimento } from "./contexto";
import { triagemPorRegras } from "./triagem";

const contexto: ContextoAtendimento = {
  imovel: { id: "i1", nome: "Tambaú 302", bairro: "Tambaú" },
  manual: {
    wifi_rede: "Yield_302",
    wifi_senha: "mar2026",
    checkin_hora: "15:00",
    checkout_hora: "11:00",
    aparelhos: [{ nome: "Ar-condicionado", instrucoes: "Controle na mesa de cabeceira, botão ON." }],
    regras_casa: "",
  },
  reserva: { id: "r1", checkin: "2026-12-26", checkout: "2026-12-30", hospede: "Ana", status: "confirmada" },
  historico: [],
  agora: "2026-12-26T18:00:00Z",
};

describe("triagem por regras: casos de avaliação", () => {
  it.each(CASOS_ATENDIMENTO)("$mensagem", (caso) => {
    expect(triagemPorRegras(caso.mensagem)?.categoria ?? null).toBe(caso.regraEsperada);
  });
});

describe("contexto", () => {
  it("só expõe campos preenchidos e numera aparelhos", () => {
    const f = fontesDoContexto(contexto);
    expect(f.get("manual.wifi_senha")?.texto).toBe("mar2026");
    expect(f.has("manual.regras_casa")).toBe(false);
    expect(f.get("manual.aparelhos.0")?.rotulo).toBe("Aparelho: Ar-condicionado");
    expect(contextoParaPrompt(contexto)).toContain("[manual.wifi_senha] Senha do wifi: mar2026");
  });
});

/** Modelo simulado que responde triagem e redação conforme o caso. */
function modelo(triagem: object, resposta?: object | Error) {
  return new ModeloSimulado((p: PedidoEstruturado<unknown>) => (p.papel === "triagem" ? triagem : resposta));
}

describe("agente de atendimento", () => {
  it("responde com fonte citada e conferida", async () => {
    const m = modelo(
      { categoria: "atendimento.wifi", risco: "baixo", idioma: "pt", resumo: "Quer a senha do wifi" },
      { tem_fonte: true, resposta: "A rede é Yield_302 e a senha é mar2026.", fontes: ["manual.wifi_rede", "manual.wifi_senha"], motivo: "Manual tem rede e senha" },
    );
    const r = await atenderMensagem({ texto: "Qual a senha do wifi?", contexto, modelo: m });
    expect(r).toMatchObject({ acao: "rascunho", categoria: "atendimento.wifi", risco: "baixo", prioridade: 2 });
    expect(r.fontes.map((f) => f.chave)).toEqual(["manual.wifi_rede", "manual.wifi_senha"]);
    expect(m.pedidos.map((p) => p.papel)).toEqual(["triagem", "redacao"]);
  });

  it("sem fonte, não responde: escala", async () => {
    const m = modelo(
      { categoria: "atendimento.local", risco: "baixo", idioma: "pt", resumo: "Quer saber de restaurante" },
      { tem_fonte: false, resposta: "Recomendo o restaurante X", fontes: [], motivo: "Não há dicas no manual" },
    );
    const r = await atenderMensagem({ texto: "Tem restaurante bom perto?", contexto, modelo: m });
    expect(r.acao).toBe("escalar");
    expect(r.motivo).toMatch(/Sem fonte/);
    expect(r.resposta).not.toContain("restaurante X");
  });

  it("fonte inventada pelo modelo é barrada", async () => {
    const m = modelo(
      { categoria: "atendimento.regras", risco: "baixo", idioma: "pt", resumo: "Pergunta sobre pet" },
      { tem_fonte: true, resposta: "Pode levar pet.", fontes: ["manual.regras_casa"], motivo: "Regras" },
    );
    const r = await atenderMensagem({ texto: "Pode pet?", contexto, modelo: m });
    expect(r.acao).toBe("escalar");
    expect(r.motivo).toMatch(/fonte inexistente/);
  });

  it("regra de emergência prevalece sobre a classificação do modelo e não chama a redação", async () => {
    const m = modelo({ categoria: "atendimento.geral", risco: "baixo", idioma: "pt", resumo: "Fumaça na tomada" });
    const r = await atenderMensagem({ texto: "Está saindo fumaça da tomada!", contexto, modelo: m });
    expect(r).toMatchObject({ acao: "escalar", categoria: "atendimento.emergencia", risco: "alto", prioridade: 0 });
    expect(m.pedidos).toHaveLength(1);
    expect(r.resposta).toMatch(/Recebemos sua mensagem/);
  });

  it("acolhimento no idioma do hóspede", async () => {
    const m = modelo({ categoria: "atendimento.reclamacao", risco: "alto", idioma: "en", resumo: "Dirty apartment" });
    const r = await atenderMensagem({ texto: "The place is dirty", contexto, modelo: m });
    expect(r.resposta).toMatch(/We got your message/);
  });

  it("sem modelo disponível, escala em vez de falhar", async () => {
    const m = new ModeloSimulado(() => new Error("ANTHROPIC_API_KEY não configurada"));
    const r = await atenderMensagem({ texto: "Qual o wifi?", contexto, modelo: m });
    expect(r.acao).toBe("escalar");
    expect(r.motivo).toMatch(/indisponível/);
  });

  it("recusa do modelo na redação escala", async () => {
    const m = modelo({ categoria: "atendimento.geral", risco: "baixo", idioma: "pt", resumo: "x" }, new ModeloRecusou(null));
    const r = await atenderMensagem({ texto: "Oi", contexto, modelo: m });
    expect(r.acao).toBe("escalar");
  });

  it("risco médio vira prioridade 1", async () => {
    const m = modelo(
      { categoria: "atendimento.checkin_checkout", risco: "medio", idioma: "pt", resumo: "Quer entrar mais cedo" },
      { tem_fonte: true, resposta: "O check-in é a partir das 15:00.", fontes: ["manual.checkin_hora"], motivo: "Horário do manual" },
    );
    const r = await atenderMensagem({ texto: "Dá pra entrar meio-dia?", contexto, modelo: m });
    expect(r).toMatchObject({ acao: "rascunho", prioridade: 1, risco: "medio" });
  });
});
