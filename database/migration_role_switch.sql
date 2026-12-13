-- =====================================================================
-- ParSU-SMART | Migration: Student / Staff button instead of staff tables
-- Run once in the Supabase SQL Editor on a database made from an older
-- schema. A new database does not need this file.
-- WARNING: this deletes the staff, history, requirement and document tables.
-- =====================================================================

DROP TABLE IF EXISTS submitted_document, application_status_history,
  scholarship_requirement, requirement_type CASCADE;

ALTER TABLE applications DROP COLUMN IF EXISTS assigned_staff_id;
ALTER TABLE applications DROP COLUMN IF EXISTS student_seen_no;
ALTER TABLE students     DROP COLUMN IF EXISTS password_hash;
ALTER TABLE applications DROP COLUMN IF EXISTS contact_number;

DROP TABLE IF EXISTS osas_staff CASCADE;
