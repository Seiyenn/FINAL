-- =====================================================================
-- ParSU-SMART | PostgreSQL schema for Supabase
-- Run this file first, then supabase_seed.sql.
--
-- To start over (this DELETES ALL DATA), run this first:
--   DROP TABLE IF EXISTS applications, students, scholarships, academic_term CASCADE;
-- =====================================================================

CREATE TABLE academic_term (
  term_id       SERIAL PRIMARY KEY,
  academic_year VARCHAR(20) NOT NULL,
  semester      VARCHAR(30) NOT NULL,
  start_date    DATE NOT NULL,
  end_date      DATE NOT NULL,
  UNIQUE (academic_year, semester),
  CHECK (end_date >= start_date)
);

CREATE TABLE scholarships (
  scholarship_id         SERIAL PRIMARY KEY,
  scholarship_name       VARCHAR(150) NOT NULL,
  description            TEXT,
  eligibility_criteria   TEXT NOT NULL,
  application_start_date DATE NOT NULL,
  application_end_date   DATE NOT NULL,
  CHECK (application_end_date >= application_start_date)
);

CREATE TABLE students (
  student_id        SERIAL PRIMARY KEY,
  student_number    VARCHAR(30)  NOT NULL UNIQUE,
  first_name        VARCHAR(100) NOT NULL,
  middle_name       VARCHAR(100),
  last_name         VARCHAR(100) NOT NULL,
  email             VARCHAR(150) NOT NULL UNIQUE,
  contact_number    VARCHAR(20),
  course            VARCHAR(100) NOT NULL,
  year_level        INT NOT NULL CHECK (year_level BETWEEN 1 AND 4),
  registration_date DATE,
  created_date      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Major table: full CRUD in the app (students, scholarships and academic_term are read-only lookups)
CREATE TABLE applications (
  application_id    SERIAL PRIMARY KEY,
  student_id        INT NOT NULL
    REFERENCES students(student_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  scholarship_id    INT NOT NULL
    REFERENCES scholarships(scholarship_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  term_id           INT NOT NULL
    REFERENCES academic_term(term_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  submission_date   TIMESTAMPTZ NOT NULL,
  current_status    VARCHAR(50) NOT NULL DEFAULT 'Pending'
    CHECK (current_status IN ('Pending', 'Under Review', 'Approved', 'Rejected')),
  notes             TEXT,
  contact_number    VARCHAR(20) NOT NULL,
  gwa               NUMERIC(3,2) NOT NULL CHECK (gwa BETWEEN 1.00 AND 5.00),
  financial_need    VARCHAR(10) NOT NULL CHECK (financial_need IN ('Low', 'Medium', 'High')),
  UNIQUE (student_id, scholarship_id, term_id)
);

-- Indexes on foreign keys (PostgreSQL does not create these automatically)
CREATE INDEX idx_applications_scholarship ON applications(scholarship_id);
CREATE INDEX idx_applications_term        ON applications(term_id);

-- Lock the tables from Supabase's public Data API; Express still has full access
ALTER TABLE academic_term               ENABLE ROW LEVEL SECURITY;
ALTER TABLE scholarships                ENABLE ROW LEVEL SECURITY;
ALTER TABLE students                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications                ENABLE ROW LEVEL SECURITY;
