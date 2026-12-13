-- =====================================================================
-- ParSU-SMART | PostgreSQL schema for Supabase
-- One file: creates the 4 tables, then loads the sample data (30 applications).
-- Run it once in the Supabase SQL Editor.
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

-- =====================================================================
-- SAMPLE DATA
-- =====================================================================

-- ---------- Academic terms ----------
INSERT INTO academic_term (term_id, academic_year, semester, start_date, end_date) VALUES
  (1, '2025-2026', '1st Semester', '2025-08-01', '2025-12-31'),
  (2, '2025-2026', '2nd Semester', '2026-01-05', '2026-05-31'),
  (3, '2026-2027', '1st Semester', '2026-08-01', '2026-12-31'),
  (4, '2026-2027', '2nd Semester', '2027-01-04', '2027-05-31');

-- ---------- Scholarships ----------
INSERT INTO scholarships (scholarship_id, scholarship_name, description, eligibility_criteria, application_start_date, application_end_date) VALUES
  (1, 'Academic Excellence Scholarship',
      'Recognizes students with outstanding academic performance.',
      'Enrolled student with a GWA of 1.75 or better and no failing grade.',
      '2026-08-01', '2027-03-31'),
  (2, 'Student Assistance Scholarship',
      'Financial support for students who need help with school expenses.',
      'Enrolled student whose family income is within the set limit.',
      '2026-08-01', '2027-03-31'),
  (3, 'Dean''s Lister Award',
      'Cash award for students who made the Dean''s List last semester.',
      'Enrolled student on the Dean''s List with good moral standing.',
      '2026-08-15', '2027-02-28'),
  (4, 'Athletic Scholarship',
      'Support for varsity athletes who represent the university.',
      'Enrolled student who is an active member of a university varsity team.',
      '2026-08-01', '2027-03-31'),
  (5, 'Research Assistance Grant',
      'Funds thesis and research work of qualified students.',
      'Enrolled student with a research proposal and an adviser.',
      '2026-09-01', '2027-04-30'),
  (6, 'Barangay Youth Scholarship',
      'Scholarship for qualified youth from partner barangays.',
      'Enrolled student who is a resident of a partner barangay.',
      '2026-01-05', '2026-03-31');

-- ---------- Students ----------
INSERT INTO students (student_id, student_number, first_name, middle_name, last_name, email, contact_number, course, year_level, registration_date) VALUES
  (1,  '2024-0101', 'Angelica',     'Mae',    'Reyes',     'angelica.reyes@example.com',   '09171230101', 'BS Information Technology', 3, '2024-08-05'),
  (2,  '2024-0114', 'Jose',         'Miguel', 'Fortuna',   'jose.fortuna@example.com',     '09171230114', 'BS Computer Science',       3, '2024-08-05'),
  (3,  '2025-0207', 'Katrina',      NULL,     'Dela Cruz', 'katrina.delacruz@example.com', '09171230207', 'BS Accountancy',            2, '2025-08-04'),
  (4,  '2023-0045', 'Mark Anthony', 'Lopez',  'Bautista',  'mark.bautista@example.com',    '09171230045', 'BS Civil Engineering',      4, '2023-08-07'),
  (5,  '2025-0312', 'Sofia',        NULL,     'Mendoza',   'sofia.mendoza@example.com',    '09171230312', 'BS Biology',                2, '2025-08-04'),
  (6,  '2026-0021', 'Paolo',        'Andres', 'Garcia',    'paolo.garcia@example.com',     '09171230021', 'BS Hospitality Management', 1, '2026-08-03'),
  (7,  '2024-0188', 'Jasmine',      NULL,     'Ramos',     'jasmine.ramos@example.com',    '09171230188', 'BSEd',                      3, '2024-08-05'),
  (8,  '2023-0097', 'Rafael',       'Jose',   'Navarro',   'rafael.navarro@example.com',   '09171230097', 'BS Criminology',            4, '2023-08-07'),
  (9,  '2025-0150', 'Bianca',       NULL,     'Castillo',  'bianca.castillo@example.com',  '09171230150', 'BS Nutrition and Dietetics', 2, '2025-08-04'),
  (10, '2026-0063', 'Gabriel',      'Luis',   'Aquino',    'gabriel.aquino@example.com',   '09171230063', 'BS Fisheries',              1, '2026-08-03');

