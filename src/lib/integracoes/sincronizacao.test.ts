import { describe, expect, it } from "vitest";
import { ChannelManagerSimulado } from "./channel-manager/simulado";
import type { ReservaExterna } from "./channel-manager/tipos";
import {
  planejarSincronizacao,
  sincronizarImovel,
  type ReservaLocal,
  type RepositorioSincronizacao,
} from "./sincronizacao";
import type { NovoEvento } from "@/lib/dominio/eventos";

const ext = (o: Partial<ReservaExterna> & { idExterno: string }): ReservaExterna => ({
  checkin: "2026-12-26", checkout: "2026-12-30", tipo: "reserva", status: "confirmada", canal: "Airbnb", hospedeNome: null, ...o,
});
const loc = (o: Partial<ReservaLocal> & { id: string; idExterno: string }): ReservaLocal => ({
  checkin: "2026-12-26", checkout: "2026-12-30", status: "confirmada", tipo: "reserva", hospede: "Hóspede Airbnb", valor: 0, ...o,
});

describe("planejarSincronizacao", () => {
  it("cria novas, ignora canceladas desconhecidas e detecta mudança de datas", () => {
    const plano = planejarSincronizacao({
      hoje: "2026-12-19",
      sumicoCancela: true,
      externas: [ext({ idExterno: "a" }), ext({ idExterno: "b", checkout: "2026-12-31" }), ext({ idExterno: "c", status: "cancelada" })],
      existentes: [loc({ id: "1", idExterno: "b" })],
    });
    expect(plano.criar.map((r) => r.idExterno)).toEqual(["a"]);
    expect(plano.atualizar).toEqual([expect.objectContaining({ id: "1", mudancas: { checkout: "2026-12-31" } })]);
    expect(plano.cancelar).toEqual([]);
  });

  it("no iCal, cancela reserva futura que sumiu, mas nunca uma passada", () => {
    const plano = planejarSincronizacao({
      hoje: "2026-12-19",
      sumicoCancela: true,
      externas: [],
      existentes: [
        loc({ id: "futura", idExterno: "f" }),
        loc({ id: "passada", idExterno: "p", checkin: "2026-12-01", checkout: "2026-12-05" }),
        loc({ id: "ja", idExterno: "j", status: "cancelada" }),
      ],
    });
    expect(plano.cancelar.map((r) => r.id)).toEqual(["futura"]);
  });

  it("com channel manager, sumiço não cancela, mas status cancelado sim", () => {
    const plano = planejarSincronizacao({
      hoje: "2026-12-19",
      sumicoCancela: false,
      externas: [ext({ idExterno: "x", status: "cancelada" })],
      existentes: [loc({ id: "1", idExterno: "x" }), loc({ id: "2", idExterno: "sumiu" })],
    });
    expect(plano.cancelar).toEqual([]);
    expect(plano.atualizar[0].mudancas).toEqual({ status: "cancelada" });
  });

  it("não apaga nome e valor quando o provedor não informa; atualiza quando informa", () => {
    const local = loc({ id: "1", idExterno: "x", hospede: "Ana", valor: 1000 });
    expect(planejarSincronizacao({ hoje: "2026-12-19", sumicoCancela: false, externas: [ext({ idExterno: "x" })], existentes: [local] }).atualizar).toEqual([]);
    const plano = planejarSincronizacao({ hoje: "2026-12-19", sumicoCancela: false, externas: [ext({ idExterno: "x", hospedeNome: "Ana Lima", valorTotal: 1200 })], existentes: [local] });
    expect(plano.atualizar[0].mudancas).toEqual({ hospede: "Ana Lima", valor: 1200 });
  });

  it("deduplica eventos repetidos no feed", () => {
    const plano = planejarSincronizacao({ hoje: "2026-12-19", sumicoCancela: true, externas: [ext({ idExterno: "a" }), ext({ idExterno: "a" })], existentes: [] });
    expect(plano.criar).toHaveLength(1);
  });
});

class RepoMemoria implements RepositorioSincronizacao {
  reservas: (ReservaLocal & { imovelId: string; origem: string })[] = [];
  eventos: NovoEvento[] = [];
  async reservasDoImovel(imovelId: string, origem: string) {
    return this.reservas.filter((r) => r.imovelId === imovelId && r.origem === origem);
  }
  async criarReserva(imovelId: string, origem: string, r: ReservaExterna) {
    const id = `id-${this.reservas.length + 1}`;
    this.reservas.push({ id, imovelId, origem, idExterno: r.idExterno, checkin: r.checkin, checkout: r.checkout, status: r.status, tipo: r.tipo, hospede: r.hospedeNome ?? "?", valor: r.valorTotal ?? 0 });
    return id;
  }
  async atualizarReserva(id: string, mudancas: Partial<ReservaLocal>) {
    Object.assign(this.reservas.find((r) => r.id === id)!, mudancas);
  }
  async cancelarReserva(id: string) {
    this.reservas.find((r) => r.id === id)!.status = "cancelada";
  }
  async registrarEvento(e: NovoEvento) {
    this.eventos.push(e);
  }
}

describe("sincronizarImovel", () => {
  it("leva o provedor para a base e registra eventos; rodar de novo não duplica", async () => {
    const cm = new ChannelManagerSimulado();
    const repo = new RepoMemoria();
    const imovel = { imovelId: "i1" };
    cm.definirReservas("i1", [ext({ idExterno: "a" }), ext({ idExterno: "b", checkin: "2027-01-02", checkout: "2027-01-05" })]);

    const r1 = await sincronizarImovel({ imovel, provedor: cm, repo, hoje: "2026-12-19" });
    expect(r1.criadas).toHaveLength(2);
    expect(repo.reservas.every((r) => r.origem === "simulado")).toBe(true);
    expect(repo.eventos.map((e) => e.tipo)).toEqual(["reserva.criada", "reserva.criada"]);

    const r2 = await sincronizarImovel({ imovel, provedor: cm, repo, hoje: "2026-12-19" });
    expect(r2.criadas).toHaveLength(0);
    expect(repo.reservas).toHaveLength(2);

    cm.definirReservas("i1", [ext({ idExterno: "a", status: "cancelada" }), ext({ idExterno: "b", checkin: "2027-01-02", checkout: "2027-01-06" })]);
    const r3 = await sincronizarImovel({ imovel, provedor: cm, repo, hoje: "2026-12-19" });
    expect(r3.atualizadas).toHaveLength(2);
    expect(repo.reservas.find((r) => r.idExterno === "a")!.status).toBe("cancelada");
    expect(repo.eventos.slice(-2).map((e) => e.tipo).sort()).toEqual(["reserva.alterada", "reserva.cancelada"]);
  });
});
