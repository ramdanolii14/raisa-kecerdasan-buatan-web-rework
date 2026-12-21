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
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'teacher' CHECK (role IN ('teacher','student'));
-- Existing installations keep their legacy UUID column for rollback.
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS room_code text GENERATED ALWAYS AS
  ('K' || lpad(id::text,greatest(4,length(id::text)),'0')) STORED;
CREATE UNIQUE INDEX IF NOT EXISTS room_code_index ON accounts(room_code);
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS teacher_id bigint REFERENCES accounts(id) ON DELETE SET NULL;
CREATE TABLE IF NOT EXISTS student_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id bigint NOT NULL REFERENCES accounts ON DELETE CASCADE,
  owner_id bigint NOT NULL REFERENCES accounts ON DELETE CASCADE,
  module_id text NOT NULL,
  fingerprint text NOT NULL,
  questions jsonb,
  report jsonb,
  submitted_at timestamptz
);
CREATE INDEX IF NOT EXISTS attempts_by_student ON student_attempts(student_id,owner_id,submitted_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS one_open_quiz ON student_attempts(student_id,owner_id,module_id) WHERE submitted_at IS NULL;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS full_name varchar(100);
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS temporary boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS students_by_teacher ON accounts(teacher_id);
CREATE INDEX IF NOT EXISTS reports_by_teacher ON student_attempts(owner_id,submitted_at DESC) WHERE submitted_at IS NOT NULL;
ALTER TABLE student_attempts ADD COLUMN IF NOT EXISTS archived_at timestamptz;
ALTER TABLE student_attempts ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;
COMMIT;
