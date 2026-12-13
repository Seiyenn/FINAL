-- =====================================================================
-- ParSU-SMART | Demo data for Supabase
-- Run supabase_schema.sql first, then this file (only once).
--
-- The app has no login. Use the Student / Staff button in the sidebar.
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
INSERT INTO applications (application_id, student_id, scholarship_id, term_id, submission_date, current_status, notes, contact_number, gwa, financial_need) VALUES
  (1,  1,  1, 3, '2026-08-12 09:30:00+08', 'Approved',     NULL, '09171230101', 1.25, 'High'),
  (2,  1,  3, 3, '2026-09-03 11:05:00+08', 'Under Review', 'Applying for the Dean''s List cash award.', '09171230101', 1.75, 'Low'),
  (3,  2,  1, 3, '2026-11-24 15:10:00+08', 'Pending',      NULL, '09171230114', 1.60, 'High'),
  (4,  2,  5, 3, '2026-10-05 08:50:00+08', 'Under Review', 'Thesis on mobile health applications.', '09171230114', 2.00, 'Low'),
  (5,  3,  2, 3, '2026-08-20 10:20:00+08', 'Approved',     'Needs help with tuition and books.', '09171230207', 1.50, 'High'),
  (6,  3,  1, 3, '2026-08-25 13:00:00+08', 'Rejected',     NULL, '09171230207', 2.75, 'Low'),
  (7,  4,  2, 3, '2026-11-10 14:25:00+08', 'Pending',      'Family income decreased this year.', '09171230045', 2.10, 'High'),
  (8,  5,  5, 3, '2026-11-28 16:40:00+08', 'Pending',      'Water quality research for my thesis.', '09171230312', 1.85, 'Medium'),
  (9,  5,  1, 3, '2026-10-12 10:30:00+08', 'Under Review', NULL, '09171230312', 1.90, 'High'),
  (10, 6,  2, 3, '2026-11-30 08:15:00+08', 'Pending',      NULL, '09171230021', 2.25, 'Medium'),
  (11, 7,  3, 3, '2026-09-10 09:10:00+08', 'Approved',     NULL, '09171230188', 1.75, 'Low'),
  (12, 7,  1, 3, '2026-10-20 13:45:00+08', 'Under Review', NULL, '09171230188', 1.75, 'Medium'),
  (13, 8,  4, 3, '2026-08-18 10:00:00+08', 'Approved',     'Member of the university basketball team.', '09171230097', 1.40, 'Low'),
  (14, 8,  2, 3, '2026-09-15 09:00:00+08', 'Rejected',     NULL, '09171230097', 3.00, 'Medium'),
  (15, 9,  2, 3, '2026-11-26 10:50:00+08', 'Pending',      NULL, '09171230150', 1.60, 'Low'),
  (16, 10, 4, 3, '2026-11-29 12:20:00+08', 'Pending',      'Member of the swimming varsity team.', '09171230063', 2.10, 'High'),
  (17, 1,  6, 2, '2026-02-10 09:00:00+08', 'Approved',     NULL, '09171230101', 1.25, 'Low'),
  (18, 3,  6, 2, '2026-03-02 11:00:00+08', 'Rejected',     NULL, '09171230207', 2.60, 'Low');

-- ---------- Reset the ID counters (the rows above used fixed IDs) ----------
SELECT setval(pg_get_serial_sequence('academic_term',    'term_id'),        (SELECT MAX(term_id)        FROM academic_term));
SELECT setval(pg_get_serial_sequence('scholarships',     'scholarship_id'), (SELECT MAX(scholarship_id) FROM scholarships));
SELECT setval(pg_get_serial_sequence('students',         'student_id'),     (SELECT MAX(student_id)     FROM students));
SELECT setval(pg_get_serial_sequence('applications',     'application_id'), (SELECT MAX(application_id) FROM applications));

-- ---------- Check: expected counts are 4, 6, 10, 18 ----------
SELECT 'academic_term' AS tbl, COUNT(*) AS rows_found FROM academic_term
UNION ALL SELECT 'scholarships', COUNT(*) FROM scholarships
UNION ALL SELECT 'students', COUNT(*) FROM students
UNION ALL SELECT 'applications', COUNT(*) FROM applications;
