-- ═══════════════════════════════════════════════════════════════════════
-- Fechar o banco: RLS de verdade
--
-- Antes: todas as tabelas tinham políticas "allow all" (USING true). Como o
-- app consulta o Supabase do browser com a chave anon, que é pública, quem
-- tivesse a URL do projeto e a chave lia e alterava tudo: proprietários
-- (incluindo a coluna `senha` antiga), reservas, hóspedes, finanças e os
-- tokens de integração.
--
-- Depois:
--   • anon (visitante sem login): nada. Nenhuma política o inclui.
--   • admin (linha em `admins` ligada ao auth.uid()): lê e escreve tudo.
--   • proprietário: só LÊ o que é dele (o próprio registo, os seus imóveis
--     e o que pende desses imóveis) e pode criar e apagar BLOQUEIOS de uso
--     próprio nos seus imóveis, que é a única escrita do painel dele.
--   • service_role (rotas de servidor sem sessão: cron, webhook, feed iCal):
--     ignora RLS por definição, como antes.
--
-- Pré-requisito: 20260726_supabase_auth.sql (funções e_admin() e
-- papel_do_utilizador(), coluna user_id) e todos os utilizadores reais já
-- criados no Supabase Auth. Sem isso, ninguém entra depois desta migração.
--
-- Aplicar no SQL Editor do Supabase. É idempotente.
-- ═══════════════════════════════════════════════════════════════════════

-- ── 1. Funções auxiliares ─────────────────────────────────────────────
-- SECURITY DEFINER para poderem ler `proprietarios`/`imoveis` de dentro de
-- políticas sem recursão de RLS. STABLE: o Postgres pode reaproveitar o
-- resultado dentro da mesma consulta.

CREATE OR REPLACE FUNCTION public.meu_proprietario_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM proprietarios WHERE user_id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.imovel_e_meu(imovel UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM imoveis i
      JOIN proprietarios p ON p.id = i.proprietario_id
     WHERE i.id = imovel
       AND p.user_id = auth.uid()
  );
$$;

REVOKE EXECUTE ON FUNCTION public.meu_proprietario_id() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.imovel_e_meu(uuid)    FROM anon, public;
GRANT  EXECUTE ON FUNCTION public.meu_proprietario_id() TO authenticated;
GRANT  EXECUTE ON FUNCTION public.imovel_e_meu(uuid)    TO authenticated;

-- ── 2. Apagar TODAS as políticas antigas destas tabelas ──────────────
-- Pelo catálogo, e não pelo nome, para não sobrar nenhuma "allow all"
-- criada fora das migrações (por exemplo, no painel).
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
      FROM pg_policies
     WHERE schemaname = 'public'
       AND tablename IN (
         'admins', 'proprietarios', 'imoveis', 'reservas', 'despesas',
         'tarefas', 'manutencoes', 'repasses_mensais', 'documentos',
         'integrations', 'watch_concorrentes', 'watch_snapshots',
         'watch_calendar_days', 'reserva_tarefa_templates',
         'proprietario_tarefa_templates', 'leads'
       )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I',
                   pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;

-- ── 3. RLS ligada + admin pode tudo, em todas ─────────────────────────
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'admins', 'proprietarios', 'imoveis', 'reservas', 'despesas',
    'tarefas', 'manutencoes', 'repasses_mensais', 'documentos',
    'integrations', 'watch_concorrentes', 'watch_snapshots',
    'watch_calendar_days', 'reserva_tarefa_templates',
    'proprietario_tarefa_templates', 'leads'
  ]
  LOOP
    IF to_regclass('public.' || t) IS NULL THEN
      RAISE NOTICE 'Tabela % não existe, ignorada', t;
      CONTINUE;
    END IF;
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY "admin pode tudo" ON public.%I FOR ALL TO authenticated '
      'USING (public.e_admin()) WITH CHECK (public.e_admin())', t);
  END LOOP;
END $$;

-- ── 4. O que cada utilizador vê de si mesmo ───────────────────────────

-- O admin vê a própria linha (o resto já vem do "admin pode tudo").
CREATE POLICY "utilizador vê o próprio registo de admin"
  ON public.admins FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "proprietário vê o próprio registo"
  ON public.proprietarios FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "proprietário vê os seus imóveis"
  ON public.imoveis FOR SELECT TO authenticated
  USING (proprietario_id = public.meu_proprietario_id());

CREATE POLICY "proprietário vê reservas dos seus imóveis"
  ON public.reservas FOR SELECT TO authenticated
  USING (public.imovel_e_meu(imovel_id));

CREATE POLICY "proprietário vê despesas dos seus imóveis"
  ON public.despesas FOR SELECT TO authenticated
  USING (public.imovel_e_meu(imovel_id));

CREATE POLICY "proprietário vê manutenções dos seus imóveis"
  ON public.manutencoes FOR SELECT TO authenticated
  USING (public.imovel_e_meu(imovel_id));

CREATE POLICY "proprietário vê repasses dos seus imóveis"
  ON public.repasses_mensais FOR SELECT TO authenticated
  USING (public.imovel_e_meu(imovel_id));

-- Tarefas têm dois donos possíveis: a do imóvel (limpeza, gestão) e a de
-- onboarding do proprietário (imovel_id nulo, proprietario_id preenchido).
CREATE POLICY "proprietário vê as suas tarefas"
  ON public.tarefas FOR SELECT TO authenticated
  USING (
    public.imovel_e_meu(imovel_id)
    OR proprietario_id = public.meu_proprietario_id()
  );

CREATE POLICY "proprietário vê os seus documentos"
  ON public.documentos FOR SELECT TO authenticated
  USING (proprietario_id = public.meu_proprietario_id());

-- ── 5. Única escrita do proprietário: bloqueio de uso próprio ─────────
-- O painel do proprietário cria bloqueios (insertBloqueio, no browser) e
-- apaga-os (DELETE /api/reservas/[id]?bloqueio=1). Nada além disso: o
-- WITH CHECK impede que ele crie uma "reserva" com valor ou de outro tipo.
CREATE POLICY "proprietário cria bloqueio nos seus imóveis"
  ON public.reservas FOR INSERT TO authenticated
  WITH CHECK (
    tipo = 'bloqueio'
    AND valor = 0
    AND public.imovel_e_meu(imovel_id)
  );

CREATE POLICY "proprietário apaga bloqueio nos seus imóveis"
  ON public.reservas FOR DELETE TO authenticated
  USING (
    tipo = 'bloqueio'
    AND public.imovel_e_meu(imovel_id)
  );

-- ── 6. Tabelas sem política para proprietário (só admin) ──────────────
-- integrations (tokens de OAuth), watch_* (concorrência),
-- *_tarefa_templates e leads: ficam só com "admin pode tudo".
-- `leads` continua a ser escrita por /api/leads com service_role.

-- ── 7. Conferência ────────────────────────────────────────────────────
-- Depois de aplicar, este SELECT deve devolver zero linhas (nenhuma
-- política aberta a todos):
--
--   SELECT tablename, policyname, roles, qual
--     FROM pg_policies
--    WHERE schemaname = 'public'
--      AND (qual = 'true' OR 'anon' = ANY(roles) OR 'public' = ANY(roles));
