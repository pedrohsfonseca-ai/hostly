-- ─────────────────────────────────────────────────────────────
-- Analytics Enrichment Migration
-- Adiciona campos necessários para inteligência de dados avançada:
-- lead time, RevPAR real, segmentação geográfica, ADR limpo,
-- análise de cancelamentos e benchmarking de metas.
-- ─────────────────────────────────────────────────────────────


-- ══════════════════════════════════════════════════════════════
-- RESERVAS — campos analíticos
-- ══════════════════════════════════════════════════════════════

-- Data em que o hóspede reservou (≠ created_at que é quando entrou no sistema).
-- Fundamental para lead time = checkin - data_reserva.
-- Para reservas iCal: preencher manualmente ou via API futura.
-- Para reservas manuais: o app passa a data atual na criação.
ALTER TABLE reservas
  ADD COLUMN IF NOT EXISTS data_reserva DATE;

-- Tarifa de limpeza separada do valor total.
-- ADR limpo = (valor - tarifa_limpeza) / noites.
-- Sem isso o ADR fica inflado — limpeza não é receita de diária.
ALTER TABLE reservas
  ADD COLUMN IF NOT EXISTS tarifa_limpeza NUMERIC(10,2);

-- País de origem do hóspede.
-- Permite mapear mercados emissores por cidade/imóvel.
-- Código ISO-3166 de 2 letras (ex: 'BR', 'US', 'AR').
ALTER TABLE reservas
  ADD COLUMN IF NOT EXISTS origem_pais CHAR(2);

-- Motivo do cancelamento (preenchido quando status = 'cancelada').
-- Valores livres para não restringir agora; normalizar depois se necessário.
ALTER TABLE reservas
  ADD COLUMN IF NOT EXISTS cancelamento_motivo TEXT;

-- Data do cancelamento.
-- Permite calcular: taxa de cancelamento por período, antecedência do cancelamento,
-- impacto em receita por janela de tempo.
ALTER TABLE reservas
  ADD COLUMN IF NOT EXISTS data_cancelamento DATE;

-- Constraint: data_cancelamento só faz sentido se status = 'cancelada'
-- (deixamos como guideline, sem enforce para não quebrar registos antigos)


-- ══════════════════════════════════════════════════════════════
-- IMÓVEIS — campos de classificação e benchmarking
-- ══════════════════════════════════════════════════════════════

-- Tipo do imóvel — fundamental para comparar métricas entre peers corretos.
-- Um estúdio e um apartamento de 3 quartos não deveriam ter o mesmo RevPAR benchmark.
ALTER TABLE imoveis
  ADD COLUMN IF NOT EXISTS tipo_imovel TEXT
    CHECK (tipo_imovel IN ('estudio','apartamento','casa','kitnet','loft','cobertura','quarto'));

-- Número de quartos (bedrooms).
-- RevPAR por quarto = receita / (quartos × noites disponíveis).
ALTER TABLE imoveis
  ADD COLUMN IF NOT EXISTS num_quartos SMALLINT CHECK (num_quartos >= 0);

-- Número de banheiros.
-- Correlaciona com ADR — banheiro privativo é premium.
ALTER TABLE imoveis
  ADD COLUMN IF NOT EXISTS num_banheiros SMALLINT CHECK (num_banheiros >= 0);

-- Capacidade máxima de hóspedes.
-- Permite calcular RevPAR por hóspede = receita / (capacidade × noites disponíveis).
-- E detectar sub/sobre-precificação por ocupação de quartos.
ALTER TABLE imoveis
  ADD COLUMN IF NOT EXISTS capacidade_max SMALLINT CHECK (capacidade_max > 0);

-- Área do imóvel em m².
-- Permite calcular receita por m² — métrica usada em mercados maduros.
ALTER TABLE imoveis
  ADD COLUMN IF NOT EXISTS area_m2 NUMERIC(7,2);

-- Estado / UF do imóvel.
-- Cria hierarquia geográfica: estado → cidade → bairro.
-- Permite análise regional sem depender só de cidade (nomes inconsistentes).
ALTER TABLE imoveis
  ADD COLUMN IF NOT EXISTS estado CHAR(2); -- ex: 'PB', 'SP', 'RJ'

-- Data de entrada do imóvel no portfólio.
-- Imóveis novos têm curvas de rampa-up — misturar com maduros distorce médias.
-- Permite calcular: tempo no portfólio, maturidade do imóvel.
ALTER TABLE imoveis
  ADD COLUMN IF NOT EXISTS data_entrada DATE;

