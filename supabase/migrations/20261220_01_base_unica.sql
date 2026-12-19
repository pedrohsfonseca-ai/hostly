-- ═══════════════════════════════════════════════════════════════════════
-- Módulo 1: base única da operação agent-native
--
-- O Supabase passa a ser a fonte da verdade e o registro de eventos. Toda
-- reserva, mensagem, foto, proposta de preço e decisão vira uma linha com
-- autor (agente, humano ou sistema), motivo e fonte.
--
-- Este arquivo cria o núcleo comum aos módulos seguintes:
--   • hospedes ............... dado mínimo de hóspede (LGPD)
--   • reservas/imoveis ....... colunas para a camada de channel manager
--   • eventos ................ registro de tudo que agentes e humanos fazem
--   • regua_autonomia ........ quando uma categoria pode deixar de ser rascunho
--   • fila_aprovacao ......... a fila única do cockpit
--   • casos_avaliacao ........ cada decisão humana vira caso de teste
--   • sincronizacoes ......... histórico de cada leitura do channel manager
--
-- Segurança: todas as tabelas novas nascem com RLS e só o admin acessa.
-- Rotas de servidor sem sessão (cron, webhook, link da diarista) usam a
-- service_role, que ignora RLS. Nenhuma política "allow all".
--
-- Pré-requisito: 20261219_rls_fechar_banco.sql (função e_admin()).
-- Idempotente.
-- ═══════════════════════════════════════════════════════════════════════

-- ── Função utilitária: RLS só para admin ──────────────────────────────
-- Usada por este e pelos próximos módulos para não repetir o bloco.
CREATE OR REPLACE FUNCTION public.aplicar_rls_somente_admin(tabela TEXT)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  pol RECORD;
BEGIN
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tabela);
  FOR pol IN
    SELECT policyname FROM pg_policies
     WHERE schemaname = 'public' AND tablename = tabela
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, tabela);
  END LOOP;
  EXECUTE format(
    'CREATE POLICY "admin pode tudo" ON public.%I FOR ALL TO authenticated '
    'USING (public.e_admin()) WITH CHECK (public.e_admin())', tabela);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.aplicar_rls_somente_admin(text) FROM anon, authenticated, public;

-- ── Hóspedes ──────────────────────────────────────────────────────────
-- Só o necessário para atender: nome, contato e idioma. Nada de documento.
CREATE TABLE IF NOT EXISTS hospedes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome        TEXT NOT NULL,
  telefone    TEXT,
  email       TEXT,
  idioma      TEXT NOT NULL DEFAULT 'pt',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_hospedes_telefone
  ON hospedes(telefone) WHERE telefone IS NOT NULL;

-- ── Reservas e imóveis: ganchos para o channel manager ───────────────
ALTER TABLE reservas
  ADD COLUMN IF NOT EXISTS hospede_id     UUID REFERENCES hospedes(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS origem         TEXT NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS id_externo     TEXT,
  ADD COLUMN IF NOT EXISTS atualizado_em  TIMESTAMPTZ NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'reservas_origem_valida') THEN
    ALTER TABLE reservas ADD CONSTRAINT reservas_origem_valida
      CHECK (origem IN ('manual', 'ical', 'channel_manager', 'simulado'));
  END IF;
END $$;

-- Uma reserva do channel manager é única por (imóvel, id externo).
CREATE UNIQUE INDEX IF NOT EXISTS idx_reservas_id_externo
  ON reservas(imovel_id, origem, id_externo) WHERE id_externo IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_reservas_hospede ON reservas(hospede_id);

ALTER TABLE imoveis
  ADD COLUMN IF NOT EXISTS channel_manager_id TEXT,
  ADD COLUMN IF NOT EXISTS predio             TEXT,
  ADD COLUMN IF NOT EXISTS telefone_plantao   TEXT;

