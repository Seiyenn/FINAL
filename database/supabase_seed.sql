-- =====================================================================
-- ParSU-SMART | Demo data for Supabase
-- Run supabase_schema.sql first, then this file (only once).
--
-- Demo logins (all use the password: Password123)
--   Admin   : username  admin                         (Student or Staff tab)
--   Staff   : email     maria.santos@example.com      (Staff tab)
--   Student : Student ID 2024-0101                    (Student tab)
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- ---------- Academic terms ----------
INSERT INTO academic_term (term_id, academic_year, semester, start_date, end_date) VALUES
  (1, '2025-2026', '1st Semester', '2025-08-01', '2025-12-31'),
  (2, '2025-2026', '2nd Semester', '2026-01-05', '2026-05-31'),
  (3, '2026-2027', '1st Semester', '2026-08-01', '2026-12-31'),
  (4, '2026-2027', '2nd Semester', '2027-01-04', '2027-05-31');

-- ---------- Staff (passwords are set below) ----------
INSERT INTO osas_staff (staff_id, first_name, last_name, position, email, username, password_hash, role) VALUES
  (1, 'Admin',  '',           'Administrator',       'admin@example.com',            'admin',                        'x', 'Admin'),
  (2, 'Maria',  'Santos',     'Scholarship Officer', 'maria.santos@example.com',     'maria.santos@example.com',     'x', 'Staff'),
  (3, 'Ramon',  'Villanueva', 'Records Officer',     'ramon.villanueva@example.com', 'ramon.villanueva@example.com', 'x', 'Staff');

-- ---------- Requirement types ----------
INSERT INTO requirement_type (requirement_id, requirement_name, description) VALUES
  (1, 'Certificate of Registration',         'Proof of current enrollment'),
  (2, 'Grades or Report of Grades',          'Academic record of the student'),
  (3, 'Certificate of Indigency',            'Proof of financial need'),
  (4, 'Certificate of Good Moral Character', 'Issued by the Student Affairs Office'),
  (5, 'Recommendation Letter',               'Letter from a faculty member or adviser'),
  (6, 'Medical Certificate',                 'Proof of good health from a licensed physician'),
  (7, 'Sports Participation Certificate',    'Signed by the sports coordinator'),
  (8, 'Research Proposal',                   'Approved proposal of the research project'),
  (9, 'Adviser''s Endorsement',              'Endorsement letter from the research adviser');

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

-- ---------- Requirements per scholarship ----------
INSERT INTO scholarship_requirement (scholarship_id, requirement_id, is_mandatory) VALUES
  (1, 1, TRUE), (1, 2, TRUE),
  (2, 1, TRUE), (2, 3, TRUE),
  (3, 2, TRUE), (3, 4, TRUE), (3, 5, FALSE),
  (4, 1, TRUE), (4, 7, TRUE), (4, 6, FALSE),
  (5, 1, TRUE), (5, 8, TRUE), (5, 9, TRUE),
  (6, 1, TRUE), (6, 3, TRUE);

-- ---------- Students (passwords are set below) ----------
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
INSERT INTO applications (application_id, student_id, scholarship_id, term_id, submission_date, current_status, notes, contact_number, gwa, financial_need, student_seen_no) VALUES
  (1,  1,  1, 3, '2026-08-12 09:30:00+08', 'Approved',     NULL, '09171230101', 1.25, 'High', 3),
  (2,  1,  3, 3, '2026-09-03 11:05:00+08', 'Under Review', 'Applying for the Dean''s List cash award.', '09171230101', 1.75, 'Low', 2),
  (3,  2,  1, 3, '2026-11-24 15:10:00+08', 'Pending',      NULL, '09171230114', 1.60, 'High', 1),
  (4,  2,  5, 3, '2026-10-05 08:50:00+08', 'Under Review', 'Thesis on mobile health applications.', '09171230114', 2.00, 'Low', 2),
  (5,  3,  2, 3, '2026-08-20 10:20:00+08', 'Approved',     'Needs help with tuition and books.', '09171230207', 1.50, 'High', 3),
  (6,  3,  1, 3, '2026-08-25 13:00:00+08', 'Rejected',     NULL, '09171230207', 2.75, 'Low', 3),
  (7,  4,  2, 3, '2026-11-10 14:25:00+08', 'Pending',      'Family income decreased this year.', '09171230045', 2.10, 'High', 1),
  (8,  5,  5, 3, '2026-11-28 16:40:00+08', 'Pending',      'Water quality research for my thesis.', '09171230312', 1.85, 'Medium', 1),
  (9,  5,  1, 3, '2026-10-12 10:30:00+08', 'Under Review', NULL, '09171230312', 1.90, 'High', 2),
  (10, 6,  2, 3, '2026-11-30 08:15:00+08', 'Pending',      NULL, '09171230021', 2.25, 'Medium', 1),
  (11, 7,  3, 3, '2026-09-10 09:10:00+08', 'Approved',     NULL, '09171230188', 1.75, 'Low', 3),
  (12, 7,  1, 3, '2026-10-20 13:45:00+08', 'Under Review', NULL, '09171230188', 1.75, 'Medium', 2),
  (13, 8,  4, 3, '2026-08-18 10:00:00+08', 'Approved',     'Member of the university basketball team.', '09171230097', 1.40, 'Low', 3),
  (14, 8,  2, 3, '2026-09-15 09:00:00+08', 'Rejected',     NULL, '09171230097', 3.00, 'Medium', 3),
  (15, 9,  2, 3, '2026-11-26 10:50:00+08', 'Pending',      NULL, '09171230150', 1.60, 'Low', 1),
  (16, 10, 4, 3, '2026-11-29 12:20:00+08', 'Pending',      'Member of the swimming varsity team.', '09171230063', 2.10, 'High', 1),
  (17, 1,  6, 2, '2026-02-10 09:00:00+08', 'Approved',     NULL, '09171230101', 1.25, 'Low', 3),
  (18, 3,  6, 2, '2026-03-02 11:00:00+08', 'Rejected',     NULL, '09171230207', 2.60, 'Low', 3);

