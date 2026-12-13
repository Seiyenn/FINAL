-- =====================================================================
-- ParSU-SMART | Extra demo data: gives the demo student (Angelica Reyes,
-- student_id 1) 15 applications in total.
-- Run once in the Supabase SQL Editor, after supabase_schema.sql and
-- supabase_seed.sql. Running it twice fails on purpose (duplicate ids).
-- =====================================================================

INSERT INTO applications (application_id, student_id, scholarship_id, term_id, submission_date, current_status, notes, contact_number, gwa, financial_need, student_seen_no) VALUES
  (19, 1, 1, 1, '2025-08-18 09:10:00+08', 'Approved',     NULL, '09171230101', 1.50, 'High', 3),
  (20, 1, 2, 1, '2025-08-22 10:30:00+08', 'Approved',     'Tuition support for my first semester.', '09171230101', 1.75, 'Low', 3),
  (21, 1, 3, 1, '2025-09-09 14:00:00+08', 'Rejected',     NULL, '09171230101', 2.75, 'Medium', 3),
  (22, 1, 4, 1, '2025-09-15 08:45:00+08', 'Rejected',     'Member of the university chess team.', '09171230101', 3.00, 'High', 3),
  (23, 1, 1, 2, '2026-01-12 09:00:00+08', 'Approved',     NULL, '09171230101', 1.40, 'Low', 3),
  (24, 1, 2, 2, '2026-01-20 13:25:00+08', 'Approved',     'Renewing my assistance for the second semester.', '09171230101', 1.25, 'Medium', 3),
  (25, 1, 3, 2, '2026-02-05 10:15:00+08', 'Approved',     'Dean''s List last semester.', '09171230101', 1.50, 'High', 3),
  (26, 1, 2, 3, '2026-10-14 11:40:00+08', 'Under Review', 'Applying again for tuition assistance.', '09171230101', 2.00, 'Low', 2),
  (27, 1, 4, 3, '2026-11-18 15:20:00+08', 'Pending',      'Joined the varsity volleyball team this year.', '09171230101', 1.85, 'Medium', 1),
  (28, 1, 5, 3, '2026-11-30 09:35:00+08', 'Pending',      'Research on mobile apps for campus services.', '09171230101', 2.25, 'High', 1),
  (29, 1, 1, 4, '2026-12-01 10:00:00+08', 'Pending',      NULL, '09171230101', 1.60, 'Low', 1),
  (30, 1, 5, 4, '2026-12-02 14:30:00+08', 'Pending',      'Extending my thesis research into the second semester.', '09171230101', 2.10, 'Medium', 1);

INSERT INTO application_status_history (application_id, history_no, status, remarks, updated_by, status_date) VALUES
  (19, 1, 'Pending',      'Application submitted', 1, '2025-08-18 09:10:00+08'),
  (19, 2, 'Under Review', 'Documents are being checked', 2, '2025-08-20 10:00:00+08'),
  (19, 3, 'Approved',     'All requirements verified and GWA confirmed', 2, '2025-08-26 14:00:00+08'),

  (20, 1, 'Pending',      'Application submitted', 1, '2025-08-22 10:30:00+08'),
  (20, 2, 'Under Review', 'Documents are being checked', 3, '2025-08-25 09:15:00+08'),
  (20, 3, 'Approved',     'Income certificate verified', 3, '2025-08-29 15:30:00+08'),

  (21, 1, 'Pending',      'Application submitted', 1, '2025-09-09 14:00:00+08'),
  (21, 2, 'Under Review', 'Documents are being checked', 2, '2025-09-11 10:20:00+08'),
  (21, 3, 'Rejected',     'Not on the Dean''s List for that semester', 2, '2025-09-16 11:00:00+08'),

  (22, 1, 'Pending',      'Application submitted', 1, '2025-09-15 08:45:00+08'),
  (22, 2, 'Under Review', 'Documents are being checked', 3, '2025-09-17 13:10:00+08'),
  (22, 3, 'Rejected',     'Not on the varsity roster for this term', 3, '2025-09-22 09:50:00+08'),

  (23, 1, 'Pending',      'Application submitted', 1, '2026-01-12 09:00:00+08'),
  (23, 2, 'Under Review', 'Documents are being checked', 2, '2026-01-14 10:30:00+08'),
  (23, 3, 'Approved',     'All requirements verified and GWA confirmed', 2, '2026-01-20 16:00:00+08'),

  (24, 1, 'Pending',      'Application submitted', 1, '2026-01-20 13:25:00+08'),
  (24, 2, 'Under Review', 'Documents are being checked', 3, '2026-01-22 09:00:00+08'),
  (24, 3, 'Approved',     'Renewal approved', 3, '2026-01-27 14:45:00+08'),

  (25, 1, 'Pending',      'Application submitted', 1, '2026-02-05 10:15:00+08'),
  (25, 2, 'Under Review', 'Documents are being checked', 2, '2026-02-09 11:25:00+08'),
  (25, 3, 'Approved',     'Dean''s List standing confirmed', 2, '2026-02-13 15:10:00+08'),

  (26, 1, 'Pending',      'Application submitted', 1, '2026-10-14 11:40:00+08'),
  (26, 2, 'Under Review', 'Documents are being checked', 3, '2026-10-17 10:05:00+08'),

  (27, 1, 'Pending',      'Application submitted', 1, '2026-11-18 15:20:00+08'),
  (28, 1, 'Pending',      'Application submitted', 1, '2026-11-30 09:35:00+08'),
  (29, 1, 'Pending',      'Application submitted', 1, '2026-12-01 10:00:00+08'),
  (30, 1, 'Pending',      'Application submitted', 1, '2026-12-02 14:30:00+08');

-- The new rows used fixed ids, so move the counter past them
SELECT setval(pg_get_serial_sequence('applications', 'application_id'),
              (SELECT MAX(application_id) FROM applications));

-- Check: the demo student should have 15 applications
SELECT COUNT(*) AS demo_student_applications FROM applications WHERE student_id = 1;
