import { beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { comoUtilizador, criarBancoDeTeste } from "./banco-de-teste";

const ADMIN = "00000000-0000-0000-0000-0000000000a1";
const DONO = "00000000-0000-0000-0000-0000000000b1";

let db: PGlite;

beforeAll(async () => {
  db = await criarBancoDeTeste();
  await db.exec(`
    INSERT INTO auth.users (id, email) VALUES ('${ADMIN}', 'admin@yield.test'), ('${DONO}', 'dono@yield.test');
    INSERT INTO admins (nome, email, user_id) VALUES ('Admin', 'admin@yield.test', '${ADMIN}');
    INSERT INTO proprietarios (nome, email, user_id) VALUES ('Dono', 'dono@yield.test', '${DONO}');
    INSERT INTO imoveis (id, nome, cidade, bairro)
      VALUES ('11111111-1111-1111-1111-111111111111', 'Apto Teste', 'João Pessoa', 'Tambaú');
    INSERT INTO fila_aprovacao (tipo, categoria, titulo, motivo, agente)
      VALUES ('mensagem', 'atendimento.wifi', 'Teste', 'teste', 'atendimento');
  `);
});

describe("RLS", () => {
  it("nenhuma política aberta a todos", async () => {
    const r = await db.query(`
      SELECT tablename, policyname FROM pg_policies
       WHERE schemaname = 'public'
         AND (qual = 'true' OR with_check = 'true' OR 'anon' = ANY(roles) OR 'public' = ANY(roles))`);
    expect(r.rows).toEqual([]);
  });

  it("toda tabela pública tem RLS ligada", async () => {
    const r = await db.query(`
      SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity`);
    expect(r.rows).toEqual([]);
  });

  it("admin lê a fila; proprietário e anon não veem nada", async () => {
    const contar = () =>
      db.query<{ n: number }>(`SELECT count(*)::int AS n FROM fila_aprovacao`).then((r) => r.rows[0].n);
    expect(await comoUtilizador(db, ADMIN, contar)).toBe(1);
    expect(await comoUtilizador(db, DONO, contar)).toBe(0);
    expect(await comoUtilizador(db, null, contar)).toBe(0);
  });

  it("proprietário não consegue escrever na fila", async () => {
    await expect(
      comoUtilizador(db, DONO, () =>
        db.query(`INSERT INTO fila_aprovacao (tipo, categoria, titulo, motivo, agente)
                  VALUES ('alerta', 'atendimento.geral', 'x', 'x', 'x')`),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("régua impede categoria 'nunca automático' de virar automática", async () => {
    await expect(
      db.query(`UPDATE regua_autonomia SET modo = 'automatico' WHERE categoria = 'atendimento.financeiro'`),
    ).rejects.toThrow(/regua_nunca_automatico/);
  });
});
