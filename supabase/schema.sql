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
  valor NUMERIC(10,2),
  plataforma TEXT CHECK (plataforma IN ('Airbnb', 'Booking', 'Direto')),
  status TEXT CHECK (status IN ('confirmada', 'em_andamento', 'pendente', 'cancelada', 'concluida')) DEFAULT 'confirmada',
  pagamento TEXT CHECK (pagamento IN ('recebido', 'pendente', 'atrasado')) DEFAULT 'pendente',
  avaliacao NUMERIC(2,1),
  created_at TIMESTAMPTZ DEFAULT now()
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