-- ---------- Status history ----------
INSERT INTO application_status_history (application_id, history_no, status, remarks, updated_by, status_date) VALUES
  (1, 1, 'Pending',      'Application submitted', 1, '2026-08-12 09:30:00+08'),
  (1, 2, 'Under Review', 'Documents are being checked', 2, '2026-08-14 10:00:00+08'),
  (1, 3, 'Approved',     'All requirements verified and GWA confirmed', 2, '2026-08-18 14:20:00+08'),

  (2, 1, 'Pending',      'Application submitted', 1, '2026-09-03 11:05:00+08'),
  (2, 2, 'Under Review', 'Documents are being checked', 3, '2026-09-05 09:40:00+08'),

  (3, 1, 'Pending',      'Application submitted', 1, '2026-11-24 15:10:00+08'),

  (4, 1, 'Pending',      'Application submitted', 1, '2026-10-05 08:50:00+08'),
  (4, 2, 'Under Review', 'Reviewing the research proposal', 3, '2026-10-07 13:15:00+08'),

  (5, 1, 'Pending',      'Application submitted', 1, '2026-08-20 10:20:00+08'),
  (5, 2, 'Under Review', 'Documents are being checked', 2, '2026-08-21 09:00:00+08'),
  (5, 3, 'Approved',     'Qualified for financial assistance', 2, '2026-08-26 15:30:00+08'),

  (6, 1, 'Pending',      'Application submitted', 1, '2026-08-25 13:00:00+08'),
  (6, 2, 'Under Review', 'Documents are being checked', 3, '2026-08-27 10:10:00+08'),
  (6, 3, 'Rejected',     'GWA is above the 1.75 requirement', 3, '2026-09-01 16:00:00+08'),

  (7, 1, 'Pending',      'Application submitted', 1, '2026-11-10 14:25:00+08'),
  (7, 2, 'Pending',      'Document rejected (Certificate of Indigency): The certificate has expired. Please upload a current one.', 2, '2026-11-12 09:45:00+08'),

  (8, 1, 'Pending',      'Application submitted', 1, '2026-11-28 16:40:00+08'),

  (9, 1, 'Pending',      'Application submitted', 1, '2026-10-12 10:30:00+08'),
  (9, 2, 'Under Review', 'Documents are being checked', 3, '2026-10-14 11:00:00+08'),

  (10, 1, 'Pending',     'Application submitted', 1, '2026-11-30 08:15:00+08'),

  (11, 1, 'Pending',      'Application submitted', 1, '2026-09-10 09:10:00+08'),
  (11, 2, 'Under Review', 'Documents are being checked', 2, '2026-09-11 10:30:00+08'),
  (11, 3, 'Approved',     'Meets all Dean''s Lister requirements', 2, '2026-09-16 14:00:00+08'),

  (12, 1, 'Pending',      'Application submitted', 1, '2026-10-20 13:45:00+08'),
  (12, 2, 'Under Review', 'Documents verified, pending final decision', 3, '2026-10-22 09:20:00+08'),

  (13, 1, 'Pending',      'Application submitted', 1, '2026-08-18 10:00:00+08'),
  (13, 2, 'Under Review', 'Documents are being checked', 3, '2026-08-19 11:00:00+08'),
  (13, 3, 'Approved',     'Athletic record verified by the sports coordinator', 3, '2026-08-24 15:00:00+08'),

  (14, 1, 'Pending',      'Application submitted', 1, '2026-09-15 09:00:00+08'),
  (14, 2, 'Under Review', 'Documents are being checked', 2, '2026-09-16 10:00:00+08'),
  (14, 3, 'Rejected',     'Household income is above the allowed limit', 2, '2026-09-22 14:30:00+08'),

  (15, 1, 'Pending',      'Application submitted', 1, '2026-11-26 10:50:00+08'),

  (16, 1, 'Pending',      'Application submitted', 1, '2026-11-29 12:20:00+08'),

  (17, 1, 'Pending',      'Application submitted', 1, '2026-02-10 09:00:00+08'),
  (17, 2, 'Under Review', 'Documents are being checked', 3, '2026-02-12 10:00:00+08'),
  (17, 3, 'Approved',     'Qualified for the Barangay Youth Scholarship', 3, '2026-02-18 13:00:00+08'),

  (18, 1, 'Pending',      'Application submitted', 1, '2026-03-02 11:00:00+08'),
  (18, 2, 'Under Review', 'Documents are being checked', 2, '2026-03-04 09:30:00+08'),
  (18, 3, 'Rejected',     'Incomplete documents at the time of review', 2, '2026-03-10 15:00:00+08');

