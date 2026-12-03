import { Router } from 'express';
import pool from '../db.js';
import { wrap } from '../util.js';

// Lists that fill the dropdowns. Only the columns a dropdown needs.
const router = Router();

router.get('/students', wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT student_id, student_number,
            first_name || ' ' || last_name AS student_name
     FROM students ORDER BY last_name, first_name`
  );
  res.json(rows);
}));

router.get('/scholarships', wrap(async (req, res) => {
  const { rows } = await pool.query(
    'SELECT scholarship_id, scholarship_name FROM scholarships ORDER BY scholarship_name'
  );
  res.json(rows);
}));

router.get('/terms', wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT term_id, academic_year, semester,
            (CURRENT_DATE BETWEEN start_date AND end_date) AS is_current
     FROM academic_term ORDER BY start_date DESC`
  );
  res.json(rows);
}));

export default router;
