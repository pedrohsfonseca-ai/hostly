-- Distingue reservas de hóspedes de bloqueios criados pelo proprietário
ALTER TABLE reservas
  ADD COLUMN IF NOT EXISTS tipo text DEFAULT 'reserva'
    CHECK (tipo IN ('reserva', 'bloqueio'));
