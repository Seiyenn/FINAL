import { Router } from 'express';
import pool from '../db.js';
import { HttpError, invalid, wrap, withTx, str, parseId, idParam, STUDENT_ID } from '../util.js';

// Applications of the signed-in student: list, view, add, edit, delete
const router = Router();
idParam(router);

// Allowed values for the status filter
const STATUSES = ['Pending', 'Under Review', 'Approved', 'Rejected'];
// Allowed values for the financial need field
const NEEDS = ['Low', 'Medium', 'High'];

// One application with the names (not just IDs) of its scholarship and term
async function getApplication(db, id) {
  const { rows } = await db.query(
    `SELECT a.application_id, a.student_id, a.scholarship_id, a.term_id,
            a.submission_date, a.current_status, a.notes,
            a.contact_number, a.gwa, a.financial_need,
            s.student_number,
            s.first_name || ' ' || s.last_name AS student_name,
            sch.scholarship_name, t.academic_year, t.semester
     FROM applications a
     JOIN students s ON s.student_id = a.student_id
     JOIN scholarships sch ON sch.scholarship_id = a.scholarship_id
     JOIN academic_term t ON t.term_id = a.term_id
     WHERE a.application_id = $1 AND a.student_id = $2`,
    [id, STUDENT_ID]
  );
  return rows[0];
}

// Reads and checks the form fields (shared by add and edit)
function readApplication(body) {
  const a = {
    scholarship_id: parseId(body.scholarship_id),
    term_id: parseId(body.term_id),
    contact_number: str(body.contact_number),
    gwa: str(body.gwa),
    financial_need: str(body.financial_need),
    notes: str(body.notes) || null,
  };
  const f = {};
  if (!a.scholarship_id) f.scholarship_id = 'Please select a scholarship';
  if (!a.term_id) f.term_id = 'Please select an academic term';
  if (!a.contact_number) f.contact_number = 'Contact number is required';
  else if (!/^[0-9+\-\s()]{7,20}$/.test(a.contact_number)) {
    f.contact_number = 'Enter a valid contact number (7 to 20 digits)';
  }
  if (!a.gwa) f.gwa = 'GWA is required';
  else if (!/^\d(\.\d{1,2})?$/.test(a.gwa) || Number(a.gwa) < 1 || Number(a.gwa) > 5) {
    f.gwa = 'GWA must be a number from 1.00 to 5.00';
  }
  if (!NEEDS.includes(a.financial_need)) f.financial_need = 'Please choose a financial need level';
  if (a.notes && a.notes.length > 1000) f.notes = 'Notes must be 1000 characters or less';
  if (Object.keys(f).length) throw invalid(f);
  return a;
}

// Business rules: the scholarship must be open and the term must not be over
async function checkRules(db, a, current) {
  const f = {};
  if (!current || current.scholarship_id !== a.scholarship_id) {
    const r = await db.query(
      `SELECT (CURRENT_DATE BETWEEN application_start_date AND application_end_date) AS is_open
       FROM scholarships WHERE scholarship_id = $1`,
      [a.scholarship_id]
    );
    if (r.rows.length === 0) f.scholarship_id = 'That scholarship does not exist';
    else if (!r.rows[0].is_open) f.scholarship_id = 'This scholarship is not open for applications';
  }
  if (!current || current.term_id !== a.term_id) {
    const r = await db.query(
      'SELECT (CURRENT_DATE > end_date) AS is_past FROM academic_term WHERE term_id = $1',
      [a.term_id]
    );
    if (r.rows.length === 0) f.term_id = 'That academic term does not exist';
    else if (r.rows[0].is_past) f.term_id = 'That academic term has already ended';
  }
  if (Object.keys(f).length) throw invalid(f);

  const dup = await db.query(
    `SELECT 1 FROM applications
     WHERE student_id = $1 AND scholarship_id = $2 AND term_id = $3 AND application_id <> $4`,
    [STUDENT_ID, a.scholarship_id, a.term_id, current ? current.application_id : 0]
  );
  if (dup.rows.length > 0) {
    throw new HttpError(409, 'You already applied for this scholarship in this term');
  }
}

// The history table needs a staff id, so the first admin account is used
async function addHistory(db, id, status, remarks) {
  await db.query(
    `INSERT INTO application_status_history
     (application_id, history_no, status, remarks, updated_by, status_date)
     VALUES ($1,
             (SELECT COALESCE(MAX(history_no), 0) + 1
              FROM application_status_history WHERE application_id = $1),
             $2, $3,
             (SELECT staff_id FROM osas_staff WHERE role = 'Admin' ORDER BY staff_id LIMIT 1),
             NOW())`,
    [id, status, remarks]
  );
}

