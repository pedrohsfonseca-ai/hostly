import { describe, expect, it } from "vitest";
import { planejarMensagensProgramadas } from "./etapas";

const manual = {
  endereco: "Av. Cabo Branco, 1000, apto 302",
  acesso_instrucoes: "Fechadura eletrônica, senha 4321#",
  wifi_rede: "Yield_302",
  wifi_senha: "mar2026",
  checkin_hora: "15:00",
  checkout_hora: "11:00",
  lixo: "Deixe na lixeira do corredor.",
};

describe("mensagens programadas", () => {
  it("gera as 7 etapas para uma reserva futura de 4 noites, nos horários certos", () => {
    const msgs = planejarMensagensProgramadas({
      reserva: { checkin: "2026-12-26", checkout: "2026-12-30", hospede: "Ana Souza", criadaEm: "2026-12-19T12:00:00Z" },
      imovelNome: "Tambaú 302",
      manual,
      agora: "2026-12-19T12:30:00Z",
    });
    expect(msgs.map((m) => m.etapa)).toEqual(["confirmacao", "tres_dias_antes", "vespera", "checkin", "dia_2", "vespera_saida", "pos_estadia"]);
    const por = Object.fromEntries(msgs.map((m) => [m.etapa, m]));
    expect(por.tres_dias_antes.agendadaPara).toBe("2026-12-23T13:00:00.000Z"); // 10h em João Pessoa
    expect(por.checkin.agendadaPara).toBe("2026-12-26T18:00:00.000Z"); // 15h
    expect(por.vespera.texto).toContain("senha 4321#");
    expect(por.vespera.texto).toContain("rede Yield_302, senha mar2026");
    expect(por.vespera.pendencias).toEqual([]);
    expect(por.confirmacao.texto).toMatch(/^Olá, Ana!/);
    expect(msgs.every((m) => !m.texto.includes("—"))).toBe(true);
  });

  it("sinaliza pendências quando o manual está incompleto", () => {
    const msgs = planejarMensagensProgramadas({
      reserva: { checkin: "2026-12-26", checkout: "2026-12-28", hospede: "Hóspede Airbnb", criadaEm: "2026-12-19T12:00:00Z" },
      imovelNome: "Manaíra 101",
      manual: null,
      agora: "2026-12-19T12:30:00Z",
    });
    const vespera = msgs.find((m) => m.etapa === "vespera")!;
    expect(vespera.pendencias).toEqual(["instruções de acesso", "senha do wifi"]);
    expect(vespera.texto).toContain("[PREENCHER INSTRUÇÕES DE ACESSO]");
    expect(msgs[0].texto).toMatch(/^Olá! /); // sem nome genérico
  });

  it("reserva de 1 noite não tem dia 2 nem véspera de saída", () => {
    const msgs = planejarMensagensProgramadas({
      reserva: { checkin: "2026-12-26", checkout: "2026-12-27", hospede: "Bia", criadaEm: "2026-12-19T12:00:00Z" },
      imovelNome: "X", manual, agora: "2026-12-19T12:30:00Z",
    });
    expect(msgs.map((m) => m.etapa)).toEqual(["confirmacao", "tres_dias_antes", "vespera", "checkin", "pos_estadia"]);
  });

  it("não programa o que já passou nem confirmação antiga", () => {
    const msgs = planejarMensagensProgramadas({
      reserva: { checkin: "2026-12-20", checkout: "2026-12-24", hospede: "Caio", criadaEm: "2026-12-01T12:00:00Z" },
      imovelNome: "X", manual, agora: "2026-12-20T20:00:00Z",
    });
    expect(msgs.map((m) => m.etapa)).toEqual(["dia_2", "vespera_saida", "pos_estadia"]);
  });
});
