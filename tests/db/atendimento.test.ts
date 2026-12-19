import { beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { criarBancoDeTeste } from "./banco-de-teste";

let db: PGlite;
const IMOVEL = "11111111-1111-1111-1111-111111111111";
const RESERVA = "22222222-2222-2222-2222-222222222222";

beforeAll(async () => {
  db = await criarBancoDeTeste();
  await db.exec(`
    INSERT INTO imoveis (id, nome, cidade, bairro) VALUES ('${IMOVEL}', 'Tambaú 302', 'João Pessoa', 'Tambaú');
    INSERT INTO reservas (id, imovel_id, hospede, checkin, checkout) VALUES ('${RESERVA}', '${IMOVEL}', 'Ana', '2026-12-26', '2026-12-30');
  `);
});

describe("tabelas do atendimento", () => {
  it("uma mensagem programada por etapa por reserva", async () => {
    const inserir = () =>
      db.query(`INSERT INTO mensagens (reserva_id, direcao, autor, texto, status, etapa) VALUES ($1, 'saida', 'agente', 'oi', 'rascunho', 'vespera')`, [RESERVA]);
    await inserir();
    await expect(inserir()).rejects.toThrow(/duplicate key/);
  });

  it("webhook repetido não duplica mensagem recebida", async () => {
    const inserir = () =>
      db.query(`INSERT INTO mensagens (direcao, autor, texto, status, id_externo) VALUES ('entrada', 'hospede', 'oi', 'recebida', 'MSG1')`);
    await inserir();
    await expect(inserir()).rejects.toThrow(/duplicate key/);
  });

  it("manual tem horários padrão", async () => {
    const r = await db.query<{ checkin_hora: string; checkout_hora: string }>(
      `INSERT INTO manuais_imovel (imovel_id, wifi_senha) VALUES ($1, 'x') RETURNING checkin_hora, checkout_hora`, [IMOVEL]);
    expect(r.rows[0]).toEqual({ checkin_hora: "15:00", checkout_hora: "11:00" });
  });

  it("reservas antigas do iCal recebem origem e id externo", async () => {
    // a migração 01 rodou antes desta linha existir; simula a mesma atualização
    await db.query(`INSERT INTO reservas (imovel_id, hospede, checkin, checkout, ical_uid) VALUES ($1, 'X', '2027-01-02', '2027-01-04', $2)`, [IMOVEL, `${IMOVEL}#uid9@airbnb.com`]);
    await db.exec(`UPDATE reservas SET origem = 'ical', id_externo = split_part(ical_uid, '#', 2) WHERE ical_uid IS NOT NULL AND origem = 'manual'`);
    const r = await db.query<{ origem: string; id_externo: string }>(`SELECT origem, id_externo FROM reservas WHERE ical_uid IS NOT NULL`);
    expect(r.rows[0]).toEqual({ origem: "ical", id_externo: "uid9@airbnb.com" });
  });
});
