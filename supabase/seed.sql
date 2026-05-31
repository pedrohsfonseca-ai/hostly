-- ============================================================
-- HOSTLY — Seed Data (desenvolvimento)
-- Execute no SQL Editor do Supabase após rodar schema.sql
--
-- ATENÇÃO: As senhas são placeholders bcrypt.
-- Gerar hashes reais com: node scripts/gen-hashes.mjs
-- Ver Fase 5 do plano de implementação.
-- Nunca commitar este ficheiro com senhas ou emails reais.
-- ============================================================

-- ─── Admins ─────────────────────────────────────────────────
-- Senhas de demo (bcrypt cost 12): admin123 / prop1123 / prop2123
INSERT INTO admins (nome, email, senha) VALUES
  ('Admin Hostly', 'admin@hostly.local', '$2b$12$PweJk6Gfe6K9lW6YkrIljOrOa5eelEnZyjtjm9nU/qVZF9t1SWwe2')
ON CONFLICT DO NOTHING;

-- ─── Proprietários ──────────────────────────────────────────
INSERT INTO proprietarios (id, nome, email, telefone, taxa_gestora, conta_bancaria, senha) VALUES
  ('a1b2c3d4-0000-0000-0000-000000000001', 'Proprietário Demo 1', 'prop1@hostly.local', '+351 900 000 001', 20, 'PT50 0000 0000 0000 0000 0000 0', '$2b$12$GNWWZx60JiZCKIg.Gtxxv.B/tdXmSM5bEdnJ53CmbA1A.iOFnsBFa'),
  ('a1b2c3d4-0000-0000-0000-000000000002', 'Proprietário Demo 2', 'prop2@hostly.local', '+351 900 000 002', 18, 'PT50 0000 0000 0000 0000 0000 1', '$2b$12$q23TEck089yCtMNkOysJyugXhtvXUGN4uEyZY6fjwqXorEO1gQPkK')
ON CONFLICT DO NOTHING;

