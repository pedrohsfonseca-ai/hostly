import { describe, expect, it } from "vitest";
import { decidir } from "./cockpit";

describe("decisões do cockpit", () => {
  it("aprovar executa e conta como sem edição", () => {
    expect(decidir("aprovar", "Olá")).toEqual({ status: "aprovado", conteudoFinal: "Olá", resultadoCaso: "aprovado_sem_edicao", executar: true });
  });
  it("editar com mudança registra edição; sem mudança real conta como aprovação", () => {
    expect(decidir("editar", "Olá, a senha é 123", "Oi! A senha é 123.")).toMatchObject({ status: "editado", resultadoCaso: "editado", executar: true });
    expect(decidir("editar", "Olá  mundo", " Olá mundo ")).toMatchObject({ status: "aprovado", resultadoCaso: "aprovado_sem_edicao" });
  });
  it("editar vazio é erro", () => {
    expect(() => decidir("editar", "x", "  ")).toThrow();
  });
  it("rejeitar e assumir não executam", () => {
    expect(decidir("rejeitar", "x")).toMatchObject({ status: "rejeitado", executar: false });
    expect(decidir("assumir", "x")).toMatchObject({ status: "assumido", executar: false, resultadoCaso: "assumido" });
  });
});