-- ---------- Submitted documents (39 rows; the file itself is added below) ----------
INSERT INTO submitted_document (document_id, application_id, requirement_id, file_name, submission_date, verification_status, verified_by, rejection_reason) VALUES
  (1,  1,  1, 'COR_Reyes.pdf',                '2026-08-12 09:40:00+08', 'Verified', 2, NULL),
  (2,  1,  2, 'Grades_Reyes.pdf',             '2026-08-12 09:42:00+08', 'Verified', 2, NULL),

  (3,  2,  2, 'Grades_Reyes.pdf',             '2026-09-03 11:15:00+08', 'Verified', 3, NULL),
  (4,  2,  4, 'GoodMoral_Reyes.pdf',          '2026-09-03 11:17:00+08', 'Pending',  NULL, NULL),
  (5,  2,  5, 'Recommendation_Reyes.pdf',     '2026-09-03 11:19:00+08', 'Pending',  NULL, NULL),

  (6,  3,  1, 'COR_Fortuna.pdf',              '2026-11-24 15:20:00+08', 'Pending',  NULL, NULL),
  (7,  3,  2, 'Grades_Fortuna.pdf',           '2026-11-24 15:22:00+08', 'Pending',  NULL, NULL),

  (8,  4,  1, 'COR_Fortuna.pdf',              '2026-10-05 09:00:00+08', 'Verified', 3, NULL),
  (9,  4,  8, 'ResearchProposal_Fortuna.pdf', '2026-10-05 09:05:00+08', 'Pending',  NULL, NULL),
  (10, 4,  9, 'Endorsement_Fortuna.pdf',      '2026-10-05 09:08:00+08', 'Pending',  NULL, NULL),

  (11, 5,  1, 'COR_DelaCruz.pdf',             '2026-08-20 10:30:00+08', 'Verified', 2, NULL),
  (12, 5,  3, 'Indigency_DelaCruz.pdf',       '2026-08-20 10:33:00+08', 'Verified', 2, NULL),

  (13, 6,  1, 'COR_DelaCruz.pdf',             '2026-08-25 13:10:00+08', 'Verified', 3, NULL),
  (14, 6,  2, 'Grades_DelaCruz.pdf',          '2026-08-25 13:12:00+08', 'Verified', 3, NULL),

  (15, 7,  1, 'COR_Bautista.pdf',             '2026-11-10 14:35:00+08', 'Pending',  NULL, NULL),
  (16, 7,  3, 'Indigency_Bautista.pdf',       '2026-11-10 14:38:00+08', 'Rejected', 2, 'The certificate has expired. Please upload a current one.'),

  (17, 8,  1, 'COR_Mendoza.pdf',              '2026-11-28 16:50:00+08', 'Pending',  NULL, NULL),
  (18, 8,  8, 'ResearchProposal_Mendoza.pdf', '2026-11-28 16:54:00+08', 'Pending',  NULL, NULL),
  (19, 8,  9, 'Endorsement_Mendoza.pdf',      '2026-11-28 16:57:00+08', 'Pending',  NULL, NULL),

  (20, 9,  1, 'COR_Mendoza.pdf',              '2026-10-12 10:40:00+08', 'Verified', 3, NULL),
  (21, 9,  2, 'Grades_Mendoza.pdf',           '2026-10-12 10:43:00+08', 'Pending',  NULL, NULL),

  (22, 10, 1, 'COR_Garcia.pdf',               '2026-11-30 08:25:00+08', 'Pending',  NULL, NULL),
  (23, 10, 3, 'Indigency_Garcia.pdf',         '2026-11-30 08:28:00+08', 'Pending',  NULL, NULL),

  (24, 11, 2, 'Grades_Ramos.pdf',             '2026-09-10 09:20:00+08', 'Verified', 2, NULL),
  (25, 11, 4, 'GoodMoral_Ramos.pdf',          '2026-09-10 09:23:00+08', 'Verified', 2, NULL),
  (26, 11, 5, 'Recommendation_Ramos.pdf',     '2026-09-10 09:26:00+08', 'Verified', 2, NULL),

  (27, 12, 1, 'COR_Ramos.pdf',                '2026-10-20 13:55:00+08', 'Verified', 3, NULL),
  (28, 12, 2, 'Grades_Ramos.pdf',             '2026-10-20 13:58:00+08', 'Verified', 3, NULL),

  (29, 13, 1, 'COR_Navarro.pdf',              '2026-08-18 10:10:00+08', 'Verified', 3, NULL),
  (30, 13, 7, 'SportsCert_Navarro.pdf',       '2026-08-18 10:13:00+08', 'Verified', 3, NULL),
  (31, 13, 6, 'Medical_Navarro.pdf',          '2026-08-18 10:16:00+08', 'Verified', 3, NULL),

  (32, 14, 1, 'COR_Navarro.pdf',              '2026-09-15 09:10:00+08', 'Verified', 2, NULL),
  (33, 14, 3, 'Indigency_Navarro.pdf',        '2026-09-15 09:13:00+08', 'Verified', 2, NULL),

  (34, 15, 1, 'COR_Castillo.pdf',             '2026-11-26 11:00:00+08', 'Pending',  NULL, NULL),

  (35, 16, 1, 'COR_Aquino.pdf',               '2026-11-29 12:30:00+08', 'Pending',  NULL, NULL),
  (36, 16, 7, 'SportsCert_Aquino.pdf',        '2026-11-29 12:33:00+08', 'Pending',  NULL, NULL),

  (37, 17, 1, 'COR_Reyes.pdf',                '2026-02-10 09:10:00+08', 'Verified', 3, NULL),
  (38, 17, 3, 'Indigency_Reyes.pdf',          '2026-02-10 09:13:00+08', 'Verified', 3, NULL),

  (39, 18, 1, 'COR_DelaCruz.pdf',             '2026-03-02 11:10:00+08', 'Verified', 2, NULL);

