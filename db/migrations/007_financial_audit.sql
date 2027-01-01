CREATE TABLE IF NOT EXISTS financial_audit_log (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT REFERENCES app_users (id) ON DELETE SET NULL,
  user_email TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('create', 'update', 'delete')),
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  old_values JSONB,
  new_values JSONB,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS financial_audit_log_changed_at_idx
  ON financial_audit_log (changed_at DESC);

CREATE INDEX IF NOT EXISTS financial_audit_log_entity_idx
  ON financial_audit_log (entity_type, entity_id, changed_at DESC);
