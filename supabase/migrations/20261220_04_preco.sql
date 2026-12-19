-- ════════════════════════════════════════════════════════════════
-- Módulo 4: tracker de mercado (Apify) + motor de preço
--
--   • watch_concorrentes ganha prédio, bairro e quartos (para receita por
--     prédio e para filtrar o comp set por tipologia)
--   • mercado_coletas ...... série histórica: uma linha por anúncio, por dia
--                            de coleta, por data futura (preço e disponibilidade)
--   • regras_preco_imovel .. piso, teto e prêmio por imóvel (o piso nunca é quebrado)
--   • tarifas_imovel ....... tarifa vigente por data (o que foi aprovado/lançado)
--   • propostas_tarifa ..... cada linha que o motor propôs, agrupada por lote
--
-- Pré-requisito: 20261220_01_base_unica.sql (função aplicar_rls_somente_admin).
-- ════════════════════════════════════════════════════════════════

ALTER TABLE watch_concorrentes
  ADD COLUMN IF NOT EXISTS predio  TEXT,
  ADD COLUMN IF NOT EXISTS bairro  TEXT,
  ADD COLUMN IF NOT EXISTS quartos INTEGER;

CREATE TABLE IF NOT EXISTS mercado_coletas (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  concorrente_id  UUID NOT NULL REFERENCES watch_concorrentes(id) ON DELETE CASCADE,
  imovel_id       UUID NOT NULL REFERENCES imoveis(id) ON DELETE CASCADE,
  coletado_em     DATE NOT NULL,
  data            DATE NOT NULL,
  disponivel      BOOLEAN NOT NULL,
  preco           NUMERIC(10,2),
  UNIQUE (concorrente_id, coletado_em, data)
);
CREATE INDEX IF NOT EXISTS idx_mercado_coletas_imovel_data
  ON mercado_coletas (imovel_id, data, coletado_em DESC);

CREATE TABLE IF NOT EXISTS regras_preco_imovel (
  imovel_id            UUID PRIMARY KEY REFERENCES imoveis(id) ON DELETE CASCADE,
  ativo                BOOLEAN NOT NULL DEFAULT true,
  piso                 NUMERIC(10,2) NOT NULL CHECK (piso > 0),
  teto                 NUMERIC(10,2) NOT NULL,
  tarifa_base          NUMERIC(10,2),
  premio_min           NUMERIC(4,3) NOT NULL DEFAULT 0.10,
  premio_max           NUMERIC(4,3) NOT NULL DEFAULT 0.20,
  dias_longe           INTEGER NOT NULL DEFAULT 30 CHECK (dias_longe > 0),
  desconto_max         NUMERIC(4,3) NOT NULL DEFAULT 0.35,
  minimo_noites        INTEGER NOT NULL DEFAULT 2 CHECK (minimo_noites >= 1),
  minimo_noites_perto  INTEGER NOT NULL DEFAULT 1 CHECK (minimo_noites_perto >= 1),
  atualizado_em        TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT regras_preco_teto_acima_piso CHECK (teto >= piso),
  CONSTRAINT regras_preco_premios CHECK (premio_min >= 0 AND premio_max >= premio_min),
  CONSTRAINT regras_preco_desconto CHECK (desconto_max >= 0 AND desconto_max < 1)
);

CREATE TABLE IF NOT EXISTS tarifas_imovel (
  imovel_id      UUID NOT NULL REFERENCES imoveis(id) ON DELETE CASCADE,
  data           DATE NOT NULL,
  tarifa         NUMERIC(10,2) NOT NULL,
  minimo_noites  INTEGER NOT NULL DEFAULT 1,
  origem         TEXT NOT NULL DEFAULT 'motor' CHECK (origem IN ('motor', 'manual', 'channel_manager')),
  publicada      BOOLEAN NOT NULL DEFAULT false,
  atualizado_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (imovel_id, data)
);

CREATE TABLE IF NOT EXISTS propostas_tarifa (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lote_id           UUID NOT NULL,
  imovel_id         UUID NOT NULL REFERENCES imoveis(id) ON DELETE CASCADE,
  data              DATE NOT NULL,
  tarifa_atual      NUMERIC(10,2),
  tarifa_proposta   NUMERIC(10,2) NOT NULL,
  minimo_noites     INTEGER NOT NULL,
  motivo            TEXT NOT NULL,
  ocupacao_mercado  NUMERIC(5,4),
  referencia        NUMERIC(10,2),
  percentil         NUMERIC(5,2),
  status            TEXT NOT NULL DEFAULT 'pendente'
                    CHECK (status IN ('pendente', 'expirada', 'rejeitada', 'publicada', 'pronta_manual', 'falhou')),
  criado_em         TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (lote_id, data)
);
CREATE INDEX IF NOT EXISTS idx_propostas_tarifa_lote ON propostas_tarifa (lote_id);

-- Leitura mais recente de cada anúncio para cada noite, com o último preço
-- anunciado (quem fechou some do calendário, mas o histórico guarda o preço).
-- imovel_id entra no DISTINCT ON para o filtro por imóvel descer para o índice.
CREATE OR REPLACE VIEW v_mercado_ultima_leitura WITH (security_invoker = on) AS
SELECT DISTINCT ON (mc.imovel_id, mc.concorrente_id, mc.data)
  mc.imovel_id, mc.concorrente_id, mc.data, mc.coletado_em, mc.disponivel, mc.preco,
  (SELECT p.preco FROM mercado_coletas p
    WHERE p.concorrente_id = mc.concorrente_id AND p.data = mc.data AND p.preco IS NOT NULL
    ORDER BY p.coletado_em DESC LIMIT 1) AS ultimo_preco
FROM mercado_coletas mc
ORDER BY mc.imovel_id, mc.concorrente_id, mc.data, mc.coletado_em DESC;

-- Noites que o comp set vendeu: estavam disponíveis com preço numa coleta e
-- aparecem ocupadas na leitura mais recente. Base da receita por prédio.
CREATE OR REPLACE VIEW v_mercado_noites_vendidas WITH (security_invoker = on) AS
SELECT u.imovel_id, u.concorrente_id, u.data, u.coletado_em AS vista_ocupada_em,
       d.coletado_em AS vista_disponivel_em, d.preco
FROM (
  SELECT DISTINCT ON (imovel_id, concorrente_id, data) imovel_id, concorrente_id, data, coletado_em, disponivel
  FROM mercado_coletas
  ORDER BY imovel_id, concorrente_id, data, coletado_em DESC
) u
JOIN LATERAL (
  SELECT p.preco, p.coletado_em FROM mercado_coletas p
  WHERE p.concorrente_id = u.concorrente_id AND p.data = u.data AND p.disponivel AND p.preco IS NOT NULL
  ORDER BY p.coletado_em DESC LIMIT 1
) d ON d.coletado_em < u.coletado_em
WHERE NOT u.disponivel;

SELECT public.aplicar_rls_somente_admin(t)
  FROM unnest(ARRAY['mercado_coletas', 'regras_preco_imovel', 'tarifas_imovel', 'propostas_tarifa']) AS t;
