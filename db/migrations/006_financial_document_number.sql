ALTER TABLE financial_transactions
  ADD COLUMN IF NOT EXISTS document_number TEXT;
