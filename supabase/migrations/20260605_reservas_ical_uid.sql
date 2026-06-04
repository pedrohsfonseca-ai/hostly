-- Coluna para identificar reservas importadas via iCal (evitar duplicados no sync)
ALTER TABLE reservas
  ADD COLUMN IF NOT EXISTS ical_uid TEXT;

-- Índice único parcial (só para linhas não-NULL) para o ON CONFLICT do upsert
CREATE UNIQUE INDEX IF NOT EXISTS reservas_ical_uid_idx
  ON reservas (ical_uid)
  WHERE ical_uid IS NOT NULL;
