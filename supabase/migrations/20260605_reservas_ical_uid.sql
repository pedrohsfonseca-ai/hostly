-- Coluna para identificar reservas importadas via iCal (evitar duplicados no sync)
ALTER TABLE reservas
  ADD COLUMN IF NOT EXISTS ical_uid TEXT;

-- DROP do índice parcial se tiver sido criado anteriormente (não funciona com ON CONFLICT)
DROP INDEX IF EXISTS reservas_ical_uid_idx;

-- UNIQUE CONSTRAINT (não parcial): PostgreSQL permite múltiplos NULLs, pelo que
-- reservas manuais (ical_uid = NULL) não conflituam entre si.
-- Esta é a única forma compatível com o ON CONFLICT (ical_uid) do PostgREST.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'reservas_ical_uid_unique'
      AND conrelid = 'reservas'::regclass
  ) THEN
    ALTER TABLE reservas
      ADD CONSTRAINT reservas_ical_uid_unique UNIQUE (ical_uid);
  END IF;
END $$;
