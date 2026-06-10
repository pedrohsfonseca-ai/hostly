-- ─────────────────────────────────────────────────────────────
-- Correções da auditoria de código (2026-06-10)
-- 1. Coluna ical_last_sync referenciada pelo ical-sync mas nunca criada
-- 2. RLS nas duas tabelas de templates (únicas sem RLS no schema)
-- 3. security_invoker nas views analíticas
-- 4. Backfill de data_reserva nas reservas iCal existentes
-- ─────────────────────────────────────────────────────────────

-- Coluna usada por /api/imoveis/[id]/ical-sync (update era silenciosamente ignorado)
ALTER TABLE imoveis ADD COLUMN IF NOT EXISTS ical_last_sync TIMESTAMPTZ;

-- RLS nas tabelas de templates, consistente com o resto do schema
ALTER TABLE reserva_tarefa_templates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all reserva_tarefa_templates" ON reserva_tarefa_templates;
CREATE POLICY "allow all reserva_tarefa_templates"
  ON reserva_tarefa_templates FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE proprietario_tarefa_templates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all proprietario_tarefa_templates" ON proprietario_tarefa_templates;
CREATE POLICY "allow all proprietario_tarefa_templates"
  ON proprietario_tarefa_templates FOR ALL USING (true) WITH CHECK (true);

-- Views passam a respeitar as permissões/RLS de quem consulta
-- (por defeito PostgreSQL usa as permissões do criador da view)
ALTER VIEW v_performance_imovel SET (security_invoker = on);
ALTER VIEW v_lead_time          SET (security_invoker = on);
ALTER VIEW v_revpar_cidade      SET (security_invoker = on);
ALTER VIEW v_cancelamentos      SET (security_invoker = on);

-- Backfill aproximado: reservas iCal importadas antes da coluna data_reserva
-- existir ficam com a data em que entraram no sistema
UPDATE reservas SET data_reserva = created_at::date
WHERE data_reserva IS NULL AND ical_uid IS NOT NULL;
