ALTER TABLE financial_transactions
  ADD COLUMN IF NOT EXISTS counterparty TEXT NOT NULL DEFAULT '';