-- ─── Imóveis ────────────────────────────────────────────────
INSERT INTO imoveis (id, nome, cidade, bairro, proprietario_id, status, plataforma, diaria, avaliacao, foto) VALUES
  ('b1b2c3d4-0000-0000-0000-000000000001', 'Apartamento Bairro Alto',  'Lisboa',  'Bairro Alto',   'a1b2c3d4-0000-0000-0000-000000000001', 'ocupado',    'Airbnb',  120, 4.92, 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=400'),
  ('b1b2c3d4-0000-0000-0000-000000000002', 'Studio Príncipe Real',     'Lisboa',  'Príncipe Real', 'a1b2c3d4-0000-0000-0000-000000000001', 'disponivel', 'Booking', 95,  4.78, 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=400'),
  ('b1b2c3d4-0000-0000-0000-000000000003', 'Loft Mouraria',            'Lisboa',  'Mouraria',      'a1b2c3d4-0000-0000-0000-000000000002', 'limpeza',    'Airbnb',  110, 4.85, 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=400')
ON CONFLICT DO NOTHING;

-- ─── Reservas ───────────────────────────────────────────────
INSERT INTO reservas (id, imovel_id, hospede, checkin, checkout, valor, plataforma, status, pagamento, avaliacao) VALUES
  -- Passadas (jan/fev 2026)
  ('c1000000-0000-0000-0000-000000000001', 'b1b2c3d4-0000-0000-0000-000000000001', 'Sophie Müller',     '2026-01-05', '2026-01-10', 600,  'Airbnb',  'concluida',    'recebido', 5.0),
  ('c1000000-0000-0000-0000-000000000002', 'b1b2c3d4-0000-0000-0000-000000000002', 'James Thompson',    '2026-01-12', '2026-01-16', 380,  'Booking', 'concluida',    'recebido', 4.5),
  ('c1000000-0000-0000-0000-000000000003', 'b1b2c3d4-0000-0000-0000-000000000003', 'Lucia Fernandez',   '2026-01-18', '2026-01-25', 770,  'Airbnb',  'concluida',    'recebido', 4.8),
  ('c1000000-0000-0000-0000-000000000004', 'b1b2c3d4-0000-0000-0000-000000000001', 'Amelia Carter',     '2026-02-02', '2026-02-08', 720,  'Airbnb',  'concluida',    'recebido', 4.9),
  ('c1000000-0000-0000-0000-000000000005', 'b1b2c3d4-0000-0000-0000-000000000002', 'Marco Rossi',       '2026-02-14', '2026-02-18', 380,  'Booking', 'concluida',    'recebido', 4.0),
  ('c1000000-0000-0000-0000-000000000006', 'b1b2c3d4-0000-0000-0000-000000000003', 'Hana Nakamura',     '2026-02-20', '2026-02-27', 770,  'Airbnb',  'concluida',    'recebido', 5.0),
  -- Março 2026
  ('c1000000-0000-0000-0000-000000000007', 'b1b2c3d4-0000-0000-0000-000000000001', 'Oliver Bennett',    '2026-03-03', '2026-03-09', 720,  'Airbnb',  'concluida',    'recebido', 4.7),
  ('c1000000-0000-0000-0000-000000000008', 'b1b2c3d4-0000-0000-0000-000000000002', 'Clara Dubois',      '2026-03-10', '2026-03-14', 380,  'Booking', 'concluida',    'recebido', 4.5),
  ('c1000000-0000-0000-0000-000000000009', 'b1b2c3d4-0000-0000-0000-000000000003', 'Erik Svensson',     '2026-03-15', '2026-03-22', 770,  'Airbnb',  'concluida',    'recebido', 4.6),
  -- Abril 2026 (mês atual)
  ('c1000000-0000-0000-0000-000000000010', 'b1b2c3d4-0000-0000-0000-000000000001', 'Isabelle Moreau',   '2026-04-07', '2026-04-14', 840,  'Airbnb',  'em_andamento', 'recebido', NULL),
  ('c1000000-0000-0000-0000-000000000011', 'b1b2c3d4-0000-0000-0000-000000000003', 'Raj Patel',         '2026-04-01', '2026-04-09', 880,  'Airbnb',  'concluida',    'recebido', 4.9),
  -- Futuras
  ('c1000000-0000-0000-0000-000000000012', 'b1b2c3d4-0000-0000-0000-000000000001', 'Tom Fischer',       '2026-04-18', '2026-04-23', 600,  'Airbnb',  'confirmada',   'pendente', NULL),
  ('c1000000-0000-0000-0000-000000000013', 'b1b2c3d4-0000-0000-0000-000000000002', 'Anna Kowalski',     '2026-04-20', '2026-04-25', 475,  'Booking', 'confirmada',   'pendente', NULL),
  ('c1000000-0000-0000-0000-000000000014', 'b1b2c3d4-0000-0000-0000-000000000003', 'Chen Wei',          '2026-04-28', '2026-05-05', 770,  'Airbnb',  'confirmada',   'pendente', NULL),
  ('c1000000-0000-0000-0000-000000000015', 'b1b2c3d4-0000-0000-0000-000000000001', 'Fatima Al-Hassan',  '2026-05-02', '2026-05-09', 840,  'Direto',  'confirmada',   'pendente', NULL)
ON CONFLICT DO NOTHING;

-- ─── Despesas ───────────────────────────────────────────────
INSERT INTO despesas (imovel_id, categoria, descricao, valor, data) VALUES
  -- Fevereiro
  ('b1b2c3d4-0000-0000-0000-000000000001', 'condominio',      'Condomínio fev/26',           180,  '2026-02-05'),
  ('b1b2c3d4-0000-0000-0000-000000000002', 'condominio',      'Condomínio fev/26',           120,  '2026-02-05'),
  ('b1b2c3d4-0000-0000-0000-000000000003', 'condominio',      'Condomínio fev/26',           150,  '2026-02-05'),
  ('b1b2c3d4-0000-0000-0000-000000000001', 'internet',        'MEO Internet fev/26',          35,  '2026-02-10'),
  ('b1b2c3d4-0000-0000-0000-000000000001', 'taxa_plataforma', 'Taxa Airbnb fev/26',           72,  '2026-02-28'),
  -- Março
  ('b1b2c3d4-0000-0000-0000-000000000001', 'condominio',      'Condomínio mar/26',           180,  '2026-03-05'),
  ('b1b2c3d4-0000-0000-0000-000000000002', 'condominio',      'Condomínio mar/26',           120,  '2026-03-05'),
  ('b1b2c3d4-0000-0000-0000-000000000003', 'condominio',      'Condomínio mar/26',           150,  '2026-03-05'),
  ('b1b2c3d4-0000-0000-0000-000000000002', 'internet',        'NOS Internet mar/26',          30,  '2026-03-10'),
  ('b1b2c3d4-0000-0000-0000-000000000003', 'manutencao',      'Troca torneira cozinha',       85,  '2026-03-18'),
  ('b1b2c3d4-0000-0000-0000-000000000001', 'taxa_plataforma', 'Taxa Airbnb mar/26',           96,  '2026-03-31'),
  ('b1b2c3d4-0000-0000-0000-000000000003', 'taxa_plataforma', 'Taxa Airbnb mar/26',           77,  '2026-03-31'),
  -- Abril
  ('b1b2c3d4-0000-0000-0000-000000000001', 'condominio',      'Condomínio abr/26',           180,  '2026-04-05'),
  ('b1b2c3d4-0000-0000-0000-000000000002', 'condominio',      'Condomínio abr/26',           120,  '2026-04-05'),
  ('b1b2c3d4-0000-0000-0000-000000000003', 'condominio',      'Condomínio abr/26',           150,  '2026-04-05'),
  ('b1b2c3d4-0000-0000-0000-000000000001', 'limpeza',         'Limpeza pós check-out',        60,  '2026-04-07'),
  ('b1b2c3d4-0000-0000-0000-000000000003', 'limpeza',         'Limpeza fundo de temporada',   90,  '2026-04-09'),
  ('b1b2c3d4-0000-0000-0000-000000000002', 'outros',          'Reposição amenities',          45,  '2026-04-10')
ON CONFLICT DO NOTHING;

-- ─── Tarefas ────────────────────────────────────────────────
INSERT INTO tarefas (imovel_id, reserva_id, nome, categoria, responsavel, data, status) VALUES
  -- Hoje / esta semana
  ('b1b2c3d4-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000010', 'Check-in Isabelle Moreau',         'gestao',     'Pedro',   '2026-04-07', 'feita'),
  ('b1b2c3d4-0000-0000-0000-000000000003', 'c1000000-0000-0000-0000-000000000011', 'Limpeza pós Raj Patel',            'limpeza',    'Ana',     '2026-04-09', 'feita'),
  ('b1b2c3d4-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000010', 'Check-out Isabelle Moreau',        'gestao',     'Pedro',   '2026-04-14', 'pendente'),
  ('b1b2c3d4-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000010', 'Limpeza Apto Bairro Alto',         'limpeza',    'Ana',     '2026-04-14', 'pendente'),
  ('b1b2c3d4-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000013', 'Preparar Studio para Anna',        'limpeza',    'Ana',     '2026-04-19', 'pendente'),
  ('b1b2c3d4-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000013', 'Check-in Anna Kowalski',           'gestao',     'Pedro',   '2026-04-20', 'pendente'),
  ('b1b2c3d4-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000012', 'Check-in Tom Fischer',             'gestao',     'Pedro',   '2026-04-18', 'pendente'),
  ('b1b2c3d4-0000-0000-0000-000000000003', NULL,                                   'Revisão ar condicionado',          'manutencao', 'Carlos',  '2026-04-12', 'pendente'),
  ('b1b2c3d4-0000-0000-0000-000000000002', NULL,                                   'Repor toalhas e roupas cama',      'gestao',     'Ana',     '2026-04-11', 'pendente')
ON CONFLICT DO NOTHING;

-- ─── Manutenções ────────────────────────────────────────────
INSERT INTO manutencoes (imovel_id, titulo, descricao, criticidade, status, responsavel, data_abertura, data_prevista) VALUES
  ('b1b2c3d4-0000-0000-0000-000000000003', 'Ar condicionado não arrefece',  'Unidade do quarto não arrefece abaixo dos 24°C. Hóspede reportou.', 'urgente',    'em_andamento', 'Carlos',  '2026-04-08', '2026-04-12'),
  ('b1b2c3d4-0000-0000-0000-000000000001', 'Torneira banheiro a pingar',    'Torneira da banheira pinga lentamente. Não urgente.',               'baixa',      'aberta',       'Carlos',  '2026-04-05', '2026-04-20'),
  ('b1b2c3d4-0000-0000-0000-000000000002', 'Pintura sala desgastada',       'Parede principal com marcas e descascado em dois pontos.',          'programada', 'aberta',       'Pedro',   '2026-03-28', '2026-05-10')
ON CONFLICT DO NOTHING;

-- ─── Repasses Mensais ────────────────────────────────────────
INSERT INTO repasses_mensais (mes, imovel_id, receita_bruta, despesas_imovel, despesas_fixas, taxa_gestora_valor, repasse, noites_ocupadas, adr, ocupacao, repasse_status) VALUES
  -- Janeiro
  ('2026-01', 'b1b2c3d4-0000-0000-0000-000000000001', 600,  0,   215, 120,  265, 5,  120, 16, 'pago'),
  ('2026-01', 'b1b2c3d4-0000-0000-0000-000000000002', 380,  0,   150,  68,  162, 4,   95, 13, 'pago'),
  ('2026-01', 'b1b2c3d4-0000-0000-0000-000000000003', 770,  0,   150, 154,  466, 7,  110, 23, 'pago'),
  -- Fevereiro
  ('2026-02', 'b1b2c3d4-0000-0000-0000-000000000001', 720,  72,  215, 144,  289, 6,  120, 21, 'pago'),
  ('2026-02', 'b1b2c3d4-0000-0000-0000-000000000002', 380,  0,   150,  68,  162, 4,   95, 14, 'pago'),
  ('2026-02', 'b1b2c3d4-0000-0000-0000-000000000003', 770,  0,   150, 154,  466, 7,  110, 25, 'pago'),
  -- Março
  ('2026-03', 'b1b2c3d4-0000-0000-0000-000000000001', 720,  96,  215, 144,  265, 6,  120, 19, 'pago'),
  ('2026-03', 'b1b2c3d4-0000-0000-0000-000000000002', 380,  30,  150,  68,  132, 4,   95, 13, 'pago'),
  ('2026-03', 'b1b2c3d4-0000-0000-0000-000000000003', 770,  162, 150, 154,  304, 7,  110, 23, 'pago'),
  -- Abril (pendente — mês actual)
  ('2026-04', 'b1b2c3d4-0000-0000-0000-000000000001', 840,  60,  215, 168,  397, 7,  120, 23, 'pendente'),
  ('2026-04', 'b1b2c3d4-0000-0000-0000-000000000003', 880,  90,  150, 176,  464, 8,  110, 27, 'pendente')
ON CONFLICT DO NOTHING;