// ---------- List with search and filter ----------
// ?q=text (scholarship, year, term)  ?status=Pending
// GET /api/applications: the student's applications, newest first
router.get('/applications', wrap(async (req, res) => {
  const status = str(req.query.status) || null;
  if (status && !STATUSES.includes(status)) throw invalid({ status: 'Unknown status' });
  const q = str(req.query.q);
  const like = q ? `%${q.replace(/[\\%_]/g, '\\$&')}%` : null;

  const { rows } = await pool.query(
    `SELECT a.application_id, a.scholarship_id, a.term_id,
            a.submission_date, a.current_status, a.notes,
            sch.scholarship_name, t.academic_year, t.semester
     FROM applications a
     JOIN scholarships sch ON sch.scholarship_id = a.scholarship_id
     JOIN academic_term t ON t.term_id = a.term_id
     WHERE a.student_id = $1
       AND ($2::text IS NULL OR a.current_status = $2)
       AND ($3::text IS NULL OR sch.scholarship_name ILIKE $3
            OR t.academic_year ILIKE $3 OR t.semester ILIKE $3
            OR a.notes ILIKE $3)
     ORDER BY a.submission_date DESC`,
    [STUDENT_ID, status, like]
  );
  res.json(rows);
}));

// ---------- View one ----------
// GET /api/applications/:id: one application with its status history and required documents (404 if it is not the student's)
router.get('/applications/:id', wrap(async (req, res) => {
  const id = Number(req.params.id);
  const app = await getApplication(pool, id);
  if (!app) throw new HttpError(404, 'Application not found');

  const history = await pool.query(
    `SELECT history_no, status, remarks, status_date
     FROM application_status_history
     WHERE application_id = $1 ORDER BY history_no`,
    [id]
  );
  const requirements = await pool.query(
    `SELECT rt.requirement_name, sr.is_mandatory
     FROM scholarship_requirement sr
     JOIN requirement_type rt ON rt.requirement_id = sr.requirement_id
     WHERE sr.scholarship_id = $1
     ORDER BY sr.is_mandatory DESC, rt.requirement_name`,
    [app.scholarship_id]
  );
  res.json({ ...app, history: history.rows, requirements: requirements.rows });
}));

// ---------- Add ----------
// POST /api/applications: check the form and the rules, then save the application as Pending with its first history entry (all in one transaction)
router.post('/applications', wrap(async (req, res) => {
  const a = readApplication(req.body);
  const created = await withTx(async (db) => {
    await checkRules(db, a, null);
    const ins = await db.query(
      `INSERT INTO applications
       (student_id, scholarship_id, term_id, submission_date, current_status,
        notes, contact_number, gwa, financial_need)
       VALUES ($1, $2, $3, NOW(), 'Pending', $4, $5, $6, $7)
       RETURNING application_id`,
      [STUDENT_ID, a.scholarship_id, a.term_id, a.notes, a.contact_number, a.gwa, a.financial_need]
    );
    const id = ins.rows[0].application_id;
    await addHistory(db, id, 'Pending', 'Application submitted');
    return getApplication(db, id);
  });
  res.status(201).json(created);
}));

// ---------- Edit (only while Pending) ----------
// PUT /api/applications/:id: change the fields of a Pending application
router.put('/applications/:id', wrap(async (req, res) => {
  const id = Number(req.params.id);
  const a = readApplication(req.body);

  const updated = await withTx(async (db) => {
    const found = await db.query(
      `SELECT application_id, scholarship_id, term_id, current_status
       FROM applications WHERE application_id = $1 AND student_id = $2 FOR UPDATE`,
      [id, STUDENT_ID]
    );
    if (found.rows.length === 0) throw new HttpError(404, 'Application not found');
    if (found.rows[0].current_status !== 'Pending') {
      throw new HttpError(400, 'Only pending applications can be edited');
    }
    await checkRules(db, a, found.rows[0]);
    await db.query(
      `UPDATE applications
       SET scholarship_id = $1, term_id = $2, notes = $3,
           contact_number = $4, gwa = $5, financial_need = $6
       WHERE application_id = $7`,
      [a.scholarship_id, a.term_id, a.notes, a.contact_number, a.gwa, a.financial_need, id]
    );
    return getApplication(db, id);
  });
  res.json(updated);
}));

// ---------- Delete / withdraw (only while Pending) ----------
// DELETE /api/applications/:id: remove a Pending application (204, no body)
router.delete('/applications/:id', wrap(async (req, res) => {
  const id = Number(req.params.id);
  const found = await pool.query(
    'SELECT current_status FROM applications WHERE application_id = $1 AND student_id = $2',
    [id, STUDENT_ID]
  );
  if (found.rows.length === 0) throw new HttpError(404, 'Application not found');
  if (found.rows[0].current_status !== 'Pending') {
    throw new HttpError(400, 'Only pending applications can be deleted');
  }
  // history rows go with the application (ON DELETE CASCADE)
  await pool.query('DELETE FROM applications WHERE application_id = $1 AND student_id = $2', [id, STUDENT_ID]);
  res.status(204).end();
}));

export default router;
