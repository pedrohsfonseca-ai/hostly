#!/usr/bin/env node
/**
 * Define a senha de um admin ou proprietário, com hash bcrypt.
 *
 *   node scripts/set-senha.mjs admins pedrohsfonseca@gmail.com
 *   node scripts/set-senha.mjs proprietarios danielhortiz@gmail.com
 *
 * A senha é pedida num prompt oculto — não vai para o histórico do shell
 * nem para argumento de processo. O que é gravado é o hash, nunca o texto.
 *
 * Existe para o caso de ninguém conseguir entrar no painel. Com acesso de
 * admin, use a interface: Proprietários → editar → "Definir nova senha".
 */
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import bcrypt from "bcryptjs";

const [tabela, email] = process.argv.slice(2);

if (!["admins", "proprietarios"].includes(tabela) || !email) {
  console.error("uso: node scripts/set-senha.mjs <admins|proprietarios> <email>");
  process.exit(1);
}

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);

const URL_BASE = env.NEXT_PUBLIC_SUPABASE_URL;
// A service_role ignora RLS. Se não existir, cai na anon (funciona enquanto
// a RLS estiver aberta — ver a pendência de segurança do projeto).
const KEY = env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!URL_BASE || !KEY) {
  console.error("Faltam NEXT_PUBLIC_SUPABASE_URL / chave no .env.local");
  process.exit(1);
}

/** Prompt sem eco no terminal. */
function pedirSenha(rotulo) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const onData = (char) => {
      if (["\n", "\r", ""].includes(char.toString())) {
        process.stdin.removeListener("data", onData);
      } else {
        process.stdout.write("[2K[200D" + rotulo + "*".repeat(rl.line.length));
      }
    };
    process.stdin.on("data", onData);
    rl.question(rotulo, (valor) => {
      rl.close();
      process.stdout.write("\n");
      resolve(valor);
    });
  });
}

const senha = await pedirSenha("Nova senha: ");
const confirma = await pedirSenha("Confirme:   ");

if (senha !== confirma) {
  console.error("\nAs senhas não coincidem.");
  process.exit(1);
}
if (senha.trim().length < 8) {
  console.error("\nA senha deve ter pelo menos 8 caracteres.");
  process.exit(1);
}

const headers = {
  apikey: KEY,
  Authorization: `Bearer ${KEY}`,
  "Content-Type": "application/json",
  Prefer: "return=representation",
};

const alvo = await fetch(
  `${URL_BASE}/rest/v1/${tabela}?select=id,nome,email&email=ilike.${encodeURIComponent(email)}`,
  { headers }
).then((r) => r.json());

if (!Array.isArray(alvo) || alvo.length === 0) {
  console.error(`\nNenhum registo em "${tabela}" com o email ${email}.`);
  process.exit(1);
}

const hash = await bcrypt.hash(senha.trim(), 12);

const res = await fetch(`${URL_BASE}/rest/v1/${tabela}?id=eq.${alvo[0].id}`, {
  method: "PATCH",
  headers,
  body: JSON.stringify({ senha: hash }),
});

if (!res.ok) {
  console.error(`\nFalhou (HTTP ${res.status}):`, await res.text());
  console.error("Se for erro de permissão, adicione SUPABASE_SERVICE_ROLE_KEY ao .env.local.");
  process.exit(1);
}

console.log(`\n✓ Senha definida para ${alvo[0].nome} (${alvo[0].email}) em "${tabela}".`);