-- ---------- Demo passwords: Password123 (stored as bcrypt hashes) ----------
UPDATE osas_staff SET password_hash = extensions.crypt('Password123', extensions.gen_salt('bf', 10));
UPDATE students   SET password_hash = extensions.crypt('Password123', extensions.gen_salt('bf', 10));

-- ---------- Give every seeded document a small placeholder PDF ----------
UPDATE submitted_document
SET file_type = 'application/pdf',
    file_data = convert_to($pdf$%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>
endobj
4 0 obj
<< /Length 45 >>
stream
BT /F1 18 Tf 20 70 Td (Sample document) Tj ET
endstream
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
trailer
<< /Root 1 0 R /Size 6 >>
%%EOF
$pdf$, 'UTF8');

-- ---------- Reset the ID counters (the rows above used fixed IDs) ----------
SELECT setval(pg_get_serial_sequence('academic_term',    'term_id'),        (SELECT MAX(term_id)        FROM academic_term));
SELECT setval(pg_get_serial_sequence('osas_staff',       'staff_id'),       (SELECT MAX(staff_id)       FROM osas_staff));
SELECT setval(pg_get_serial_sequence('requirement_type', 'requirement_id'), (SELECT MAX(requirement_id) FROM requirement_type));
SELECT setval(pg_get_serial_sequence('scholarships',     'scholarship_id'), (SELECT MAX(scholarship_id) FROM scholarships));
SELECT setval(pg_get_serial_sequence('students',         'student_id'),     (SELECT MAX(student_id)     FROM students));
SELECT setval(pg_get_serial_sequence('applications',     'application_id'), (SELECT MAX(application_id) FROM applications));
SELECT setval(pg_get_serial_sequence('submitted_document', 'document_id'),  (SELECT MAX(document_id)    FROM submitted_document));

-- ---------- Check: expected counts are 4, 3, 9, 6, 15, 10, 18, 39, 39 ----------
SELECT 'academic_term' AS tbl, COUNT(*) AS rows_found FROM academic_term
UNION ALL SELECT 'osas_staff', COUNT(*) FROM osas_staff
UNION ALL SELECT 'requirement_type', COUNT(*) FROM requirement_type
UNION ALL SELECT 'scholarships', COUNT(*) FROM scholarships
UNION ALL SELECT 'scholarship_requirement', COUNT(*) FROM scholarship_requirement
UNION ALL SELECT 'students', COUNT(*) FROM students
UNION ALL SELECT 'applications', COUNT(*) FROM applications
UNION ALL SELECT 'application_status_history', COUNT(*) FROM application_status_history
UNION ALL SELECT 'submitted_document', COUNT(*) FROM submitted_document;
