import { beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { comoUtilizador, criarBancoDeTeste } from "./banco-de-teste";

let db: PGlite;
const IMOVEL = "11111111-1111-1111-1111-111111111111";
const A = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const B = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";

beforeAll(async () => {
  db = await criarBancoDeTeste();
  await db.exec(`
    INSERT INTO imoveis (id, nome, cidade, bairro) VALUES ('${IMOVEL}', 'Tambaú 302', 'João Pessoa', 'Tambaú');
    INSERT INTO watch_concorrentes (id, imovel_id, listing_id, plataforma, url, predio)
      VALUES ('${A}', '${IMOVEL}', '1', 'Airbnb', 'https://airbnb.com/rooms/1', 'Edifício Mar'),
             ('${B}', '${IMOVEL}', '2', 'Airbnb', 'https://airbnb.com/rooms/2', 'Solar');
    INSERT INTO mercado_coletas (concorrente_id, imovel_id, coletado_em, data, disponivel, preco) VALUES
      ('${A}', '${IMOVEL}', '2026-12-18', '2027-01-02', true, 400),
      ('${A}', '${IMOVEL}', '2026-12-19', '2027-01-02', false, null),
      ('${B}', '${IMOVEL}', '2026-12-18', '2027-01-02', true, 300),
      ('${B}', '${IMOVEL}', '2026-12-19', '2027-01-02', true, 280),
      ('${B}', '${IMOVEL}', '2026-12-19', '2027-01-03', false, null);
  `);
});

describe("tabelas do motor de preço", () => {
  it("a série histórica não duplica a mesma leitura", async () => {
    await expect(
      db.query(`INSERT INTO mercado_coletas (concorrente_id, imovel_id, coletado_em, data, disponivel) VALUES ($1, $2, '2026-12-18', '2027-01-02', true)`, [A, IMOVEL]),
    ).rejects.toThrow(/duplicate key/);
  });

  it("última leitura por anúncio e noite guarda o último preço anunciado", async () => {
    const r = await db.query<{ concorrente_id: string; disponivel: boolean; ultimo_preco: string | null }>(
      `SELECT concorrente_id, disponivel, ultimo_preco FROM v_mercado_ultima_leitura WHERE imovel_id = $1 AND data = '2027-01-02' ORDER BY concorrente_id`,
      [IMOVEL],
    );
    expect(r.rows).toEqual([
      { concorrente_id: A, disponivel: false, ultimo_preco: "400.00" },
      { concorrente_id: B, disponivel: true, ultimo_preco: "280.00" },
    ]);
  });

  it("noites vendidas: só quem estava disponível antes e fechou depois", async () => {
    const r = await db.query<{ concorrente_id: string; preco: string }>(
      `SELECT concorrente_id, preco FROM v_mercado_noites_vendidas WHERE imovel_id = $1`,
      [IMOVEL],
    );
    expect(r.rows).toEqual([{ concorrente_id: A, preco: "400.00" }]);
  });

  it("regra de preço não aceita teto abaixo do piso nem piso zero", async () => {
    await expect(db.query(`INSERT INTO regras_preco_imovel (imovel_id, piso, teto) VALUES ($1, 300, 200)`, [IMOVEL])).rejects.toThrow(/regras_preco_teto_acima_piso/);
    await expect(db.query(`INSERT INTO regras_preco_imovel (imovel_id, piso, teto) VALUES ($1, 0, 200)`, [IMOVEL])).rejects.toThrow(/check/i);
    await db.query(`INSERT INTO regras_preco_imovel (imovel_id, piso, teto) VALUES ($1, 250, 1200)`, [IMOVEL]);
  });

  it("proprietário e anônimo não leem dados de mercado nem propostas", async () => {
    await db.query(`INSERT INTO propostas_tarifa (lote_id, imovel_id, data, tarifa_proposta, minimo_noites, motivo) VALUES (gen_random_uuid(), $1, '2027-01-02', 450, 2, 'teste')`, [IMOVEL]);
    for (const uid of [null, "99999999-9999-9999-9999-999999999999"]) {
      const n = await comoUtilizador(db, uid, async () => {
        const a = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM mercado_coletas`);
        const b = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM propostas_tarifa`);
        const c = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM v_mercado_ultima_leitura`);
        return a.rows[0].n + b.rows[0].n + c.rows[0].n;
      });
      expect(n).toBe(0);
    }
  });
});
