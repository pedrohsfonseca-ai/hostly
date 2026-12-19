/**
 * Banco Postgres em memória (PGlite) com o schema real do repositório.
 *
 * Aplica supabase/schema.sql e todas as migrações em ordem, sobre um
 * esqueleto mínimo do que o Supabase fornece (schema `auth`, papéis
 * `anon`, `authenticated` e `service_role`, função auth.uid()). Serve para
 * provar que as migrações rodam do zero e que a RLS faz o que promete.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";

const RAIZ = path.resolve(__dirname, "../..");

const ESQUELETO_SUPABASE = `
  CREATE ROLE anon NOLOGIN;
  CREATE ROLE authenticated NOLOGIN;
  CREATE ROLE service_role NOLOGIN BYPASSRLS;
  CREATE SCHEMA auth;
  CREATE TABLE auth.users (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), email TEXT);
  CREATE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql STABLE AS $$
    SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
  GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;
  CREATE SCHEMA IF NOT EXISTS storage;
`;

/** schema.sql repete CREATE POLICY de propósito (bloco "para instalações existentes"). */
function dividirSchemaLegado(sql: string): string[] {
  return sql
    .split(/;\s*$/m)
    .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
    .filter(Boolean);
}

export async function criarBancoDeTeste() {
  const db = new PGlite();
  await db.exec(ESQUELETO_SUPABASE);

  for (const stmt of dividirSchemaLegado(readFileSync(path.join(RAIZ, "supabase/schema.sql"), "utf8"))) {
    try {
      await db.exec(stmt);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (!/already exists/.test(msg)) throw new Error(`schema.sql: ${msg}\n${stmt}`);
    }
  }

  const pasta = path.join(RAIZ, "supabase/migrations");
  for (const arquivo of readdirSync(pasta).filter((f) => f.endsWith(".sql")).sort()) {
    try {
      await db.exec(readFileSync(path.join(pasta, arquivo), "utf8"));
    } catch (e) {
      throw new Error(`Migração ${arquivo} falhou: ${e instanceof Error ? e.message : e}`);
    }
  }

  await db.exec(`
    GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
    GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
  `);
  return db;
}

/** Executa `fn` como um utilizador autenticado (ou anon, se uid for null). */
export async function comoUtilizador<T>(
  db: PGlite,
  uid: string | null,
  fn: () => Promise<T>,
): Promise<T> {
  await db.exec(`SET ROLE ${uid ? "authenticated" : "anon"}`);
  await db.query(`SELECT set_config('request.jwt.claim.sub', $1, false)`, [uid ?? ""]);
  try {
    return await fn();
  } finally {
    await db.exec(`RESET ROLE`);
    await db.query(`SELECT set_config('request.jwt.claim.sub', '', false)`);
  }
}
