CREATE TABLE IF NOT EXISTS financial_categories (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS financial_categories_name_unique
  ON financial_categories (LOWER(name));

CREATE TABLE IF NOT EXISTS financial_payment_methods (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS financial_payment_methods_name_unique
  ON financial_payment_methods (LOWER(name));

CREATE TABLE IF NOT EXISTS financial_cost_centers (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS financial_cost_centers_name_unique
  ON financial_cost_centers (LOWER(name));

CREATE TABLE IF NOT EXISTS financial_bank_accounts (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS financial_bank_accounts_name_unique
  ON financial_bank_accounts (LOWER(name));

INSERT INTO financial_categories (name)
VALUES ('Compra'), ('Venda'), ('Vendas'), ('Salário'), ('Imposto'), ('Energia'),
       ('Combustível'), ('Manutenção'), ('Rendimento'), ('Outros')
ON CONFLICT DO NOTHING;

INSERT INTO financial_payment_methods (name)
VALUES ('PIX'), ('Dinheiro'), ('Cartão'), ('Boleto'), ('Transferência'),
       ('Débito automático'), ('Não informado')
ON CONFLICT DO NOTHING;

INSERT INTO financial_cost_centers (name)
VALUES ('Administrativo'), ('Comercial'), ('Produção'), ('Operação'), ('Outro')
ON CONFLICT DO NOTHING;

INSERT INTO financial_bank_accounts (name)
VALUES ('Conta principal'), ('Caixa'), ('Conta poupança'), ('Conta investimento')
ON CONFLICT DO NOTHING;

INSERT INTO financial_categories (name)
SELECT DISTINCT category
FROM financial_transactions
WHERE NULLIF(BTRIM(category), '') IS NOT NULL
ON CONFLICT DO NOTHING;

INSERT INTO financial_payment_methods (name)
SELECT DISTINCT payment_method
FROM financial_transactions
WHERE NULLIF(BTRIM(payment_method), '') IS NOT NULL
ON CONFLICT DO NOTHING;

INSERT INTO financial_cost_centers (name)
SELECT DISTINCT cost_center
FROM financial_transactions
WHERE NULLIF(BTRIM(cost_center), '') IS NOT NULL
ON CONFLICT DO NOTHING;

INSERT INTO financial_bank_accounts (name)
SELECT DISTINCT bank_account
FROM financial_transactions
WHERE NULLIF(BTRIM(bank_account), '') IS NOT NULL
ON CONFLICT DO NOTHING;
