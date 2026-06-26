-- ══════════════════════════════════════════════
-- ResumeIQ Database Schema
-- Run this in Supabase SQL Editor
-- ══════════════════════════════════════════════

-- Users
CREATE TABLE IF NOT EXISTS users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firebase_uid    TEXT UNIQUE NOT NULL,
  email           TEXT UNIQUE NOT NULL,
  name            TEXT,
  tier            TEXT DEFAULT 'free_trial' CHECK (tier IN ('free_trial','basic','premium','expired')),
  trial_ends_at   TIMESTAMPTZ DEFAULT NOW() + INTERVAL '7 days',
  ats_scans_used  INT DEFAULT 0,
  target_role     TEXT,
  target_location TEXT,
  target_salary   TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Resumes
CREATE TABLE IF NOT EXISTS resumes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL DEFAULT 'Untitled Resume',
  target_role TEXT,
  ats_score   INT DEFAULT 0,
  content     JSONB DEFAULT '{}',
  template_id TEXT DEFAULT 'modern_professional',
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ATS Scans
CREATE TABLE IF NOT EXISTS ats_scans (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
  resume_id   UUID REFERENCES resumes(id) ON DELETE SET NULL,
  ats_score   INT,
  result      JSONB,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Applications Tracker
CREATE TABLE IF NOT EXISTS applications (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES users(id) ON DELETE CASCADE,
  resume_id    UUID REFERENCES resumes(id) ON DELETE SET NULL,
  company      TEXT NOT NULL,
  role         TEXT NOT NULL,
  status       TEXT DEFAULT 'Applied' CHECK (status IN ('Applied','In Review','Assessment','Interview','Offer','Rejected')),
  date_applied TIMESTAMPTZ DEFAULT NOW(),
  job_url      TEXT,
  notes        TEXT,
  salary       TEXT,
  updated_at   TIMESTAMPTZ DEFAULT NOW(),
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Cover Letters
CREATE TABLE IF NOT EXISTS cover_letters (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
  company    TEXT,
  role       TEXT,
  content    TEXT,
  subject    TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Interview Sessions
CREATE TABLE IF NOT EXISTS interview_sessions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
  question   TEXT,
  answer     TEXT,
  score      INT,
  feedback   JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security
ALTER TABLE users             ENABLE ROW LEVEL SECURITY;
ALTER TABLE resumes           ENABLE ROW LEVEL SECURITY;
ALTER TABLE ats_scans         ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications      ENABLE ROW LEVEL SECURITY;
ALTER TABLE cover_letters     ENABLE ROW LEVEL SECURITY;
ALTER TABLE interview_sessions ENABLE ROW LEVEL SECURITY;

-- Service role has full access (backend uses service key)
CREATE POLICY "Service role full access" ON users             FOR ALL USING (true);
CREATE POLICY "Service role full access" ON resumes           FOR ALL USING (true);
CREATE POLICY "Service role full access" ON ats_scans         FOR ALL USING (true);
CREATE POLICY "Service role full access" ON applications      FOR ALL USING (true);
CREATE POLICY "Service role full access" ON cover_letters     FOR ALL USING (true);
CREATE POLICY "Service role full access" ON interview_sessions FOR ALL USING (true);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_resumes_user        ON resumes(user_id);
CREATE INDEX IF NOT EXISTS idx_ats_scans_user      ON ats_scans(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_user   ON applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);
CREATE INDEX IF NOT EXISTS idx_cover_letters_user  ON cover_letters(user_id);
CREATE INDEX IF NOT EXISTS idx_interview_user      ON interview_sessions(user_id);
