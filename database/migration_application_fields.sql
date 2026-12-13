-- =====================================================================
-- ParSU-SMART | Migration: three new editable columns on applications
-- Run once in the Supabase SQL Editor if your database was created from an
-- older supabase_schema.sql. A new database does not need this file: the
-- current supabase_schema.sql already has the columns.
-- =====================================================================

ALTER TABLE applications ADD COLUMN contact_number VARCHAR(20);
ALTER TABLE applications ADD COLUMN gwa            NUMERIC(3,2);
ALTER TABLE applications ADD COLUMN financial_need VARCHAR(10);

-- Fill the existing rows so the columns can be made required
UPDATE applications a
SET contact_number = COALESCE(s.contact_number, '09000000000'),
    gwa = CASE a.current_status
            WHEN 'Approved'     THEN 1.50
            WHEN 'Under Review' THEN 1.75
            WHEN 'Pending'      THEN 2.00
            ELSE 2.75
          END,
    financial_need = 'Medium'
FROM students s
WHERE s.student_id = a.student_id;

ALTER TABLE applications ALTER COLUMN contact_number SET NOT NULL;
ALTER TABLE applications ALTER COLUMN gwa            SET NOT NULL;
ALTER TABLE applications ALTER COLUMN financial_need SET NOT NULL;
ALTER TABLE applications ADD CONSTRAINT applications_gwa_check
  CHECK (gwa BETWEEN 1.00 AND 5.00);
ALTER TABLE applications ADD CONSTRAINT applications_financial_need_check
  CHECK (financial_need IN ('Low', 'Medium', 'High'));
