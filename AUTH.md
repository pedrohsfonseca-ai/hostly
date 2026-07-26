# Autenticação — Supabase Auth

Substitui o login caseiro que comparava hashes bcrypt em código nosso.

## Passos para ativar (nesta ordem)

### 1. Aplicar a migração SQL

No Supabase → **SQL Editor**, cole e execute:

```
supabase/migrations/20260726_supabase_auth.sql
```

Adiciona `user_id` em `admins` e `proprietarios`, e as funções
`papel_do_utilizador()` e `e_admin()` (esta última já preparada para as
políticas de RLS).

### 2. Adicionar a service_role ao `.env.local`

Supabase → **Settings → API** → `service_role`.

```
SUPABASE_SERVICE_ROLE_KEY=...
```

Essa chave **ignora RLS e pode tudo**. Nunca a versione, nunca a prefixe
com `NEXT_PUBLIC_`. Em produção, adicione-a nas variáveis de ambiente da
Vercel (não no repositório).

### 3. Configurar o SMTP

Supabase → **Authentication → Emails**. O SMTP embutido só serve para
teste — é limitado a poucos envios por hora. Para produção, aponte para um
provedor real (Resend, SendGrid, Amazon SES).

Configure também **Authentication → URL Configuration**:
- Site URL: `https://<seu-domínio>`
- Redirect URLs: adicione `https://<seu-domínio>/redefinir-senha`

Sem isso, os links de convite e de recuperação não voltam para a aplicação.

### 4. Migrar os utilizadores existentes

```bash
node scripts/migrar-para-supabase-auth.mjs --dry-run   # confere o plano
node scripts/migrar-para-supabase-auth.mjs             # executa
```

Cria os 2 admins e 2 proprietários em `auth.users`, liga cada linha por
`user_id` e envia a cada um um convite para **criar a própria senha**.

As senhas antigas não vêm junto: os hashes do sistema anterior não são
reaproveitáveis aqui, e os dos proprietários estavam em texto puro.

### 5. Remover a coluna `senha`

Só depois de confirmar que todos entram:

```sql
ALTER TABLE admins        DROP COLUMN senha;
ALTER TABLE proprietarios DROP COLUMN senha;
```

Enquanto existir, é lixo sensível — em `proprietarios` está legível.

---

## Como funciona agora

| | Antes | Agora |
|---|---|---|
| Verificação | `bcrypt.compare` em código nosso | Supabase Auth |
| Login admin | hashes baixados **para o browser** | servidor |
| Sessão | objeto no `localStorage`, validade 7 dias | JWT em cookie, com refresh |
| Proteção de rota | `useEffect` + `router.push` | `src/proxy.ts`, antes de renderizar |
| Esqueci a senha | não existia | `/esqueci-senha` → email → `/redefinir-senha` |
| Nova conta | gestora inventava a senha | convite; a pessoa cria a dela |
| Trocar senha | só admin | admin e proprietário (`/proprietario/conta`) |

A senha atual é sempre reconfirmada antes de uma troca: `updateUser` do
Supabase não a pede, então quem apanhasse uma sessão aberta trocaria a
senha do dono.

## Pendência conhecida: RLS

**A RLS continua aberta.** Qualquer pessoa com a chave anon pública lê
todas as tabelas. Esta migração não fecha isso — mas torna possível fechar,
porque agora existe um `auth.uid()` real e a função `e_admin()`.

Forma das políticas a escrever:

```sql
ALTER TABLE proprietarios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "proprietario vê o próprio registo"
  ON proprietarios FOR SELECT
  USING (user_id = auth.uid() OR public.e_admin());
```

E equivalentes para `imoveis`, `reservas`, `despesas`, `repasses_mensais`
e `tarefas` — filtrando pelos imóveis do proprietário. **Ligar a RLS sem
escrever as políticas quebra a aplicação inteira**, por isso é um trabalho
próprio, a fazer com o app rodando para validar tela a tela.
