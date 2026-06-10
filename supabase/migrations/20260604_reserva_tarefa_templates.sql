-- Templates de tarefas automáticas por reserva
-- Cada linha representa uma tarefa criada automaticamente em toda nova reserva.

CREATE TABLE IF NOT EXISTS reserva_tarefa_templates (
  id          UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  nome        TEXT    NOT NULL,
  gatilho     TEXT    NOT NULL CHECK (gatilho IN (
                'confirmacao',
                '1d_antes_checkin',
                'dia_checkin',
                '1d_antes_checkout',
                'dia_checkout'
              )),
  categoria   TEXT    NOT NULL CHECK (categoria IN ('gestao','limpeza','manutencao')),
  responsavel TEXT    NOT NULL DEFAULT '',
  ativo       BOOLEAN NOT NULL DEFAULT true,
  ordem       INT     NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Seed: templates padrão (não duplica se já existirem)
INSERT INTO reserva_tarefa_templates (nome, gatilho, categoria, responsavel, ativo, ordem)
SELECT * FROM (VALUES
  ('Enviar mensagem de boas-vindas',        'confirmacao',         'gestao',     '', true,  1),
  ('Agendar limpeza pré check-in',          '1d_antes_checkin',    'limpeza',    '', true,  2),
  ('Verificar suprimentos do apartamento',  '1d_antes_checkin',    'limpeza',    '', true,  3),
  ('Liberar senha da porta',                'dia_checkin',         'gestao',     '', true,  4),
  ('Confirmar chegada com hóspede',         'dia_checkin',         'gestao',     '', true,  5),
  ('Agendar limpeza pós checkout',          '1d_antes_checkout',   'limpeza',    '', true,  6),
  ('Bloquear acesso da porta',              'dia_checkout',        'gestao',     '', true,  7),
  ('Vistoria pós checkout',                 'dia_checkout',        'manutencao', '', false, 8)
) AS v(nome, gatilho, categoria, responsavel, ativo, ordem)
WHERE NOT EXISTS (SELECT 1 FROM reserva_tarefa_templates LIMIT 1);