-- ---------- Applications (18 rows) ----------
INSERT INTO applications (application_id, student_id, scholarship_id, term_id, submission_date, current_status, notes, gwa, financial_need) VALUES
  (1,  1,  1, 3, '2026-08-12 09:30:00+08', 'Approved',     NULL, 1.25, 'High'),
  (2,  1,  3, 3, '2026-09-03 11:05:00+08', 'Under Review', 'Applying for the Dean''s List cash award.', 1.75, 'Low'),
  (3,  2,  1, 3, '2026-11-24 15:10:00+08', 'Pending',      NULL, 1.60, 'High'),
  (4,  2,  5, 3, '2026-10-05 08:50:00+08', 'Under Review', 'Thesis on mobile health applications.', 2.00, 'Low'),
  (5,  3,  2, 3, '2026-08-20 10:20:00+08', 'Approved',     'Needs help with tuition and books.', 1.50, 'High'),
  (6,  3,  1, 3, '2026-08-25 13:00:00+08', 'Rejected',     NULL, 2.75, 'Low'),
  (7,  4,  2, 3, '2026-11-10 14:25:00+08', 'Pending',      'Family income decreased this year.', 2.10, 'High'),
  (8,  5,  5, 3, '2026-11-28 16:40:00+08', 'Pending',      'Water quality research for my thesis.', 1.85, 'Medium'),
  (9,  5,  1, 3, '2026-10-12 10:30:00+08', 'Under Review', NULL, 1.90, 'High'),
  (10, 6,  2, 3, '2026-11-30 08:15:00+08', 'Pending',      NULL, 2.25, 'Medium'),
  (11, 7,  3, 3, '2026-09-10 09:10:00+08', 'Approved',     NULL, 1.75, 'Low'),
  (12, 7,  1, 3, '2026-10-20 13:45:00+08', 'Under Review', NULL, 1.75, 'Medium'),
  (13, 8,  4, 3, '2026-08-18 10:00:00+08', 'Approved',     'Member of the university basketball team.', 1.40, 'Low'),
  (14, 8,  2, 3, '2026-09-15 09:00:00+08', 'Rejected',     NULL, 3.00, 'Medium'),
  (15, 9,  2, 3, '2026-11-26 10:50:00+08', 'Pending',      NULL, 1.60, 'Low'),
  (16, 10, 4, 3, '2026-11-29 12:20:00+08', 'Pending',      'Member of the swimming varsity team.', 2.10, 'High'),
  (17, 1,  6, 2, '2026-02-10 09:00:00+08', 'Approved',     NULL, 1.25, 'Low'),
  (18, 3,  6, 2, '2026-03-02 11:00:00+08', 'Rejected',     NULL, 2.60, 'Low');

-- ---------- More applications for the demo student (15 in total) ----------
INSERT INTO applications (application_id, student_id, scholarship_id, term_id, submission_date, current_status, notes, gwa, financial_need) VALUES
  (19, 1, 1, 1, '2025-08-18 09:10:00+08', 'Approved',     NULL, 1.50, 'High'),
  (20, 1, 2, 1, '2025-08-22 10:30:00+08', 'Approved',     'Tuition support for my first semester.', 1.75, 'Low'),
  (21, 1, 3, 1, '2025-09-09 14:00:00+08', 'Rejected',     NULL, 2.75, 'Medium'),
  (22, 1, 4, 1, '2025-09-15 08:45:00+08', 'Rejected',     'Member of the university chess team.', 3.00, 'High'),
  (23, 1, 1, 2, '2026-01-12 09:00:00+08', 'Approved',     NULL, 1.40, 'Low'),
  (24, 1, 2, 2, '2026-01-20 13:25:00+08', 'Approved',     'Renewing my assistance for the second semester.', 1.25, 'Medium'),
  (25, 1, 3, 2, '2026-02-05 10:15:00+08', 'Approved',     'Dean''s List last semester.', 1.50, 'High'),
  (26, 1, 2, 3, '2026-10-14 11:40:00+08', 'Under Review', 'Applying again for tuition assistance.', 2.00, 'Low'),
  (27, 1, 4, 3, '2026-11-18 15:20:00+08', 'Pending',      'Joined the varsity volleyball team this year.', 1.85, 'Medium'),
  (28, 1, 5, 3, '2026-11-30 09:35:00+08', 'Pending',      'Research on mobile apps for campus services.', 2.25, 'High'),
  (29, 1, 1, 4, '2026-12-01 10:00:00+08', 'Pending',      NULL, 1.60, 'Low'),
  (30, 1, 5, 4, '2026-12-02 14:30:00+08', 'Pending',      'Extending my thesis research into the second semester.', 2.10, 'Medium');

-- ---------- Reset the ID counters (the rows above used fixed IDs) ----------
SELECT setval(pg_get_serial_sequence('academic_term', 'term_id'),        (SELECT MAX(term_id)        FROM academic_term));
SELECT setval(pg_get_serial_sequence('scholarships',  'scholarship_id'), (SELECT MAX(scholarship_id) FROM scholarships));
SELECT setval(pg_get_serial_sequence('students',      'student_id'),     (SELECT MAX(student_id)     FROM students));
SELECT setval(pg_get_serial_sequence('applications',  'application_id'), (SELECT MAX(application_id) FROM applications));

-- ---------- Check: expected counts are 4, 6, 10, 30 ----------
SELECT 'academic_term' AS tbl, COUNT(*) AS rows_found FROM academic_term
UNION ALL SELECT 'scholarships', COUNT(*) FROM scholarships
UNION ALL SELECT 'students', COUNT(*) FROM students
UNION ALL SELECT 'applications', COUNT(*) FROM applications;
