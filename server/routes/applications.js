import { Router } from 'express';
import pool from '../db.js';
import { HttpError, invalid, wrap, withTx, str, parseId, idParam } from '../util.js';

const router = Router();
idParam(router);

const STATUSES = ['Pending', 'Under Review', 'Approved', 'Rejected'];
const TRANSITIONS = { Pending: ['Under Review'], 'Under Review': ['Approved', 'Rejected'] };

// One application with the names (not just IDs) of its student, scholarship and term
async function getApplication(db, id) {
  const { rows } = await db.query(
    `SELECT a.application_id, a.student_id, a.scholarship_id, a.term_id,
            a.submission_date, a.current_status, a.notes,
            s.student_number,
            s.first_name || ' ' || s.last_name AS student_name,
            sch.scholarship_name, t.academic_year, t.semester
     FROM applications a
     JOIN students s ON s.student_id = a.student_id
     JOIN scholarships sch ON sch.scholarship_id = a.scholarship_id
     JOIN academic_term t ON t.term_id = a.term_id
     WHERE a.application_id = $1`,
    [id]
  );
  return rows[0];
}

// Reads and checks the form fields (shared by add and edit)
function readApplication(body) {
  const a = {
    student_id: parseId(body.student_id),
    scholarship_id: parseId(body.scholarship_id),
    term_id: parseId(body.term_id),
    notes: str(body.notes) || null,
  };
  const f = {};
  if (!a.student_id) f.student_id = 'Please select a student';
  if (!a.scholarship_id) f.scholarship_id = 'Please select a scholarship';
  if (!a.term_id) f.term_id = 'Please select an academic term';
  if (a.notes && a.notes.length > 1000) f.notes = 'Notes must be 1000 characters or less';
  if (Object.keys(f).length) throw invalid(f);
  return a;
}

// The chosen student, scholarship and term must really exist
async function checkRefs(db, a) {
  const { rows } = await db.query(
    `SELECT (SELECT COUNT(*) FROM students WHERE student_id = $1) AS s,
            (SELECT COUNT(*) FROM scholarships WHERE scholarship_id = $2) AS sch,
            (SELECT COUNT(*) FROM academic_term WHERE term_id = $3) AS t`,
    [a.student_id, a.scholarship_id, a.term_id]
  );
  const f = {};
  if (!rows[0].s) f.student_id = 'That student does not exist';
  if (!rows[0].sch) f.scholarship_id = 'That scholarship does not exist';
  if (!rows[0].t) f.term_id = 'That academic term does not exist';
  if (Object.keys(f).length) throw invalid(f);
}

async function assertNoDuplicate(db, a, ignoreId) {
  const { rows } = await db.query(
    `SELECT 1 FROM applications
     WHERE student_id = $1 AND scholarship_id = $2 AND term_id = $3
       AND application_id <> $4`,
    [a.student_id, a.scholarship_id, a.term_id, ignoreId]
  );
  if (rows.length > 0) {
    throw new HttpError(409, 'This student already applied for this scholarship in this term');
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
// ?q=text (student, ID number, scholarship, year)  ?status=Pending
router.get('/applications', wrap(async (req, res) => {
  const status = str(req.query.status) || null;
  if (status && !STATUSES.includes(status)) throw invalid({ status: 'Unknown status' });
  const q = str(req.query.q);
  const like = q ? `%${q.replace(/[\\%_]/g, '\\$&')}%` : null;

  const { rows } = await pool.query(
    `SELECT a.application_id, a.student_id, a.scholarship_id, a.term_id,
            a.submission_date, a.current_status, a.notes,
            s.student_number,
            s.first_name || ' ' || s.last_name AS student_name,
            sch.scholarship_name, t.academic_year, t.semester
     FROM applications a
     JOIN students s ON s.student_id = a.student_id
     JOIN scholarships sch ON sch.scholarship_id = a.scholarship_id
     JOIN academic_term t ON t.term_id = a.term_id
     WHERE ($1::text IS NULL OR a.current_status = $1)
       AND ($2::text IS NULL OR s.first_name || ' ' || s.last_name ILIKE $2
            OR s.student_number ILIKE $2 OR sch.scholarship_name ILIKE $2
            OR t.academic_year ILIKE $2)
     ORDER BY a.submission_date DESC`,
    [status, like]
  );
  res.json(rows);
}));

// ---------- View one ----------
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
  res.json({ ...app, history: history.rows });
}));

// ---------- Add ----------
router.post('/applications', wrap(async (req, res) => {
  const a = readApplication(req.body);
  const created = await withTx(async (db) => {
    await checkRefs(db, a);
    await assertNoDuplicate(db, a, 0);
    const ins = await db.query(
      `INSERT INTO applications
       (student_id, scholarship_id, term_id, submission_date, current_status, notes)
       VALUES ($1, $2, $3, NOW(), 'Pending', $4)
       RETURNING application_id`,
      [a.student_id, a.scholarship_id, a.term_id, a.notes]
    );
    const id = ins.rows[0].application_id;
    await addHistory(db, id, 'Pending', 'Application submitted');
    return getApplication(db, id);
  });
  res.status(201).json(created);
}));

// ---------- Edit ----------
router.put('/applications/:id', wrap(async (req, res) => {
  const id = Number(req.params.id);
  const a = readApplication(req.body);
  const newStatus = str(req.body.current_status);
  const remarks = str(req.body.remarks) || null;
  if (newStatus && !STATUSES.includes(newStatus)) throw invalid({ current_status: 'Invalid status' });

  const updated = await withTx(async (db) => {
    const found = await db.query(
      'SELECT current_status FROM applications WHERE application_id = $1 FOR UPDATE',
      [id]
    );
    if (found.rows.length === 0) throw new HttpError(404, 'Application not found');
    const current = found.rows[0].current_status;

    await checkRefs(db, a);
    await assertNoDuplicate(db, a, id);

    const changing = newStatus && newStatus !== current;
    if (changing) {
      if (!TRANSITIONS[current]?.includes(newStatus)) {
        throw invalid({ current_status: `Cannot change status from ${current} to ${newStatus}` });
      }
      if (newStatus === 'Rejected' && !remarks) {
        throw invalid({ remarks: 'Remarks are required when rejecting an application' });
      }
    }

    await db.query(
      `UPDATE applications
       SET student_id = $1, scholarship_id = $2, term_id = $3, notes = $4
       WHERE application_id = $5`,
      [a.student_id, a.scholarship_id, a.term_id, a.notes, id]
    );
    if (changing) {
      await db.query('UPDATE applications SET current_status = $1 WHERE application_id = $2', [newStatus, id]);
      await addHistory(db, id, newStatus, remarks);
    }
    return getApplication(db, id);
  });
  res.json(updated);
}));

// ---------- Delete ----------
router.delete('/applications/:id', wrap(async (req, res) => {
  // history rows go with the application (ON DELETE CASCADE)
  const r = await pool.query('DELETE FROM applications WHERE application_id = $1', [Number(req.params.id)]);
  if (r.rowCount === 0) throw new HttpError(404, 'Application not found');
  res.status(204).end();
}));

export default router;
