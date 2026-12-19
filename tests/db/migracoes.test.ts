import { describe, expect, it } from "vitest";
import { criarBancoDeTeste } from "./banco-de-teste";

describe("migrações", () => {
  it("aplicam do zero sem erro", async () => {
    const db = await criarBancoDeTeste();
    const r = await db.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM pg_tables WHERE schemaname = 'public'`,
    );
    expect(r.rows[0].n).toBeGreaterThan(10);
  });
});
