-- =====================================================================
-- ParSU-SMART | PostgreSQL schema for Supabase
-- Run this file first, then supabase_seed.sql.
--
-- To start over (this DELETES ALL DATA), run this first:
--   DROP TABLE IF EXISTS submitted_document, application_status_history,
--     applications, students, scholarship_requirement, scholarships,
--     requirement_type, osas_staff, academic_term CASCADE;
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

CREATE TABLE osas_staff (
  staff_id      SERIAL PRIMARY KEY,
  first_name    VARCHAR(100) NOT NULL,
  last_name     VARCHAR(100) NOT NULL,
  position      VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  username      VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(50)  NOT NULL CHECK (role IN ('Admin', 'Staff'))
);

CREATE TABLE requirement_type (
  requirement_id   SERIAL PRIMARY KEY,
  requirement_name VARCHAR(150) NOT NULL UNIQUE,
  description      TEXT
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

CREATE TABLE scholarship_requirement (
  scholarship_id INT NOT NULL
    REFERENCES scholarships(scholarship_id) ON DELETE CASCADE ON UPDATE CASCADE,
  requirement_id INT NOT NULL
    REFERENCES requirement_type(requirement_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  is_mandatory   BOOLEAN NOT NULL,
  PRIMARY KEY (scholarship_id, requirement_id)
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
  created_date      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  password_hash     VARCHAR(255)
);

-- Major table: full CRUD in the app
CREATE TABLE applications (
  application_id    SERIAL PRIMARY KEY,
  student_id        INT NOT NULL
    REFERENCES students(student_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  scholarship_id    INT NOT NULL
    REFERENCES scholarships(scholarship_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  term_id           INT NOT NULL
    REFERENCES academic_term(term_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  assigned_staff_id INT
    REFERENCES osas_staff(staff_id) ON DELETE SET NULL ON UPDATE CASCADE,
  submission_date   TIMESTAMPTZ NOT NULL,
  current_status    VARCHAR(50) NOT NULL DEFAULT 'Pending'
    CHECK (current_status IN ('Pending', 'Under Review', 'Approved', 'Rejected')),
  notes             TEXT,
  contact_number    VARCHAR(20) NOT NULL,
  gwa               NUMERIC(3,2) NOT NULL CHECK (gwa BETWEEN 1.00 AND 5.00),
  financial_need    VARCHAR(10) NOT NULL CHECK (financial_need IN ('Low', 'Medium', 'High')),
  student_seen_no   INT NOT NULL DEFAULT 1,
  UNIQUE (student_id, scholarship_id, term_id)
);

CREATE TABLE application_status_history (
  application_id INT NOT NULL
    REFERENCES applications(application_id) ON DELETE CASCADE ON UPDATE CASCADE,
  history_no     INT NOT NULL,
  status         VARCHAR(50) NOT NULL,
  remarks        TEXT,
  updated_by     INT NOT NULL
    REFERENCES osas_staff(staff_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  status_date    TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (application_id, history_no)
);

-- Uploaded files are stored in file_data (BYTEA), so no uploads folder is needed
CREATE TABLE submitted_document (
  document_id         SERIAL PRIMARY KEY,
  application_id      INT NOT NULL
    REFERENCES applications(application_id) ON DELETE CASCADE ON UPDATE CASCADE,
  requirement_id      INT NOT NULL
    REFERENCES requirement_type(requirement_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  file_name           VARCHAR(255) NOT NULL,
  file_type           VARCHAR(100),
  file_data           BYTEA,
  submission_date     TIMESTAMPTZ NOT NULL,
  verification_status VARCHAR(50) NOT NULL
    CHECK (verification_status IN ('Pending', 'Verified', 'Rejected')),
  verified_by         INT
    REFERENCES osas_staff(staff_id) ON DELETE SET NULL ON UPDATE CASCADE,
  rejection_reason    TEXT
);

-- Indexes on foreign keys (PostgreSQL does not create these automatically)
CREATE INDEX idx_applications_scholarship ON applications(scholarship_id);
CREATE INDEX idx_applications_term        ON applications(term_id);
CREATE INDEX idx_applications_staff       ON applications(assigned_staff_id);
CREATE INDEX idx_history_updated_by       ON application_status_history(updated_by);
CREATE INDEX idx_documents_application    ON submitted_document(application_id);
CREATE INDEX idx_documents_requirement    ON submitted_document(requirement_id);
CREATE INDEX idx_documents_verified_by    ON submitted_document(verified_by);
CREATE INDEX idx_scholarship_req_req      ON scholarship_requirement(requirement_id);

-- Lock the tables from Supabase's public Data API; Express still has full access
ALTER TABLE academic_term               ENABLE ROW LEVEL SECURITY;
ALTER TABLE osas_staff                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE requirement_type            ENABLE ROW LEVEL SECURITY;
ALTER TABLE scholarships                ENABLE ROW LEVEL SECURITY;
ALTER TABLE scholarship_requirement     ENABLE ROW LEVEL SECURITY;
ALTER TABLE students                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications                ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_status_history  ENABLE ROW LEVEL SECURITY;
ALTER TABLE submitted_document          ENABLE ROW LEVEL SECURITY;
