ALTER TABLE financial_counterparties
  ADD COLUMN IF NOT EXISTS cpf TEXT,
  ADD COLUMN IF NOT EXISTS rg TEXT,
  ADD COLUMN IF NOT EXISTS birth_date DATE,
  ADD COLUMN IF NOT EXISTS cnpj TEXT,
  ADD COLUMN IF NOT EXISTS legal_name TEXT,
  ADD COLUMN IF NOT EXISTS state_registration TEXT,
  ADD COLUMN IF NOT EXISTS taxpayer_type TEXT,
  ADD COLUMN IF NOT EXISTS municipal_registration TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS mobile TEXT,
  ADD COLUMN IF NOT EXISTS postal_code TEXT,
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS address_number TEXT,
  ADD COLUMN IF NOT EXISTS complement TEXT,
  ADD COLUMN IF NOT EXISTS neighborhood TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS financial_counterparties_cpf_unique
  ON financial_counterparties (regexp_replace(cpf, '[^0-9]', '', 'g'))
  WHERE NULLIF(regexp_replace(cpf, '[^0-9]', '', 'g'), '') IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS financial_counterparties_cnpj_unique
  ON financial_counterparties (regexp_replace(cnpj, '[^0-9]', '', 'g'))
  WHERE NULLIF(regexp_replace(cnpj, '[^0-9]', '', 'g'), '') IS NOT NULL;
