-- ============================================================
-- HOSTLY — Schema Supabase
-- Execute este arquivo no SQL Editor do Supabase:
-- Dashboard → SQL Editor → New Query → cole e execute
-- ============================================================

-- 1. Admins (gestora)
CREATE TABLE IF NOT EXISTS admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  senha TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Proprietários
CREATE TABLE IF NOT EXISTS proprietarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  telefone TEXT,
  taxa_gestora NUMERIC(5,2) NOT NULL DEFAULT 20,
  conta_bancaria TEXT,
  senha TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Imóveis
CREATE TABLE IF NOT EXISTS imoveis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  cidade TEXT NOT NULL,
  bairro TEXT NOT NULL,
  proprietario_id UUID REFERENCES proprietarios(id) ON DELETE SET NULL,
  status TEXT CHECK (status IN ('ocupado', 'disponivel', 'limpeza', 'manutencao')) DEFAULT 'disponivel',
  plataforma TEXT CHECK (plataforma IN ('Airbnb', 'Booking', 'Direto')),
  plataformas TEXT[] DEFAULT '{}',
  diaria NUMERIC(10,2),
  avaliacao NUMERIC(3,2),
  foto TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Reservas
CREATE TABLE IF NOT EXISTS reservas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  imovel_id UUID NOT NULL REFERENCES imoveis(id) ON DELETE CASCADE,
  hospede TEXT NOT NULL,
  checkin DATE NOT NULL,
  checkout DATE NOT NULL,
  valor NUMERIC(10,2) NOT NULL DEFAULT 0,
  plataforma TEXT CHECK (plataforma IN ('Airbnb', 'Booking', 'Direto')),
  status TEXT CHECK (status IN ('confirmada', 'em_andamento', 'pendente', 'cancelada', 'concluida')) DEFAULT 'confirmada',
  pagamento TEXT CHECK (pagamento IN ('recebido', 'pendente', 'atrasado')) DEFAULT 'pendente',
  avaliacao NUMERIC(2,1),
  created_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT chk_checkout_after_checkin CHECK (checkout > checkin)
);

-- 4. Despesas
CREATE TABLE IF NOT EXISTS despesas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  imovel_id UUID NOT NULL REFERENCES imoveis(id) ON DELETE CASCADE,
  categoria TEXT CHECK (categoria IN ('taxa_plataforma','condominio','internet','limpeza','manutencao','outros')) NOT NULL,
  descricao TEXT NOT NULL,
  valor NUMERIC(10,2) NOT NULL,
  data DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Tarefas