-- ── Registro de eventos ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS eventos (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ocorrido_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
  entidade     TEXT NOT NULL,           -- 'reserva', 'mensagem', 'limpeza', 'proposta_tarifa'...
  entidade_id  UUID,
  tipo         TEXT NOT NULL,           -- 'reserva.criada', 'mensagem.rascunho', 'qa.reprovado'...
  autor_tipo   TEXT NOT NULL CHECK (autor_tipo IN ('agente', 'humano', 'sistema')),
  autor        TEXT,                    -- nome do agente ou id do utilizador
  motivo       TEXT,
  fonte        TEXT,
  dados        JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_eventos_entidade ON eventos(entidade, entidade_id, ocorrido_em DESC);
CREATE INDEX IF NOT EXISTS idx_eventos_tipo     ON eventos(tipo, ocorrido_em DESC);

-- ── Régua de autonomia ────────────────────────────────────────────────
-- Uma linha por categoria. Editável no QG, sem mexer em código.
-- Até 02/01/2027 nada fica automático: `modo` começa em 'rascunho' e a
-- variável AGENTES_AUTONOMIA_LIBERADA precisa estar ligada para que
-- 'automatico' tenha efeito.
CREATE TABLE IF NOT EXISTS regua_autonomia (
  categoria          TEXT PRIMARY KEY,
  descricao          TEXT NOT NULL,
  modo               TEXT NOT NULL DEFAULT 'rascunho' CHECK (modo IN ('rascunho', 'automatico')),
  nunca_automatico   BOOLEAN NOT NULL DEFAULT false,
  minimo_casos       INTEGER NOT NULL DEFAULT 50 CHECK (minimo_casos > 0),
  limiar_sem_edicao  NUMERIC(4,3) NOT NULL DEFAULT 0.900 CHECK (limiar_sem_edicao BETWEEN 0 AND 1),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT regua_nunca_automatico CHECK (NOT (nunca_automatico AND modo = 'automatico'))
);

INSERT INTO regua_autonomia (categoria, descricao, nunca_automatico) VALUES
  ('atendimento.wifi',          'Wifi e senha da rede',                         false),
  ('atendimento.acesso',        'Como entrar: fechadura, portaria, garagem',    false),
  ('atendimento.checkin_checkout', 'Horários de entrada e saída',               false),
  ('atendimento.regras',        'Regras do condomínio e da casa',               false),
  ('atendimento.aparelhos',     'Uso de aparelhos do imóvel',                   false),
  ('atendimento.local',         'Dicas da região',                              false),
  ('atendimento.geral',         'Outras dúvidas com fonte',                     false),
  ('atendimento.programada',    'Mensagens programadas por etapa da estadia',   false),
  ('atendimento.reclamacao',    'Reclamação ou conflito com hóspede',           true),
  ('atendimento.emergencia',    'Emergência física',                            true),
  ('atendimento.financeiro',    'Reembolso, desconto, cobrança',                true),
  ('atendimento.dano',          'Dano ao imóvel',                               true),
  ('limpeza.escala',            'Convite de limpeza para diarista',             false),
  ('limpeza.qa',                'Resultado do QA por foto',                     false),
  ('limpeza.pagamento',         'Pagamento extra a terceiro',                   true),
  ('preco.tarifa',              'Tarifas e estadia mínima dos próximos 90 dias', false)
ON CONFLICT (categoria) DO NOTHING;

-- ── Fila única do cockpit ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fila_aprovacao (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  criado_em          TIMESTAMPTZ NOT NULL DEFAULT now(),
  tipo               TEXT NOT NULL CHECK (tipo IN ('mensagem', 'tarifa', 'limpeza', 'alerta')),
  categoria          TEXT NOT NULL REFERENCES regua_autonomia(categoria),
  prioridade         SMALLINT NOT NULL DEFAULT 2 CHECK (prioridade BETWEEN 0 AND 3), -- 0 = urgente
  risco              TEXT NOT NULL DEFAULT 'baixo' CHECK (risco IN ('baixo', 'medio', 'alto')),
  titulo             TEXT NOT NULL,
  resumo             TEXT,
  motivo             TEXT NOT NULL,             -- por que o agente propôs isto
  fontes             JSONB NOT NULL DEFAULT '[]'::jsonb, -- [{tipo, referencia, trecho}]
  imovel_id          UUID REFERENCES imoveis(id) ON DELETE CASCADE,
  reserva_id         UUID REFERENCES reservas(id) ON DELETE SET NULL,
  entidade           TEXT,                      -- 'mensagem', 'lote_tarifa', 'limpeza'
  entidade_id        UUID,
  conteudo_proposto  TEXT,
  conteudo_final     TEXT,
  agente             TEXT NOT NULL,
  status             TEXT NOT NULL DEFAULT 'pendente'
                     CHECK (status IN ('pendente', 'aprovado', 'editado', 'rejeitado', 'assumido', 'expirado')),
  decidido_por       UUID,
  decidido_em        TIMESTAMPTZ,
  dados              JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_fila_pendentes
  ON fila_aprovacao(prioridade, criado_em) WHERE status = 'pendente';
CREATE INDEX IF NOT EXISTS idx_fila_entidade ON fila_aprovacao(entidade, entidade_id);

-- ── Casos de avaliação ────────────────────────────────────────────────
-- Toda decisão humana fica registrada. Edição vira caso de teste para
-- medir mudanças de prompt; aprovação sem edição alimenta a régua.
CREATE TABLE IF NOT EXISTS casos_avaliacao (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  criado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
  fila_item_id    UUID REFERENCES fila_aprovacao(id) ON DELETE SET NULL,
  categoria       TEXT NOT NULL REFERENCES regua_autonomia(categoria),
  agente          TEXT NOT NULL,
  entrada         JSONB NOT NULL DEFAULT '{}'::jsonb,
  saida_agente    TEXT,
  saida_humana    TEXT,
  resultado       TEXT NOT NULL CHECK (resultado IN ('aprovado_sem_edicao', 'editado', 'rejeitado', 'assumido'))
);
CREATE INDEX IF NOT EXISTS idx_casos_categoria ON casos_avaliacao(categoria, criado_em DESC);

-- Desempenho por categoria, base da régua (o cálculo de "apto" também
-- existe em TypeScript, em src/lib/dominio/autonomia.ts, com testes).
CREATE OR REPLACE VIEW v_regua_desempenho WITH (security_invoker = on) AS
SELECT
  r.categoria,
  r.modo,
  r.nunca_automatico,
  r.minimo_casos,
  r.limiar_sem_edicao,
  count(c.id)                                                    AS casos,
  count(c.id) FILTER (WHERE c.resultado = 'aprovado_sem_edicao') AS sem_edicao,
  round(
    count(c.id) FILTER (WHERE c.resultado = 'aprovado_sem_edicao')::numeric
    / nullif(count(c.id), 0), 3)                                 AS taxa_sem_edicao
FROM regua_autonomia r
LEFT JOIN casos_avaliacao c ON c.categoria = r.categoria
GROUP BY r.categoria;

-- ── Sincronizações com o channel manager ──────────────────────────────
CREATE TABLE IF NOT EXISTS sincronizacoes (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  imovel_id     UUID REFERENCES imoveis(id) ON DELETE CASCADE,
  provedor      TEXT NOT NULL,
  iniciada_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
  concluida_em  TIMESTAMPTZ,
  status        TEXT NOT NULL DEFAULT 'rodando' CHECK (status IN ('rodando', 'ok', 'erro')),
  criadas       INTEGER NOT NULL DEFAULT 0,
  atualizadas   INTEGER NOT NULL DEFAULT 0,
  canceladas    INTEGER NOT NULL DEFAULT 0,
  erro          TEXT
);
CREATE INDEX IF NOT EXISTS idx_sincronizacoes_imovel ON sincronizacoes(imovel_id, iniciada_em DESC);

-- ── RLS ───────────────────────────────────────────────────────────────
SELECT public.aplicar_rls_somente_admin(t)
  FROM unnest(ARRAY[
    'hospedes', 'eventos', 'regua_autonomia', 'fila_aprovacao',
    'casos_avaliacao', 'sincronizacoes'
  ]) AS t;

-- ── Reservas que já vieram do iCal ────────────────────────────────────
-- Antes desta migração, o iCal gravava ical_uid = '<imovel>#<uid>' e a
-- origem ficava implícita. Marca essas linhas para a camada nova.
UPDATE reservas
   SET origem = 'ical',
       id_externo = split_part(ical_uid, '#', 2)
 WHERE ical_uid IS NOT NULL
   AND origem = 'manual';
