CREATE TABLE IF NOT EXISTS financial_counterparties (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  document TEXT,
  party_type TEXT NOT NULL CHECK (party_type IN ('customer', 'supplier', 'both')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS financial_counterparties_name_unique
  ON financial_counterparties (LOWER(name));

ALTER TABLE financial_transactions
  ADD COLUMN IF NOT EXISTS counterparty_id BIGINT
  REFERENCES financial_counterparties (id) ON DELETE RESTRICT;
