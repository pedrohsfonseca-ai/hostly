import { describe, expect, it } from "vitest";
import { avaliarDesempenho, decidirEnvio, travaGlobalLiberada, type RegraAutonomia, type ResultadoCaso } from "./autonomia";

const regra = (o: Partial<RegraAutonomia> = {}): RegraAutonomia => ({
  categoria: "atendimento.wifi", modo: "automatico", nuncaAutomatico: false, minimoCasos: 50, limiarSemEdicao: 0.9, ...o,
});
const casos = (sem: number, editados: number): ResultadoCaso[] => [
  ...Array<ResultadoCaso>(sem).fill("aprovado_sem_edicao"),
  ...Array<ResultadoCaso>(editados).fill("editado"),
];

describe("avaliarDesempenho", () => {
  it("exige o mínimo de casos", () => {
    const d = avaliarDesempenho(regra(), casos(49, 0));
    expect(d).toMatchObject({ apta: false, faltamCasos: 1, taxaSemEdicao: 1 });
  });
  it("fica apta com 90% em 50 casos e não com 88%", () => {
    expect(avaliarDesempenho(regra(), casos(45, 5)).apta).toBe(true);
    expect(avaliarDesempenho(regra(), casos(44, 6)).apta).toBe(false);
  });
  it("categoria nunca automática nunca fica apta", () => {
    expect(avaliarDesempenho(regra({ nuncaAutomatico: true }), casos(100, 0)).apta).toBe(false);
  });
  it("sem casos, taxa é nula", () => {
    expect(avaliarDesempenho(regra(), []).taxaSemEdicao).toBeNull();
  });
});

describe("decidirEnvio", () => {
  const apta = avaliarDesempenho(regra(), casos(50, 0));
  it("tudo certo e trava liberada: automático", () => {
    expect(decidirEnvio({ regra: regra(), risco: "baixo", desempenho: apta, travaGlobalLiberada: true }).automatico).toBe(true);
  });
  it("trava global desligada segura tudo em rascunho", () => {
    const d = decidirEnvio({ regra: regra(), risco: "baixo", desempenho: apta, travaGlobalLiberada: false });
    expect(d.automatico).toBe(false);
    expect(d.motivo).toMatch(/travada/);
  });
  it("risco médio ou alto sempre vai para humano", () => {
    expect(decidirEnvio({ regra: regra(), risco: "medio", desempenho: apta, travaGlobalLiberada: true }).automatico).toBe(false);
    expect(decidirEnvio({ regra: regra(), risco: "alto", desempenho: apta, travaGlobalLiberada: true }).automatico).toBe(false);
  });
  it("modo rascunho, régua não batida ou sem regra: humano", () => {
    expect(decidirEnvio({ regra: regra({ modo: "rascunho" }), risco: "baixo", desempenho: apta, travaGlobalLiberada: true }).automatico).toBe(false);
    const fraca = avaliarDesempenho(regra(), casos(40, 10));
    expect(decidirEnvio({ regra: regra(), risco: "baixo", desempenho: fraca, travaGlobalLiberada: true }).automatico).toBe(false);
    expect(decidirEnvio({ regra: undefined, risco: "baixo", desempenho: apta, travaGlobalLiberada: true }).automatico).toBe(false);
  });
  it("trava só libera com o valor exato 'true'", () => {
    expect(travaGlobalLiberada({})).toBe(false);
    expect(travaGlobalLiberada({ AGENTES_AUTONOMIA_LIBERADA: "1" })).toBe(false);
    expect(travaGlobalLiberada({ AGENTES_AUTONOMIA_LIBERADA: "true" })).toBe(true);
  });
});
