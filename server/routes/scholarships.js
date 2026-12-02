import { Router } from 'express';
import pool from '../db.js';
import {
  HttpError, invalid, wrap, withTx, str, dateOk, parseId, idParam,
  requireStaff, requireAdmin,
} from '../util.js';

const router = Router();
idParam(router);

// ---------- Scholarships ----------
router.get('/scholarships', wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM scholarships ORDER BY scholarship_id');
  res.json(rows);
}));

router.get('/scholarships/:id', wrap(async (req, res) => {
  const found = await pool.query('SELECT * FROM scholarships WHERE scholarship_id = $1', [req.params.id]);
  if (found.rows.length === 0) throw new HttpError(404, 'Scholarship not found');
  const requirements = await pool.query(
    `SELECT rt.requirement_id, rt.requirement_name, rt.description, sr.is_mandatory
     FROM scholarship_requirement sr
     JOIN requirement_type rt ON rt.requirement_id = sr.requirement_id
     WHERE sr.scholarship_id = $1
     ORDER BY rt.requirement_name`,
    [req.params.id]
  );
  res.json({ ...found.rows[0], requirements: requirements.rows });
}));

function readScholarship(body) {
  const name = str(body.scholarship_name);
  const description = str(body.description) || null;
  const eligibility = str(body.eligibility_criteria);
  const start = str(body.application_start_date);
  const end = str(body.application_end_date);
  const list = Array.isArray(body.requirements) ? body.requirements : [];

  const fields = {};
  if (!name) fields.scholarship_name = 'Scholarship name is required';
  if (!eligibility) fields.eligibility_criteria = 'Eligibility criteria are required';
  if (!dateOk(start)) fields.application_start_date = 'Enter a valid start date';
  if (!dateOk(end)) fields.application_end_date = 'Enter a valid end date';
  if (!fields.application_start_date && !fields.application_end_date && end < start) {
    fields.application_end_date = 'End date cannot be before the start date';
  }

  // one entry per requirement, no duplicates
  const seen = new Set();
  const ids = [];
  const mandatory = [];
  for (const r of list) {
    const reqId = parseId(r.requirement_id);
    if (!reqId || seen.has(reqId)) continue;
    seen.add(reqId);
    ids.push(reqId);
    mandatory.push(Boolean(r.is_mandatory));
  }
  if (ids.length === 0) fields.requirements = 'Choose at least one requirement';

  if (Object.keys(fields).length) throw invalid(fields);
  return { name, description, eligibility, start, end, ids, mandatory };
}

async function saveRequirements(db, scholarshipId, s) {
  const valid = await db.query(
    'SELECT requirement_id FROM requirement_type WHERE requirement_id = ANY($1::int[])',
    [s.ids]
  );
  if (valid.rows.length !== s.ids.length) {
    throw new HttpError(400, 'One of the requirements does not exist');
  }
  await db.query(
    `INSERT INTO scholarship_requirement (scholarship_id, requirement_id, is_mandatory)
     SELECT $1, r, m FROM unnest($2::int[], $3::boolean[]) AS x(r, m)`,
    [scholarshipId, s.ids, s.mandatory]
  );
}

router.post('/scholarships', requireStaff, wrap(async (req, res) => {
  const s = readScholarship(req.body);
  const newId = await withTx(async (db) => {
    const dupe = await db.query('SELECT 1 FROM scholarships WHERE LOWER(scholarship_name) = LOWER($1)', [s.name]);
    if (dupe.rows.length > 0) throw new HttpError(409, 'A scholarship with that name already exists');

    const ins = await db.query(
      `INSERT INTO scholarships
       (scholarship_name, description, eligibility_criteria, application_start_date, application_end_date)
       VALUES ($1, $2, $3, $4, $5) RETURNING scholarship_id`,
      [s.name, s.description, s.eligibility, s.start, s.end]
    );
    await saveRequirements(db, ins.rows[0].scholarship_id, s);
    return ins.rows[0].scholarship_id;
  });
  res.status(201).json({ scholarship_id: newId });
}));

router.put('/scholarships/:id', requireStaff, wrap(async (req, res) => {
  const s = readScholarship(req.body);
  const id = Number(req.params.id);
  await withTx(async (db) => {
    const exists = await db.query('SELECT 1 FROM scholarships WHERE scholarship_id = $1', [id]);
    if (exists.rows.length === 0) throw new HttpError(404, 'Scholarship not found');

    const dupe = await db.query(
      'SELECT 1 FROM scholarships WHERE LOWER(scholarship_name) = LOWER($1) AND scholarship_id <> $2',
      [s.name, id]
    );
    if (dupe.rows.length > 0) throw new HttpError(409, 'A scholarship with that name already exists');

    await db.query(
      `UPDATE scholarships
       SET scholarship_name = $1, description = $2, eligibility_criteria = $3,
           application_start_date = $4, application_end_date = $5
       WHERE scholarship_id = $6`,
      [s.name, s.description, s.eligibility, s.start, s.end, id]
    );
    await db.query('DELETE FROM scholarship_requirement WHERE scholarship_id = $1', [id]);
    await saveRequirements(db, id, s);
  });
  res.json({ message: 'Scholarship updated' });
}));

