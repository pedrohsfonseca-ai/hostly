-- Tarefas de proprietário (onboarding, gestão ativa)
ALTER TABLE tarefas
  ADD COLUMN IF NOT EXISTS proprietario_id UUID REFERENCES proprietarios(id) ON DELETE SET NULL;

-- imovel_id pode ser nulo para tarefas de proprietário
ALTER TABLE tarefas
  ALTER COLUMN imovel_id DROP NOT NULL;

-- Template de onboarding de proprietários
CREATE TABLE IF NOT EXISTS proprietario_tarefa_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  responsavel TEXT NOT NULL DEFAULT '',
  ativo BOOLEAN NOT NULL DEFAULT true,
  ordem INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Templates padrão
INSERT INTO proprietario_tarefa_templates (nome, responsavel, ordem) VALUES
  ('Redigir e enviar contrato de gestão', '', 1),
  ('Aguardar assinatura do contrato', '', 2),
  ('Visita técnica ao imóvel', '', 3),
  ('Estudo de precificação', '', 4),
  ('Staging e fotografia', '', 5),
  ('Configurar anúncio nas plataformas', '', 6),
  ('Integração com Airbnb/Booking', '', 7),
  ('Aguardar primeira reserva', '', 8)
ON CONFLICT DO NOTHING;
