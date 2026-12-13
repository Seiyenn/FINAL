import { Router } from 'express';
import pool from '../db.js';
import { HttpError, wrap, idParam, STUDENT_ID } from '../util.js';

// Read-only data: the student, scholarships (with requirements) and terms.
// The scholarship and term lists also fill the dropdowns on the form.
const router = Router();
idParam(router);

// GET /api/me: the signed-in student's profile (name, student number, course, year level)
router.get('/me', wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT student_id, student_number, first_name, last_name,
            first_name || ' ' || last_name AS student_name, course, year_level
     FROM students WHERE student_id = $1`,
    [STUDENT_ID]
  );
  if (rows.length === 0) throw new HttpError(404, 'Student not found');
  res.json(rows[0]);
}));

// GET /api/scholarships: all scholarships, each with is_open (today is inside its application period)
router.get('/scholarships', wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT scholarship_id, scholarship_name, description, eligibility_criteria,
            application_start_date, application_end_date,
            (CURRENT_DATE BETWEEN application_start_date AND application_end_date) AS is_open
     FROM scholarships ORDER BY scholarship_name`
  );
  res.json(rows);
}));

// GET /api/scholarships/:id: one scholarship plus the documents it requires
router.get('/scholarships/:id', wrap(async (req, res) => {
  const id = Number(req.params.id);
  const sch = await pool.query(
    `SELECT scholarship_id, scholarship_name, description, eligibility_criteria,
            application_start_date, application_end_date,
            (CURRENT_DATE BETWEEN application_start_date AND application_end_date) AS is_open
     FROM scholarships WHERE scholarship_id = $1`,
    [id]
  );
  if (sch.rows.length === 0) throw new HttpError(404, 'Scholarship not found');
  const reqs = await pool.query(
    `SELECT rt.requirement_id, rt.requirement_name, rt.description, sr.is_mandatory
     FROM scholarship_requirement sr
     JOIN requirement_type rt ON rt.requirement_id = sr.requirement_id
     WHERE sr.scholarship_id = $1
     ORDER BY sr.is_mandatory DESC, rt.requirement_name`,
    [id]
  );
  res.json({ ...sch.rows[0], requirements: reqs.rows });
}));

// GET /api/terms: all academic terms, newest first, with is_current / is_past and how many applications the student has in each
router.get('/terms', wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT t.term_id, t.academic_year, t.semester, t.start_date, t.end_date,
            (CURRENT_DATE BETWEEN t.start_date AND t.end_date) AS is_current,
            (CURRENT_DATE > t.end_date) AS is_past,
            (SELECT COUNT(*) FROM applications a
             WHERE a.term_id = t.term_id AND a.student_id = $1) AS my_applications
     FROM academic_term t ORDER BY t.start_date DESC`,
    [STUDENT_ID]
  );
  res.json(rows);
}));

export default router;
