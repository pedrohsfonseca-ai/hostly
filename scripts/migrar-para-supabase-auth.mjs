#!/usr/bin/env node
/**
 * Migra os utilizadores existentes das tabelas `admins` e `proprietarios`
 * para o Supabase Auth, e liga cada linha ao utilizador criado via `user_id`.
 *
 *   node scripts/migrar-para-supabase-auth.mjs --dry-run   (só mostra o plano)
 *   node scripts/migrar-para-supabase-auth.mjs
 *
 * Requisitos:
 *   1. Aplicar primeiro supabase/migrations/20260726_supabase_auth.sql
 *   2. SUPABASE_SERVICE_ROLE_KEY no .env.local
 *
 * As senhas antigas NÃO são migradas: os hashes bcrypt do código anterior
 * não são reaproveitáveis aqui, e os proprietários estavam em texto puro.
 * Cada pessoa recebe um convite por email para criar a própria senha.
 *
 * É idempotente: quem já tiver user_id é ignorado.
 */
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const dryRun = process.argv.includes("--dry-run");

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
const appUrl = env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

if (!url || !serviceKey) {
  console.error(
    "Faltam NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY no .env.local.\n" +
      "A service_role está em Supabase → Settings → API. Nunca a versione."
  );
  process.exit(1);
}

const db = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Confirma que a migração SQL já correu
const { error: erroColuna } = await db.from("proprietarios").select("user_id").limit(1);
if (erroColuna) {
  console.error(
    "A coluna `user_id` não existe. Aplique primeiro:\n" +
      "  supabase/migrations/20260726_supabase_auth.sql\n\n" +
      erroColuna.message
  );
  process.exit(1);
}

const redirectTo = `${appUrl}/redefinir-senha`;
let criados = 0;
let ignorados = 0;
const falhas = [];

for (const tabela of ["admins", "proprietarios"]) {
  const { data: linhas, error } = await db
    .from(tabela)
    .select("id, nome, email, user_id")
    .order("email");

  if (error) {
    console.error(`Falha a ler ${tabela}:`, error.message);
    process.exit(1);
  }

  console.log(`\n── ${tabela} (${linhas.length}) ──`);

  for (const linha of linhas) {
    if (linha.user_id) {
      console.log(`  ${linha.email.padEnd(38)} já ligado, ignorado`);
      ignorados++;
      continue;
    }

    if (dryRun) {
      console.log(`  ${linha.email.padEnd(38)} → convidaria e ligaria`);
      continue;
    }

    const { data, error: erroConvite } = await db.auth.admin.inviteUserByEmail(
      linha.email,
      { redirectTo }
    );

    let userId = data?.user?.id;

    // Já existe em auth.users (ex.: corrida anterior parcial) — procura-o
    if (erroConvite) {
      const { data: lista } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const achado = lista?.users?.find(
        (u) => u.email?.toLowerCase() === linha.email.toLowerCase()
      );
      if (!achado) {
        console.log(`  ${linha.email.padEnd(38)} FALHOU: ${erroConvite.message}`);
        falhas.push({ tabela, email: linha.email, motivo: erroConvite.message });
        continue;
      }
      userId = achado.id;
    }

    const { error: erroLink } = await db
      .from(tabela)
      .update({ user_id: userId })
      .eq("id", linha.id);

    if (erroLink) {
      console.log(`  ${linha.email.padEnd(38)} FALHOU a ligar: ${erroLink.message}`);
      falhas.push({ tabela, email: linha.email, motivo: erroLink.message });
      continue;
    }

    console.log(`  ${linha.email.padEnd(38)} convidado e ligado`);
    criados++;
  }
}

console.log(
  dryRun
    ? "\n(dry-run — nada foi alterado)"
    : `\n✓ ${criados} convidado(s), ${ignorados} já ligado(s), ${falhas.length} falha(s).`
);

if (!dryRun && criados > 0) {
  console.log(
    "\nCada pessoa recebe um email com link para criar a senha.\n" +
      "O SMTP embutido do Supabase é limitado a poucos envios por hora — para\n" +
      "produção, configure SMTP próprio em Authentication → Emails."
  );
}

if (falhas.length) process.exit(1);