-- Meta de ocupação mensal (%) definida para o imóvel.
-- Permite relatório "real vs. meta" por imóvel, cidade, proprietário.
ALTER TABLE imoveis
  ADD COLUMN IF NOT EXISTS meta_ocupacao NUMERIC(5,2)
    CHECK (meta_ocupacao BETWEEN 0 AND 100);

-- Meta de ADR (R$/noite) definida para o imóvel.
ALTER TABLE imoveis
  ADD COLUMN IF NOT EXISTS meta_adr NUMERIC(10,2);


-- ══════════════════════════════════════════════════════════════
-- REPASSES MENSAIS — métricas analíticas adicionais
-- ══════════════════════════════════════════════════════════════

-- Total de noites disponíveis no mês (dias do mês - bloqueios).
-- Denominador correto para ocupação: noites_ocupadas / noites_disponiveis.
-- Sem isso a ocupação está a dividir pelo errado.
ALTER TABLE repasses_mensais
  ADD COLUMN IF NOT EXISTS noites_disponiveis INTEGER;

-- RevPAR do mês = receita_bruta / noites_disponiveis.
-- Métrica principal da hotelaria — mais completa que ADR pois penaliza vazio.
ALTER TABLE repasses_mensais
  ADD COLUMN IF NOT EXISTS revpar NUMERIC(10,2);

-- Número de reservas no mês.
-- Permite calcular: estadia média, frequência de turnover, ritmo de reservas.
ALTER TABLE repasses_mensais
  ADD COLUMN IF NOT EXISTS reservas_count INTEGER;

-- Lead time médio das reservas do mês (em dias).
-- Fundamental para precificação dinâmica: short lead time → potencial de preço maior.
ALTER TABLE repasses_mensais
  ADD COLUMN IF NOT EXISTS lead_time_medio NUMERIC(6,1);

-- ADR por plataforma — permite comparar se Airbnb vs Booking vs Direto performam igual.
ALTER TABLE repasses_mensais
  ADD COLUMN IF NOT EXISTS adr_airbnb  NUMERIC(10,2);
ALTER TABLE repasses_mensais
  ADD COLUMN IF NOT EXISTS adr_booking NUMERIC(10,2);
ALTER TABLE repasses_mensais
  ADD COLUMN IF NOT EXISTS adr_direto  NUMERIC(10,2);

-- Receita líquida = receita_bruta - comissões das plataformas.
-- Diferente de repasse (que desconta taxa da gestora também).
ALTER TABLE repasses_mensais
  ADD COLUMN IF NOT EXISTS receita_liquida NUMERIC(10,2);


-- ══════════════════════════════════════════════════════════════
-- ÍNDICES PARA QUERIES ANALÍTICAS
-- ══════════════════════════════════════════════════════════════

-- Lead time: filtrar por data de reserva + checkin
CREATE INDEX IF NOT EXISTS idx_reservas_data_reserva
  ON reservas(data_reserva)
  WHERE data_reserva IS NOT NULL;

-- Análise por plataforma × período
CREATE INDEX IF NOT EXISTS idx_reservas_plataforma_checkin
  ON reservas(plataforma, checkin);

-- Cancelamentos: filtrar reservas canceladas por data
CREATE INDEX IF NOT EXISTS idx_reservas_canceladas
  ON reservas(data_cancelamento)
  WHERE status = 'cancelada';

-- Segmentação geográfica: estado → cidade
CREATE INDEX IF NOT EXISTS idx_imoveis_estado_cidade
  ON imoveis(estado, cidade);

-- RevPAR por cidade + mês (join imoveis × repasses_mensais)
CREATE INDEX IF NOT EXISTS idx_repasses_imovel_mes
  ON repasses_mensais(imovel_id, mes);


-- ══════════════════════════════════════════════════════════════
-- VIEWS ANALÍTICAS (prontas para usar no futuro)
-- ══════════════════════════════════════════════════════════════

