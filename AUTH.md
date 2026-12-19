# Autenticação — Supabase Auth

Substitui o login caseiro que comparava hashes bcrypt em código nosso.

## Estado

| Passo | |
|---|---|
| 1. Migração SQL | **✅ aplicada** no projeto `seayqrhjdfvvlezhbqzo` |
| 2. Trigger de ligação automática | **✅ aplicado e testado** |
| 3. service_role no `.env.local` | ⬜ falta você |
| 4. SMTP + Redirect URLs | ⬜ falta você (só no painel) |
| 5. Criar os 4 utilizadores | ⬜ depende do 3 ou 4 |
| 6. Políticas de RLS | ⬜ migração pronta em `20261219_rls_fechar_banco.sql`, aplicar depois do 5 |

## Passos para ativar (nesta ordem)

### 1. Migração SQL — FEITO

Já aplicada. Adicionou `user_id` em `admins` e `proprietarios`, as funções
`papel_do_utilizador()` e `e_admin()`, e um **trigger em `auth.users`** que
liga cada novo utilizador ao perfil correspondente pelo email — testado com
um utilizador temporário, que foi removido.

Na prática: **basta criar o utilizador; a ligação acontece sozinha.**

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

### 4. Criar os 4 utilizadores

Duas formas — escolha uma.

**a) Pelo painel do Supabase** (não precisa da service_role)
Authentication → Users → *Add user* → *Send invite*, para cada um dos 4
emails de `admins` e `proprietarios`. O trigger liga sozinho.

**b) Pelo script** (precisa do passo 2)

```bash
node scripts/migrar-para-supabase-auth.mjs --dry-run   # confere o plano
node scripts/migrar-para-supabase-auth.mjs             # executa
```

Nos dois casos cada pessoa recebe um convite para **criar a própria senha**.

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
| Trocar senha | só admin | admin e proprietário (`/area-do-proprietario/conta`) |

A senha atual é sempre reconfirmada antes de uma troca: `updateUser` do
Supabase não a pede, então quem apanhasse uma sessão aberta trocaria a
senha do dono.

## RLS: `supabase/migrations/20261219_rls_fechar_banco.sql`

Fecha o banco. Visitante sem login não lê nada; admin lê e escreve tudo;
proprietário só lê o que é dele e só cria ou apaga bloqueios de uso próprio
nos seus imóveis. Rotas sem sessão (cron do Watch, webhook, feed iCal) usam
a `service_role`.

**Aplicar só depois de todos os utilizadores reais existirem no Supabase
Auth** (passo 5); sem isso ninguém entra. Depois de aplicar, conferir
tela a tela: painel admin (imóveis, reservas, financeiro, mensagens,
configurações) e área do proprietário (painel, imóvel, extratos, documentos,
bloqueio de datas).

A coluna `senha` antiga continua a existir e, em `proprietarios`, está em
texto puro. Remover assim que o login pelo Supabase Auth estiver validado.
