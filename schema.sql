BEGIN;
CREATE TABLE IF NOT EXISTS accounts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username varchar(40) UNIQUE NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  account_id bigint NOT NULL REFERENCES accounts ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
CREATE TABLE IF NOT EXISTS workspaces (
  account_id bigint PRIMARY KEY REFERENCES accounts ON DELETE CASCADE,
  revision integer NOT NULL DEFAULT 0,
  data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS login_limits (
  username varchar(40) PRIMARY KEY,
  attempts integer NOT NULL,
  until_at timestamptz NOT NULL
);
COMMIT;
