-- ═══════════════════════════════════════════════════════════════════════
-- Módulo 3: limpeza e campo
--
--   • terceiros ............ diaristas, lavanderia, faz-tudo (pagos por tarefa)
--   • limpezas ............. uma por saída de hóspede, com a janela até a próxima entrada
--   • limpeza_convites ..... convite por WhatsApp; sem resposta em 2h, passa para a próxima
--   • fotos_referencia ..... foto padrão de cada cômodo, base do QA por visão
--   • limpeza_fotos ........ fotos enviadas pela diarista e resultado do QA
--   • pagamentos_terceiros . um registro por limpeza aprovada
--
-- A diarista não tem login: acessa a página da limpeza por um link com token
-- aleatório. As rotas desse link usam service_role e validam o token.
-- RLS só admin em tudo. Idempotente.
-- ═══════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS terceiros (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome                TEXT NOT NULL,
  telefone            TEXT NOT NULL UNIQUE,      -- só dígitos, com DDI
  tipo                TEXT NOT NULL DEFAULT 'diarista' CHECK (tipo IN ('diarista', 'lavanderia', 'faz_tudo', 'vistoria', 'chaveiro')),
  bairros             TEXT[] NOT NULL DEFAULT '{}',
  capacidade_dia      SMALLINT NOT NULL DEFAULT 3 CHECK (capacidade_dia > 0),
  valor_padrao        NUMERIC(10,2),
  dias_indisponiveis  DATE[] NOT NULL DEFAULT '{}',
  ativo               BOOLEAN NOT NULL DEFAULT true,
  observacoes         TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE imoveis ADD COLUMN IF NOT EXISTS valor_limpeza NUMERIC(10,2);

CREATE TABLE IF NOT EXISTS limpezas (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  imovel_id            UUID NOT NULL REFERENCES imoveis(id) ON DELETE CASCADE,
  reserva_saida_id     UUID REFERENCES reservas(id) ON DELETE SET NULL,
  reserva_entrada_id   UUID REFERENCES reservas(id) ON DELETE SET NULL,
  data                 DATE NOT NULL,
  janela_inicio        TIMESTAMPTZ NOT NULL,
  janela_fim           TIMESTAMPTZ NOT NULL,
  status               TEXT NOT NULL DEFAULT 'a_escalar' CHECK (status IN (
                         'a_escalar', 'convidada', 'confirmada', 'em_andamento', 'em_qa',
                         'correcao', 'aprovada', 'cancelada')),
  terceiro_id          UUID REFERENCES terceiros(id) ON DELETE SET NULL,
  valor                NUMERIC(10,2),
  token                TEXT NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  qa_resultado         JSONB,
  qa_motivo            TEXT,
  iniciada_em          TIMESTAMPTZ,
  concluida_em         TIMESTAMPTZ,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT limpeza_janela_valida CHECK (janela_fim > janela_inicio)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_limpezas_reserva_saida
  ON limpezas(reserva_saida_id) WHERE reserva_saida_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_limpezas_data ON limpezas(data, status);

CREATE TABLE IF NOT EXISTS limpeza_convites (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  limpeza_id     UUID NOT NULL REFERENCES limpezas(id) ON DELETE CASCADE,
  terceiro_id    UUID NOT NULL REFERENCES terceiros(id) ON DELETE CASCADE,
  status         TEXT NOT NULL DEFAULT 'proposto' CHECK (status IN ('proposto', 'enviado', 'aceito', 'recusado', 'expirado', 'cancelado')),
  texto          TEXT NOT NULL,
  enviado_em     TIMESTAMPTZ,
  expira_em      TIMESTAMPTZ,
  respondido_em  TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (limpeza_id, terceiro_id)
);
CREATE INDEX IF NOT EXISTS idx_convites_abertos ON limpeza_convites(status, expira_em);

CREATE TABLE IF NOT EXISTS fotos_referencia (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  imovel_id   UUID NOT NULL REFERENCES imoveis(id) ON DELETE CASCADE,
  comodo      TEXT NOT NULL,                -- 'Quarto 1', 'Banheiro social', 'Sala', 'Cozinha'
  descricao   TEXT,                         -- o que precisa aparecer: cama feita, 2 toalhas...
  caminho     TEXT NOT NULL,                -- caminho no bucket 'limpezas'
  ordem       SMALLINT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (imovel_id, comodo)
);

CREATE TABLE IF NOT EXISTS limpeza_fotos (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  limpeza_id  UUID NOT NULL REFERENCES limpezas(id) ON DELETE CASCADE,
  comodo      TEXT NOT NULL,
  caminho     TEXT NOT NULL,
  enviada_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
  qa_ok       BOOLEAN,
  qa_falhas   JSONB NOT NULL DEFAULT '[]'::jsonb,
  qa_em       TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_limpeza_fotos ON limpeza_fotos(limpeza_id, comodo, enviada_em DESC);

CREATE TABLE IF NOT EXISTS pagamentos_terceiros (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  terceiro_id  UUID NOT NULL REFERENCES terceiros(id) ON DELETE RESTRICT,
  limpeza_id   UUID UNIQUE REFERENCES limpezas(id) ON DELETE SET NULL,
  descricao    TEXT NOT NULL,
  valor        NUMERIC(10,2) NOT NULL CHECK (valor >= 0),
  status       TEXT NOT NULL DEFAULT 'a_pagar' CHECK (status IN ('a_pagar', 'pago', 'cancelado')),
  criado_em    TIMESTAMPTZ NOT NULL DEFAULT now(),
  pago_em      TIMESTAMPTZ
);

SELECT public.aplicar_rls_somente_admin(t)
  FROM unnest(ARRAY[
    'terceiros', 'limpezas', 'limpeza_convites', 'fotos_referencia',
    'limpeza_fotos', 'pagamentos_terceiros'
  ]) AS t;

-- ── Bucket privado para as fotos ──────────────────────────────────────
-- Só existe no Supabase (o banco de teste não tem o schema storage).
DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets (id, name, public)
    VALUES ('limpezas', 'limpezas', false)
    ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;

-- Admin lê e escreve no bucket pelo painel (referências e revisão do QA).
-- A diarista envia pelo servidor, com service_role, validando o token.
DO $$
BEGIN
  IF to_regclass('storage.objects') IS NOT NULL THEN
    DROP POLICY IF EXISTS "admin gerencia fotos de limpeza" ON storage.objects;
    CREATE POLICY "admin gerencia fotos de limpeza" ON storage.objects
      FOR ALL TO authenticated
      USING (bucket_id = 'limpezas' AND public.e_admin())
      WITH CHECK (bucket_id = 'limpezas' AND public.e_admin());
  END IF;
END $$;
