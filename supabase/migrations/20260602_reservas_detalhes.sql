-- Detalhes adicionais da reserva (preenchimento manual enquanto sem API)
ALTER TABLE reservas
  ADD COLUMN IF NOT EXISTS stay_code         text,
  ADD COLUMN IF NOT EXISTS codigo_confirmacao text,
  ADD COLUMN IF NOT EXISTS num_adultos        integer,
  ADD COLUMN IF NOT EXISTS num_criancas       integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS comissao           numeric(10,2),
  ADD COLUMN IF NOT EXISTS hospede_telefone   text,
  ADD COLUMN IF NOT EXISTS hospede_email      text;
