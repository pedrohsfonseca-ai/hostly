-- ═══════════════════════════════════════════════════════════════════════
-- Módulo 2: cockpit de aprovação e agente de atendimento
--
--   • manuais_imovel ... tudo que o agente pode citar como fonte
--   • conversas ........ uma por hóspede e canal
--   • mensagens ........ entrada, rascunho do agente, envio (real ou simulado)
--
-- Regra do agente: sem fonte, não responde. Se a informação não está no
-- manual do imóvel ou na reserva, ele escala para humano em vez de inventar.
--
-- Tudo com RLS só admin. O webhook do WhatsApp grava com service_role.
-- Idempotente.
-- ═══════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS manuais_imovel (
  imovel_id             UUID PRIMARY KEY REFERENCES imoveis(id) ON DELETE CASCADE,
  endereco              TEXT,
  como_chegar           TEXT,
  wifi_rede             TEXT,
  wifi_senha            TEXT,
  acesso_tipo           TEXT CHECK (acesso_tipo IN ('fechadura_senha', 'chave_portaria', 'cofre_chave', 'recepcao', 'outro')),
  acesso_instrucoes     TEXT,
  portaria              TEXT,
  garagem               TEXT,
  checkin_hora          TEXT NOT NULL DEFAULT '15:00',
  checkout_hora         TEXT NOT NULL DEFAULT '11:00',
  regras_condominio     TEXT,
  regras_casa           TEXT,
  lixo                  TEXT,
  aparelhos             JSONB NOT NULL DEFAULT '[]'::jsonb, -- [{nome, instrucoes}]
  enxoval_amenidades    TEXT,
  dicas_regiao          TEXT,
  emergencia            TEXT,                                -- contatos e procedimento
  observacoes           TEXT,
  fotos                 JSONB NOT NULL DEFAULT '[]'::jsonb, -- [{url, legenda}]
  atualizado_em         TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_por        UUID
);

CREATE TABLE IF NOT EXISTS conversas (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  canal               TEXT NOT NULL CHECK (canal IN ('whatsapp', 'airbnb', 'booking')),
  contato             TEXT NOT NULL,          -- telefone (WhatsApp) ou id do fio na OTA
  hospede_id          UUID REFERENCES hospedes(id) ON DELETE SET NULL,
  reserva_id          UUID REFERENCES reservas(id) ON DELETE SET NULL,
  imovel_id           UUID REFERENCES imoveis(id) ON DELETE SET NULL,
  status              TEXT NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta', 'humano', 'encerrada')),
  ultima_mensagem_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_conversas_contato ON conversas(canal, contato, ultima_mensagem_em DESC);
CREATE INDEX IF NOT EXISTS idx_conversas_reserva ON conversas(reserva_id);

CREATE TABLE IF NOT EXISTS mensagens (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversa_id     UUID REFERENCES conversas(id) ON DELETE CASCADE,
  reserva_id      UUID REFERENCES reservas(id) ON DELETE CASCADE,
  direcao         TEXT NOT NULL CHECK (direcao IN ('entrada', 'saida')),
  autor           TEXT NOT NULL CHECK (autor IN ('hospede', 'agente', 'humano', 'sistema')),
  texto           TEXT NOT NULL,
  status          TEXT NOT NULL CHECK (status IN (
                    'recebida', 'rascunho', 'aprovada', 'enviada', 'envio_simulado', 'falhou', 'descartada')),
  etapa           TEXT,                       -- mensagens programadas: 'confirmacao', 'tres_dias_antes'...
  agendada_para   TIMESTAMPTZ,
  enviada_em      TIMESTAMPTZ,
  id_externo      TEXT,
  erro            TEXT,
  criado_em       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_mensagens_conversa ON mensagens(conversa_id, criado_em);
-- Webhook pode chegar duas vezes: a mesma mensagem externa entra uma vez só.
CREATE UNIQUE INDEX IF NOT EXISTS idx_mensagens_id_externo
  ON mensagens(direcao, id_externo) WHERE id_externo IS NOT NULL;
-- Uma mensagem programada por etapa por reserva.
CREATE UNIQUE INDEX IF NOT EXISTS idx_mensagens_etapa
  ON mensagens(reserva_id, etapa) WHERE etapa IS NOT NULL;

SELECT public.aplicar_rls_somente_admin(t)
  FROM unnest(ARRAY['manuais_imovel', 'conversas', 'mensagens']) AS t;
