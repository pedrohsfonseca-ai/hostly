-- ═══════════════════════════════════════════════════════════════════════
-- Migração para Supabase Auth
--
-- Antes: `admins.senha` e `proprietarios.senha` guardavam hashes bcrypt
-- comparados por código nosso. Não havia token, sessão real, nem qualquer
-- forma de recuperar a senha — e o login de admin baixava os hashes para o
-- browser com a chave pública.
--
-- Depois: as credenciais vivem em `auth.users` (Supabase Auth). As tabelas
-- de domínio continuam a existir, porque guardam dados de negócio e são
-- alvo de várias foreign keys; passam a apontar para o utilizador por
-- `user_id`.
--
-- Aplicar no SQL Editor do Supabase. É idempotente.
-- ═══════════════════════════════════════════════════════════════════════

-- ── 1. Ligação com auth.users ─────────────────────────────────────────
-- SET NULL, nunca CASCADE: a conta de acesso é acessória ao registo de
-- negócio, não o contrário. Com CASCADE, apagar o utilizador no painel do
-- Supabase destrói também a linha de `admins` — foi o que aconteceu na
-- primeira versão desta migração.
ALTER TABLE admins
  ADD COLUMN IF NOT EXISTS user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE proprietarios
  ADD COLUMN IF NOT EXISTS user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;

-- `senha` é obsoleta mas era NOT NULL, o que impediria inserir contas novas.
ALTER TABLE admins        ALTER COLUMN senha DROP NOT NULL;
ALTER TABLE proprietarios ALTER COLUMN senha DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_admins_user_id        ON admins(user_id);
CREATE INDEX IF NOT EXISTS idx_proprietarios_user_id ON proprietarios(user_id);

-- ── 2. Papel do utilizador ────────────────────────────────────────────
-- O papel é derivado de qual tabela contém o user_id — sem custom claims,
-- sem duplicar estado. SECURITY DEFINER para poder ser chamada de dentro
-- de políticas de RLS sem recursão.
CREATE OR REPLACE FUNCTION public.papel_do_utilizador(uid UUID)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN EXISTS (SELECT 1 FROM admins        WHERE user_id = uid) THEN 'admin'
    WHEN EXISTS (SELECT 1 FROM proprietarios WHERE user_id = uid) THEN 'proprietario'
    ELSE NULL
  END;
$$;

-- Conveniência para políticas de RLS: o utilizador autenticado é admin?
CREATE OR REPLACE FUNCTION public.e_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid());
$$;

-- ── 3. Ligação automática auth.users → perfil ─────────────────────────
-- Sem isto, cada utilizador criado (painel do Supabase, convite ou API)
-- teria de ser ligado à mão. Com o trigger, criar o utilizador basta.
CREATE OR REPLACE FUNCTION public.ligar_utilizador_ao_perfil()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE admins
     SET user_id = NEW.id
   WHERE lower(email) = lower(NEW.email) AND user_id IS NULL;

  -- Só tenta proprietários se não era admin — uma pessoa não é as duas.
  IF NOT FOUND THEN
    UPDATE proprietarios
       SET user_id = NEW.id
     WHERE lower(email) = lower(NEW.email) AND user_id IS NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ligar_utilizador_ao_perfil ON auth.users;
CREATE TRIGGER trg_ligar_utilizador_ao_perfil
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.ligar_utilizador_ao_perfil();

-- ── 4. Fechar as funções ao papel `anon` ──────────────────────────────
-- Nenhuma precisa de estar aberta a visitantes: `e_admin` só corre dentro
-- de políticas de RLS, e `papel_do_utilizador` só é chamada depois de haver
-- sessão.
REVOKE EXECUTE ON FUNCTION public.e_admin()                 FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.papel_do_utilizador(uuid) FROM anon, public;
GRANT  EXECUTE ON FUNCTION public.e_admin()                 TO authenticated;
GRANT  EXECUTE ON FUNCTION public.papel_do_utilizador(uuid) TO authenticated;

-- ── 5. Senha antiga ───────────────────────────────────────────────────
-- A coluna `senha` fica para trás. NÃO é removida aqui de propósito: só
-- depois de confirmar que todos os utilizadores entram pelo Supabase Auth.
-- Para remover, quando for seguro:
--
--   ALTER TABLE admins        DROP COLUMN senha;
--   ALTER TABLE proprietarios DROP COLUMN senha;
--
-- Enquanto existir, ela é lixo sensível — em `proprietarios` está em texto
-- puro. Remova assim que a migração estiver validada.

COMMENT ON COLUMN admins.senha IS
  'OBSOLETO — substituído por auth.users. Remover após validar a migração.';
COMMENT ON COLUMN proprietarios.senha IS
  'OBSOLETO — continha texto puro. Remover após validar a migração.';
