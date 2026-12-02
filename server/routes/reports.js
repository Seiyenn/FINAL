import { Router } from 'express';
import pool from '../db.js';
import { wrap, requireLogin, requireStaff, isStudent } from '../util.js';

const router = Router();

// Dashboard numbers (students see only their own applications)
router.get('/stats', requireLogin, wrap(async (req, res) => {
  const mine = isStudent(req) ? req.user.student_id : null;
  const a = (await pool.query(
    `SELECT COUNT(*) AS total,
            COUNT(*) FILTER (WHERE current_status = 'Pending') AS pending,
            COUNT(*) FILTER (WHERE current_status = 'Approved') AS approved
     FROM applications
     WHERE ($1::int IS NULL OR student_id = $1)`,
    [mine]
  )).rows[0];
  const students = (await pool.query('SELECT COUNT(*) AS n FROM students')).rows[0].n;
  const open = (await pool.query(
    `SELECT COUNT(*) AS n FROM scholarships
     WHERE CURRENT_DATE BETWEEN application_start_date AND application_end_date`
  )).rows[0].n;

  res.json({
    students: mine ? null : students,
    activeScholarships: open,
    applications: a.total,
    pending: a.pending,
    approved: a.approved,
  });
}));

// Summary for staff
router.get('/summary', requireStaff, wrap(async (req, res) => {
  const statusRows = (await pool.query(
    'SELECT current_status, COUNT(*) AS n FROM applications GROUP BY current_status'
  )).rows;
  const byStatus = { Pending: 0, 'Under Review': 0, Approved: 0, Rejected: 0 };
  statusRows.forEach((r) => { byStatus[r.current_status] = r.n; });

  const pending = (await pool.query(
    `SELECT a.application_id, s.student_number,
            s.first_name || ' ' || s.last_name AS student_name,
            sch.scholarship_name, a.submission_date,
            (CURRENT_DATE - a.submission_date::date) AS days_waiting
     FROM applications a
     JOIN students s ON s.student_id = a.student_id
     JOIN scholarships sch ON sch.scholarship_id = a.scholarship_id
     WHERE a.current_status = 'Pending'
     ORDER BY a.submission_date ASC`
  )).rows;

  // open applications that are missing a mandatory document
  const incomplete = (await pool.query(
    `SELECT a.application_id, s.student_number,
            s.first_name || ' ' || s.last_name AS student_name,
            sch.scholarship_name, a.current_status, a.submission_date,
            string_agg(rt.requirement_name, ', ' ORDER BY rt.requirement_name) AS missing
     FROM applications a
     JOIN students s ON s.student_id = a.student_id
     JOIN scholarships sch ON sch.scholarship_id = a.scholarship_id
     JOIN scholarship_requirement sr
       ON sr.scholarship_id = a.scholarship_id AND sr.is_mandatory
     JOIN requirement_type rt ON rt.requirement_id = sr.requirement_id
     LEFT JOIN submitted_document d
       ON d.application_id = a.application_id AND d.requirement_id = sr.requirement_id
     WHERE d.document_id IS NULL AND a.current_status NOT IN ('Approved', 'Rejected')
     GROUP BY a.application_id, s.student_number, s.first_name, s.last_name,
              sch.scholarship_name, a.current_status, a.submission_date
     ORDER BY a.submission_date ASC`
  )).rows;

  // open applications with documents still waiting for verification
  const unverified = (await pool.query(
    `SELECT a.application_id, s.student_number,
            s.first_name || ' ' || s.last_name AS student_name,
            sch.scholarship_name, a.current_status,
            COUNT(*) AS pending_docs
     FROM applications a
     JOIN students s ON s.student_id = a.student_id
     JOIN scholarships sch ON sch.scholarship_id = a.scholarship_id
     JOIN submitted_document d ON d.application_id = a.application_id
     WHERE d.verification_status = 'Pending' AND a.current_status NOT IN ('Approved', 'Rejected')
     GROUP BY a.application_id, s.student_number, s.first_name, s.last_name,
              sch.scholarship_name, a.current_status
     ORDER BY pending_docs DESC, a.application_id`
  )).rows;

  res.json({ byStatus, pending, incomplete, unverified });
}));

export default router;