CREATE TABLE IF NOT EXISTS tarefas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reserva_id UUID REFERENCES reservas(id) ON DELETE SET NULL,
  imovel_id UUID NOT NULL REFERENCES imoveis(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  categoria TEXT CHECK (categoria IN ('gestao','limpeza','manutencao')),
  responsavel TEXT NOT NULL,
  data DATE NOT NULL,
  status TEXT CHECK (status IN ('pendente', 'feita')) DEFAULT 'pendente',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Manutenções
CREATE TABLE IF NOT EXISTS manutencoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  imovel_id UUID NOT NULL REFERENCES imoveis(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  descricao TEXT,
  criticidade TEXT CHECK (criticidade IN ('urgente', 'programada', 'baixa')) DEFAULT 'baixa',
  status TEXT CHECK (status IN ('aberta', 'em_andamento', 'concluida')) DEFAULT 'aberta',
  responsavel TEXT NOT NULL,
  data_abertura DATE NOT NULL DEFAULT CURRENT_DATE,
  data_prevista DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 7. Repasses mensais
CREATE TABLE IF NOT EXISTS repasses_mensais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mes TEXT NOT NULL,
  imovel_id UUID NOT NULL REFERENCES imoveis(id) ON DELETE CASCADE,
  receita_bruta NUMERIC(10,2),
  despesas_imovel NUMERIC(10,2),
  despesas_fixas NUMERIC(10,2),
  taxa_gestora_valor NUMERIC(10,2),
  repasse NUMERIC(10,2),
  noites_ocupadas INTEGER,
  adr NUMERIC(10,2),
  ocupacao NUMERIC(5,2),
  repasse_status TEXT CHECK (repasse_status IN ('pago', 'pendente', 'atrasado')) DEFAULT 'pendente',
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (mes, imovel_id)
);

-- ─── Índices ────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_imoveis_proprietario ON imoveis(proprietario_id);
CREATE INDEX IF NOT EXISTS idx_reservas_imovel ON reservas(imovel_id, status);
CREATE INDEX IF NOT EXISTS idx_reservas_datas ON reservas(checkin, checkout);
CREATE INDEX IF NOT EXISTS idx_despesas_imovel ON despesas(imovel_id, data);
CREATE INDEX IF NOT EXISTS idx_tarefas_imovel ON tarefas(imovel_id, status, data);
CREATE INDEX IF NOT EXISTS idx_repasses_mes ON repasses_mensais(mes, imovel_id);
CREATE INDEX IF NOT EXISTS idx_manutencoes_imovel ON manutencoes(imovel_id, status);

-- ─── Row Level Security (RLS) ────────────────────────────────
-- Habilita RLS mas permite leitura/escrita com a anon key por enquanto
-- (em produção, adicionar políticas por usuário autenticado)
ALTER TABLE proprietarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE imoveis ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservas ENABLE ROW LEVEL SECURITY;
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE despesas ENABLE ROW LEVEL SECURITY;
ALTER TABLE tarefas ENABLE ROW LEVEL SECURITY;
ALTER TABLE manutencoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE repasses_mensais ENABLE ROW LEVEL SECURITY;

-- Políticas abertas temporárias (acesso total com anon key)
CREATE POLICY "allow all admins" ON admins FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow all proprietarios" ON proprietarios FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow all imoveis" ON imoveis FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow all reservas" ON reservas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow all despesas" ON despesas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow all tarefas" ON tarefas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow all manutencoes" ON manutencoes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow all repasses_mensais" ON repasses_mensais FOR ALL USING (true) WITH CHECK (true);

-- ─── Migrations (para instalações existentes) ────────────────
-- Execute estas linhas se o schema já existia antes desta versão:
CREATE TABLE IF NOT EXISTS admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  senha TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow all admins" ON admins FOR ALL USING (true) WITH CHECK (true);
ALTER TABLE proprietarios ADD COLUMN IF NOT EXISTS senha TEXT;
ALTER TABLE repasses_mensais ADD COLUMN IF NOT EXISTS repasse_status TEXT
  CHECK (repasse_status IN ('pago', 'pendente', 'atrasado')) DEFAULT 'pendente';

-- ─── Migração Airbnb sync (2025-05) ──────────────────────────
-- Permite associar imóveis e reservas vindos da API do Airbnb
ALTER TABLE imoveis  ADD COLUMN IF NOT EXISTS airbnb_listing_id TEXT;
ALTER TABLE reservas ADD COLUMN IF NOT EXISTS airbnb_confirmation_code TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_imoveis_airbnb_listing_id
  ON imoveis(airbnb_listing_id) WHERE airbnb_listing_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_reservas_airbnb_code
  ON reservas(airbnb_confirmation_code) WHERE airbnb_confirmation_code IS NOT NULL;

-- ─── Migração iCal sync (2025-05) ────────────────────────────
-- Permite sincronizar calendário via link iCal (Airbnb/Booking)
ALTER TABLE imoveis  ADD COLUMN IF NOT EXISTS ical_url TEXT;
ALTER TABLE reservas ADD COLUMN IF NOT EXISTS ical_uid TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_reservas_ical_uid
  ON reservas(ical_uid) WHERE ical_uid IS NOT NULL;

-- ─── Modo Watch ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS watch_concorrentes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  imovel_id   UUID NOT NULL REFERENCES imoveis(id) ON DELETE CASCADE,
  listing_id  TEXT NOT NULL,
  plataforma  TEXT NOT NULL CHECK (plataforma IN ('Airbnb', 'Booking')),
  url         TEXT NOT NULL,
  nome        TEXT,
  thumbnail   TEXT,
  ativo       BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (imovel_id, listing_id, plataforma)
);
CREATE INDEX IF NOT EXISTS idx_watch_concorrentes_imovel ON watch_concorrentes(imovel_id, ativo);

CREATE TABLE IF NOT EXISTS watch_snapshots (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  concorrente_id   UUID NOT NULL REFERENCES watch_concorrentes(id) ON DELETE CASCADE,
  imovel_id        UUID NOT NULL REFERENCES imoveis(id) ON DELETE CASCADE,
  scraped_at       DATE NOT NULL DEFAULT CURRENT_DATE,
  adr              NUMERIC(10,2),
  ocupacao         NUMERIC(5,2),
  rating           NUMERIC(3,2),
  review_count     INTEGER,
  noites_ocupadas  INTEGER,
  preco_minimo     NUMERIC(10,2),
  preco_maximo     NUMERIC(10,2),
  raw_payload      JSONB,
  scrape_status    TEXT NOT NULL CHECK (scrape_status IN ('ok','error','partial')) DEFAULT 'ok',
  error_message    TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (concorrente_id, scraped_at)
);
CREATE INDEX IF NOT EXISTS idx_watch_snapshots_imovel_date ON watch_snapshots(imovel_id, scraped_at DESC);