router.delete('/scholarships/:id', requireAdmin, wrap(async (req, res) => {
  const used = await pool.query('SELECT COUNT(*) AS n FROM applications WHERE scholarship_id = $1', [req.params.id]);
  const n = used.rows[0].n;
  if (n > 0) {
    throw new HttpError(409, `Cannot delete: ${n} application${n === 1 ? '' : 's'} already use this scholarship`);
  }
  const result = await pool.query('DELETE FROM scholarships WHERE scholarship_id = $1', [req.params.id]);
  if (result.rowCount === 0) throw new HttpError(404, 'Scholarship not found');
  res.json({ message: 'Scholarship deleted' });
}));

// ---------- Requirement types ----------
router.get('/requirements', requireStaff, wrap(async (req, res) => {
  const { rows } = await pool.query(
    'SELECT requirement_id, requirement_name, description FROM requirement_type ORDER BY requirement_name'
  );
  res.json(rows);
}));

router.post('/requirements', requireStaff, wrap(async (req, res) => {
  const name = str(req.body.requirement_name);
  const description = str(req.body.description) || null;
  if (!name) throw invalid({ requirement_name: 'Requirement name is required' });
  try {
    const ins = await pool.query(
      'INSERT INTO requirement_type (requirement_name, description) VALUES ($1, $2) RETURNING requirement_id',
      [name, description]
    );
    res.status(201).json({ requirement_id: ins.rows[0].requirement_id });
  } catch (err) {
    if (err.code === '23505') throw new HttpError(409, 'That requirement already exists');
    throw err;
  }
}));

// ---------- Academic terms ----------
const SEMESTERS = ['1st Semester', '2nd Semester', 'Summer'];

function readTerm(body) {
  const academic_year = str(body.academic_year);
  const semester = str(body.semester);
  const start = str(body.start_date);
  const end = str(body.end_date);

  const fields = {};
  const m = /^(\d{4})-(\d{4})$/.exec(academic_year);
  if (!m || Number(m[2]) !== Number(m[1]) + 1) fields.academic_year = 'Academic year must look like 2026-2027';
  if (!SEMESTERS.includes(semester)) fields.semester = 'Choose a semester from the list';
  if (!dateOk(start)) fields.start_date = 'Enter a valid start date';
  if (!dateOk(end)) fields.end_date = 'Enter a valid end date';
  if (!fields.start_date && !fields.end_date && end < start) {
    fields.end_date = 'End date cannot be before the start date';
  }
  if (Object.keys(fields).length) throw invalid(fields);
  return { academic_year, semester, start, end };
}

async function termConflict(t, ignoreId) {
  const same = await pool.query(
    'SELECT 1 FROM academic_term WHERE academic_year = $1 AND semester = $2 AND term_id <> $3',
    [t.academic_year, t.semester, ignoreId]
  );
  if (same.rows.length > 0) return 'That term already exists';

  const overlap = await pool.query(
    `SELECT academic_year, semester FROM academic_term
     WHERE start_date <= $1 AND end_date >= $2 AND term_id <> $3`,
    [t.end, t.start, ignoreId]
  );
  if (overlap.rows.length > 0) {
    return `Dates overlap with ${overlap.rows[0].academic_year} ${overlap.rows[0].semester}`;
  }
  return null;
}

router.get('/terms', wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT t.term_id, t.academic_year, t.semester, t.start_date, t.end_date,
            (CURRENT_DATE BETWEEN t.start_date AND t.end_date) AS is_current,
            (CURRENT_DATE > t.end_date) AS is_past,
            (SELECT COUNT(*) FROM applications a WHERE a.term_id = t.term_id) AS applications
     FROM academic_term t
     ORDER BY t.start_date DESC`
  );
  res.json(rows);
}));

router.post('/terms', requireStaff, wrap(async (req, res) => {
  const t = readTerm(req.body);
  const conflict = await termConflict(t, 0);
  if (conflict) throw new HttpError(409, conflict);
  await pool.query(
    'INSERT INTO academic_term (academic_year, semester, start_date, end_date) VALUES ($1, $2, $3, $4)',
    [t.academic_year, t.semester, t.start, t.end]
  );
  res.status(201).json({ message: 'Term created' });
}));

router.put('/terms/:id', requireStaff, wrap(async (req, res) => {
  const t = readTerm(req.body);
  const id = Number(req.params.id);
  const found = await pool.query('SELECT 1 FROM academic_term WHERE term_id = $1', [id]);
  if (found.rows.length === 0) throw new HttpError(404, 'Term not found');
  const conflict = await termConflict(t, id);
  if (conflict) throw new HttpError(409, conflict);
  await pool.query(
    `UPDATE academic_term SET academic_year = $1, semester = $2, start_date = $3, end_date = $4
     WHERE term_id = $5`,
    [t.academic_year, t.semester, t.start, t.end, id]
  );
  res.json({ message: 'Term updated' });
}));

router.delete('/terms/:id', requireStaff, wrap(async (req, res) => {
  const used = await pool.query('SELECT COUNT(*) AS n FROM applications WHERE term_id = $1', [req.params.id]);
  const n = used.rows[0].n;
  if (n > 0) {
    throw new HttpError(409, `Cannot delete: ${n} application${n === 1 ? '' : 's'} belong to this term`);
  }
  const result = await pool.query('DELETE FROM academic_term WHERE term_id = $1', [req.params.id]);
  if (result.rowCount === 0) throw new HttpError(404, 'Term not found');
  res.json({ message: 'Term deleted' });
}));

export default router;