-- Vista: métricas principais por imóvel + mês
-- Junta imóvel + proprietário + repasse numa query só.
CREATE OR REPLACE VIEW v_performance_imovel WITH (security_invoker = on) AS
SELECT
  r.mes,
  i.id                                        AS imovel_id,
  i.nome                                      AS imovel_nome,
  i.cidade,
  i.estado,
  i.bairro,
  i.tipo_imovel,
  i.num_quartos,
  i.capacidade_max,
  p.nome                                      AS proprietario_nome,
  r.receita_bruta,
  r.receita_liquida,
  r.despesas_imovel,
  r.taxa_gestora_valor,
  r.repasse,
  r.noites_ocupadas,
  r.noites_disponiveis,
  r.adr,
  r.revpar,
  r.ocupacao,
  r.reservas_count,
  r.lead_time_medio,
  r.adr_airbnb,
  r.adr_booking,
  r.adr_direto,
  -- Ocupação calculada na hora se noites_disponiveis preenchido
  CASE
    WHEN r.noites_disponiveis > 0
    THEN ROUND((r.noites_ocupadas::NUMERIC / r.noites_disponiveis) * 100, 2)
    ELSE r.ocupacao
  END                                         AS ocupacao_real,
  -- RevPAR calculado na hora
  CASE
    WHEN r.noites_disponiveis > 0
    THEN ROUND(r.receita_bruta / r.noites_disponiveis, 2)
    ELSE r.revpar
  END                                         AS revpar_calc,
  -- Gap vs metas
  r.ocupacao - i.meta_ocupacao               AS gap_ocupacao,
  r.adr      - i.meta_adr                    AS gap_adr
FROM repasses_mensais r
JOIN imoveis       i ON i.id = r.imovel_id
LEFT JOIN proprietarios p ON p.id = i.proprietario_id;

-- Vista: lead time por reserva (quanto tempo antes o hóspede reservou)
CREATE OR REPLACE VIEW v_lead_time WITH (security_invoker = on) AS
SELECT
  rv.id,
  rv.imovel_id,
  i.nome                                      AS imovel_nome,
  i.cidade,
  i.estado,
  rv.plataforma,
  rv.checkin,
  rv.data_reserva,
  rv.valor,
  rv.tarifa_limpeza,
  rv.valor - COALESCE(rv.tarifa_limpeza, 0)  AS valor_diarias,
  (rv.checkin - COALESCE(rv.data_reserva, rv.created_at::DATE)) AS lead_time_dias,
  (rv.checkout - rv.checkin)                  AS noites,
  ROUND(
    (rv.valor - COALESCE(rv.tarifa_limpeza, 0))
    / NULLIF((rv.checkout - rv.checkin), 0),
  2)                                          AS adr_limpo
FROM reservas rv
JOIN imoveis i ON i.id = rv.imovel_id
WHERE rv.tipo IS DISTINCT FROM 'bloqueio'
  AND rv.status != 'cancelada';

-- Vista: RevPAR por cidade + mês (agrega todos os imóveis da cidade)
CREATE OR REPLACE VIEW v_revpar_cidade WITH (security_invoker = on) AS
SELECT
  r.mes,
  i.cidade,
  i.estado,
  COUNT(DISTINCT i.id)                        AS total_imoveis,
  SUM(r.receita_bruta)                        AS receita_total,
  SUM(r.noites_ocupadas)                      AS noites_ocupadas_total,
  SUM(r.noites_disponiveis)                   AS noites_disponiveis_total,
  ROUND(AVG(r.adr), 2)                        AS adr_medio,
  ROUND(
    SUM(r.receita_bruta)
    / NULLIF(SUM(r.noites_disponiveis), 0),
  2)                                          AS revpar_cidade,
  ROUND(
    SUM(r.noites_ocupadas)::NUMERIC
    / NULLIF(SUM(r.noites_disponiveis), 0) * 100,
  2)                                          AS ocupacao_cidade
FROM repasses_mensais r
JOIN imoveis i ON i.id = r.imovel_id
GROUP BY r.mes, i.cidade, i.estado;

-- Vista: taxa de cancelamento por imóvel + mês
CREATE OR REPLACE VIEW v_cancelamentos WITH (security_invoker = on) AS
SELECT
  DATE_TRUNC('month', rv.checkin)::DATE       AS mes_checkin,
  rv.imovel_id,
  i.nome                                      AS imovel_nome,
  i.cidade,
  rv.plataforma,
  COUNT(*)                                    AS total_reservas,
  COUNT(*) FILTER (WHERE rv.status = 'cancelada') AS canceladas,
  ROUND(
    COUNT(*) FILTER (WHERE rv.status = 'cancelada')::NUMERIC
    / NULLIF(COUNT(*), 0) * 100,
  2)                                          AS taxa_cancelamento,
  AVG(data_cancelamento - data_reserva)       AS antecedencia_media_cancelamento
FROM reservas rv
JOIN imoveis i ON i.id = rv.imovel_id
WHERE rv.tipo IS DISTINCT FROM 'bloqueio'
GROUP BY DATE_TRUNC('month', rv.checkin), rv.imovel_id, i.nome, i.cidade, rv.plataforma;