-- Per-day calendar data per competitor (upserted each scrape — always latest)
CREATE TABLE IF NOT EXISTS watch_calendar_days (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  concorrente_id UUID NOT NULL REFERENCES watch_concorrentes(id) ON DELETE CASCADE,
  imovel_id      UUID NOT NULL REFERENCES imoveis(id) ON DELETE CASCADE,
  date           DATE NOT NULL,
  available      BOOLEAN NOT NULL,
  price          NUMERIC(10,2),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (concorrente_id, date)
);
CREATE INDEX IF NOT EXISTS idx_watch_calendar_days_imovel ON watch_calendar_days(imovel_id, date);

ALTER TABLE watch_concorrentes  ENABLE ROW LEVEL SECURITY;
ALTER TABLE watch_snapshots     ENABLE ROW LEVEL SECURITY;
ALTER TABLE watch_calendar_days ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow all watch_concorrentes"  ON watch_concorrentes  FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow all watch_snapshots"     ON watch_snapshots     FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow all watch_calendar_days" ON watch_calendar_days FOR ALL USING (true) WITH CHECK (true);

-- ─── Migração constraints reservas (Fase 3) ──────────────────
-- Executar no Supabase SQL Editor em instalações existentes:
-- UPDATE reservas SET valor = 0 WHERE valor IS NULL;
-- ALTER TABLE reservas ALTER COLUMN valor SET NOT NULL;
-- ALTER TABLE reservas ALTER COLUMN valor SET DEFAULT 0;
-- ALTER TABLE reservas ADD CONSTRAINT chk_checkout_after_checkin CHECK (checkout > checkin);

-- ─── Migração tabela integrations (Fase 6) ───────────────────
-- Tokens OAuth persistentes (substitui armazenamento em process.env)
CREATE TABLE IF NOT EXISTS integrations (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plataforma    TEXT NOT NULL UNIQUE CHECK (plataforma IN ('airbnb', 'booking')),
  access_token  TEXT,
  refresh_token TEXT,
  expires_at    TIMESTAMPTZ,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE integrations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow all integrations" ON integrations FOR ALL USING (true) WITH CHECK (true);
CREATE UNIQUE INDEX IF NOT EXISTS idx_integrations_plataforma ON integrations(plataforma);

-- ─── Tabela documentos ───────────────────────────────────────
-- Centraliza contratos, extratos e documentos importantes por proprietário
-- Requer bucket 'documentos' no Supabase Storage (Dashboard → Storage → New bucket)
CREATE TABLE IF NOT EXISTS documentos (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proprietario_id UUID NOT NULL REFERENCES proprietarios(id) ON DELETE CASCADE,
  imovel_id      UUID REFERENCES imoveis(id) ON DELETE SET NULL,
  nome           TEXT NOT NULL,
  tipo           TEXT CHECK (tipo IN ('contrato', 'comprovante', 'outro')) DEFAULT 'outro',
  arquivo_url    TEXT,
  tamanho_bytes  INTEGER,
  created_at     TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE documentos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow all documentos" ON documentos FOR ALL USING (true) WITH CHECK (true);
CREATE INDEX IF NOT EXISTS idx_documentos_proprietario ON documentos(proprietario_id, created_at DESC);

-- ─── Migração bcrypt passwords (Fase 5) ──────────────────────
-- Gerar hashes com: node -e "require('bcryptjs').hash('NOVA_SENHA', 12).then(console.log)"
-- Depois substituir abaixo e executar no Supabase SQL Editor:
-- UPDATE admins      SET senha = '$2b$12$HASH_AQUI' WHERE email = 'admin@hostly.local';
-- UPDATE proprietarios SET senha = '$2b$12$HASH_AQUI' WHERE email = 'prop1@hostly.local';
-- UPDATE proprietarios SET senha = '$2b$12$HASH_AQUI' WHERE email = 'prop2@hostly.local';

-- ─── Migração valor_imovel (para rentabilidade) ───────────────
-- Permite calcular rentabilidade anual: repasse 12m ÷ valor_imovel × 100
ALTER TABLE imoveis ADD COLUMN IF NOT EXISTS valor_imovel NUMERIC(12,2);
