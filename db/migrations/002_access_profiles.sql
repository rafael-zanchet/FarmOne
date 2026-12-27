CREATE TABLE IF NOT EXISTS app_access_profiles (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  permissions TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS app_access_profiles_name_unique
  ON app_access_profiles (LOWER(name));

INSERT INTO app_access_profiles (name, description, is_system)
VALUES ('Usuário', 'Perfil padrão sem permissões administrativas.', TRUE)
ON CONFLICT (LOWER(name)) DO NOTHING;

ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS profile_id BIGINT
  REFERENCES app_access_profiles (id) ON DELETE RESTRICT;

UPDATE app_users
SET profile_id = (
  SELECT id FROM app_access_profiles WHERE LOWER(name) = LOWER('Usuário')
)
WHERE profile_id IS NULL;

ALTER TABLE app_users
  ALTER COLUMN profile_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS app_users_profile_id_idx
  ON app_users (profile_id);
