import { Router } from 'express';
import pool from '../db.js';
import {
  HttpError, invalid, wrap, withTx, str, phoneOk, parseId, idParam,
  requireLogin, requireStaff, requireStudentOrAdmin, isStudent,
} from '../util.js';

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

// Checks the scholarship window and picks the term. Students get stricter rules.
async function resolveTerm(db, scholarshipId, termId, strict) {
  const sch = await db.query(
    `SELECT (CURRENT_DATE BETWEEN application_start_date AND application_end_date) AS is_open
     FROM scholarships WHERE scholarship_id = $1`,
    [scholarshipId]
  );
  if (sch.rows.length === 0) throw new HttpError(404, 'Scholarship not found');
  if (!sch.rows[0].is_open && strict) {
    throw new HttpError(400, 'This scholarship is not open for applications');
  }

  if (termId) {
    const t = await db.query(
      'SELECT (CURRENT_DATE > end_date) AS is_past FROM academic_term WHERE term_id = $1',
      [termId]
    );
    if (t.rows.length === 0) throw new HttpError(400, 'Invalid academic term');
    if (t.rows[0].is_past && strict) {
      throw new HttpError(400, 'That academic term has already ended');
    }
    return termId;
  }

  const terms = await db.query(
    `SELECT term_id FROM academic_term
     ORDER BY (CURRENT_DATE BETWEEN start_date AND end_date) DESC, start_date DESC
     LIMIT 1`
  );
  if (terms.rows.length === 0) throw new HttpError(400, 'No academic term set up');
  return terms.rows[0].term_id;
}

async function assertNoDuplicate(db, studentId, scholarshipId, termId, ignoreId) {
  const { rows } = await db.query(
    `SELECT 1 FROM applications
     WHERE student_id = $1 AND scholarship_id = $2 AND term_id = $3 AND application_id <> $4`,
    [studentId, scholarshipId, termId, ignoreId]
  );
  if (rows.length > 0) throw new HttpError(409, 'Already applied for this scholarship this term');
}

// Pending -> Under Review -> Approved or Rejected, with a history line each time
async function changeStatus(db, id, status, remarks, staffId) {
  if (!STATUSES.includes(status)) throw invalid({ current_status: 'Invalid status' });
  if (status === 'Rejected' && !remarks) {
    throw invalid({ remarks: 'Remarks are required when rejecting an application' });
  }

  const cur = await db.query(
    'SELECT current_status FROM applications WHERE application_id = $1 FOR UPDATE',
    [id]
  );
  if (cur.rows.length === 0) throw new HttpError(404, 'Application not found');
  const current = cur.rows[0].current_status;

  if (!TRANSITIONS[current]?.includes(status)) {
    throw new HttpError(400, `Cannot change status from ${current} to ${status}`);
  }

  if (status === 'Approved') {
    const blocking = await db.query(
      `SELECT rt.requirement_name
       FROM applications a
       JOIN scholarship_requirement sr
         ON sr.scholarship_id = a.scholarship_id AND sr.is_mandatory
       JOIN requirement_type rt ON rt.requirement_id = sr.requirement_id
       WHERE a.application_id = $1
         AND NOT EXISTS (
           SELECT 1 FROM submitted_document d
           WHERE d.application_id = a.application_id
             AND d.requirement_id = sr.requirement_id
             AND d.verification_status = 'Verified')
       ORDER BY rt.requirement_name`,
      [id]
    );
    if (blocking.rows.length > 0) {
      const names = blocking.rows.map((b) => b.requirement_name).join(', ');
      throw new HttpError(
        400,
        `Cannot approve yet. These required documents are missing or not verified: ${names}`
      );
    }
  }

  const next = await db.query(
    `SELECT COALESCE(MAX(history_no), 0) + 1 AS next
     FROM application_status_history WHERE application_id = $1`,
    [id]
  );
  await db.query('UPDATE applications SET current_status = $1 WHERE application_id = $2', [status, id]);
  await db.query(
    `INSERT INTO application_status_history
     (application_id, history_no, status, remarks, updated_by, status_date)
     VALUES ($1, $2, $3, $4, $5, NOW())`,
    [id, next.rows[0].next, status, remarks || null, staffId]
  );
}

// ---------- List with search and filter ----------
// ?q=text (student, ID number, scholarship, year)  ?status=Pending
router.get('/applications', requireLogin, wrap(async (req, res) => {
  const status = str(req.query.status) || null;
  if (status && !STATUSES.includes(status)) throw invalid({ status: 'Unknown status' });
  const q = str(req.query.q);
  const like = q ? `%${q.replace(/[\\%_]/g, '\\$&')}%` : null;
  const studentId = isStudent(req) ? req.user.student_id : null;

  const { rows } = await pool.query(
    `SELECT a.application_id, a.student_id, a.scholarship_id, a.term_id,
            a.submission_date, a.current_status, a.notes,
            s.student_number,
            s.first_name || ' ' || s.last_name AS student_name,
            sch.scholarship_name, t.academic_year, t.semester,
            (SELECT h.remarks FROM application_status_history h
             WHERE h.application_id = a.application_id
             ORDER BY h.history_no DESC LIMIT 1) AS latest_remark,
            (SELECT h.status_date FROM application_status_history h
             WHERE h.application_id = a.application_id
             ORDER BY h.history_no DESC LIMIT 1) AS latest_update,
            ((SELECT COALESCE(MAX(h.history_no), 0)
              FROM application_status_history h
              WHERE h.application_id = a.application_id) > a.student_seen_no) AS has_update
     FROM applications a
     JOIN students s ON s.student_id = a.student_id
     JOIN scholarships sch ON sch.scholarship_id = a.scholarship_id
     JOIN academic_term t ON t.term_id = a.term_id
     WHERE ($1::int IS NULL OR a.student_id = $1)
       AND ($2::text IS NULL OR a.current_status = $2)
       AND ($3::text IS NULL OR s.first_name || ' ' || s.last_name ILIKE $3
            OR s.student_number ILIKE $3 OR sch.scholarship_name ILIKE $3
            OR t.academic_year ILIKE $3)
     ORDER BY a.submission_date DESC`,
    [studentId, status, like]
  );
  res.json(rows);
}));

// ---------- View one ----------
router.get('/applications/:id', requireLogin, wrap(async (req, res) => {
  const id = Number(req.params.id);
  const app = await getApplication(pool, id);
  if (!app || (isStudent(req) && app.student_id !== req.user.student_id)) {
    throw new HttpError(404, 'Application not found');
  }

  const documents = await pool.query(
    `SELECT d.document_id, rt.requirement_name, d.file_name,
            d.submission_date, d.verification_status, d.rejection_reason
     FROM submitted_document d
     JOIN requirement_type rt ON rt.requirement_id = d.requirement_id
     WHERE d.application_id = $1`,
    [id]
  );
  const history = await pool.query(
    `SELECT h.history_no, h.status, h.remarks, h.status_date,
            st.first_name || ' ' || st.last_name AS updated_by
     FROM application_status_history h
     JOIN osas_staff st ON st.staff_id = h.updated_by
     WHERE h.application_id = $1
     ORDER BY h.history_no`,
    [id]
  );

  if (isStudent(req)) {
    const last = history.rows.length ? history.rows[history.rows.length - 1].history_no : 1;
    await pool.query('UPDATE applications SET student_seen_no = $1 WHERE application_id = $2', [last, id]);
  }
  res.json({ ...app, documents: documents.rows, history: history.rows });
}));

router.get('/applications/:id/requirements', requireLogin, wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT rt.requirement_id, rt.requirement_name
     FROM applications a
     JOIN scholarship_requirement sr ON sr.scholarship_id = a.scholarship_id
     JOIN requirement_type rt ON rt.requirement_id = sr.requirement_id
     WHERE a.application_id = $1`,
    [req.params.id]
  );
  res.json(rows);
}));

// ---------- Add (students for themselves, admin for any student) ----------
router.post('/applications', requireStudentOrAdmin, wrap(async (req, res) => {
  const studentId = isStudent(req) ? req.user.student_id : parseId(req.body.student_id);
  const scholarshipId = parseId(req.body.scholarship_id);
  const termId = req.body.term_id ? parseId(req.body.term_id) : null;
  const notes = str(req.body.notes) || null;
  const contact = str(req.body.contact_number) || null;

  const fields = {};
  if (!studentId) fields.student_id = 'Please select a student';
  if (!scholarshipId) fields.scholarship_id = 'Please select a scholarship';
  if (req.body.term_id && !termId) fields.term_id = 'Invalid academic term';
  if (notes && notes.length > 1000) fields.notes = 'Notes must be 1000 characters or less';
  if (contact && !phoneOk(contact)) fields.contact_number = 'Enter a valid contact number';
  if (Object.keys(fields).length) throw invalid(fields);

  const created = await withTx(async (db) => {
    const stu = await db.query('SELECT 1 FROM students WHERE student_id = $1', [studentId]);
    if (stu.rows.length === 0) throw new HttpError(400, 'Student not found');

    const term = await resolveTerm(db, scholarshipId, termId, isStudent(req));
    await assertNoDuplicate(db, studentId, scholarshipId, term, 0);

    const ins = await db.query(
      `INSERT INTO applications
       (student_id, scholarship_id, term_id, submission_date, current_status, notes)
       VALUES ($1, $2, $3, NOW(), 'Pending', $4)
       RETURNING application_id`,
      [studentId, scholarshipId, term, notes]
    );
    const newId = ins.rows[0].application_id;

    // history needs a staff id, so the first admin account is used
    await db.query(
      `INSERT INTO application_status_history
       (application_id, history_no, status, remarks, updated_by, status_date)
       VALUES ($1, 1, 'Pending', 'Application submitted',
               (SELECT staff_id FROM osas_staff WHERE role = 'Admin' ORDER BY staff_id LIMIT 1),
               NOW())`,
      [newId]
    );
    if (contact) {
      await db.query('UPDATE students SET contact_number = $1 WHERE student_id = $2', [contact, studentId]);
    }
    return getApplication(db, newId);
  });
  res.status(201).json(created);
}));

// ---------- Edit ----------
// Student: own Pending application (scholarship, term, notes)
// Staff: notes and status    Admin: everything
router.put('/applications/:id', requireLogin, wrap(async (req, res) => {
  const id = Number(req.params.id);
  const role = req.user.role;
  const canEditCore = role === 'Student' || role === 'Admin';
  const canEditStatus = role === 'Staff' || role === 'Admin';

  const notes = str(req.body.notes) || null;
  const newStatus = str(req.body.current_status);
  const remarks = str(req.body.remarks) || null;
  const scholarshipIn = parseId(req.body.scholarship_id);
  const termIn = parseId(req.body.term_id);
  const studentIn = parseId(req.body.student_id);

  const fields = {};
  if (canEditCore && !scholarshipIn) fields.scholarship_id = 'Please select a scholarship';
  if (canEditCore && !termIn) fields.term_id = 'Please select an academic term';
  if (role === 'Admin' && !studentIn) fields.student_id = 'Please select a student';
  if (notes && notes.length > 1000) fields.notes = 'Notes must be 1000 characters or less';
  if (newStatus && !STATUSES.includes(newStatus)) fields.current_status = 'Invalid status';
  if (Object.keys(fields).length) throw invalid(fields);

  const updated = await withTx(async (db) => {
    const found = await db.query('SELECT * FROM applications WHERE application_id = $1 FOR UPDATE', [id]);
    const cur = found.rows[0];
    if (!cur || (role === 'Student' && cur.student_id !== req.user.student_id)) {
      throw new HttpError(404, 'Application not found');
    }
    if (role === 'Student' && cur.current_status !== 'Pending') {
      throw new HttpError(400, 'Only pending applications can be edited');
    }

    const studentId = role === 'Admin' ? studentIn : cur.student_id;
    const scholarshipId = canEditCore ? scholarshipIn : cur.scholarship_id;
    let termId = canEditCore ? termIn : cur.term_id;

    const changed = scholarshipId !== cur.scholarship_id || termId !== cur.term_id || studentId !== cur.student_id;
    if (changed) {
      if (scholarshipId !== cur.scholarship_id) {
        const docs = await db.query('SELECT 1 FROM submitted_document WHERE application_id = $1 LIMIT 1', [id]);
        if (docs.rows.length > 0) {
          throw new HttpError(400, 'The scholarship cannot be changed after documents are uploaded');
        }
      }
      const stu = await db.query('SELECT 1 FROM students WHERE student_id = $1', [studentId]);
      if (stu.rows.length === 0) throw new HttpError(400, 'Student not found');
      termId = await resolveTerm(db, scholarshipId, termId, role === 'Student');
      await assertNoDuplicate(db, studentId, scholarshipId, termId, id);
    }

    await db.query(
      `UPDATE applications
       SET student_id = $1, scholarship_id = $2, term_id = $3, notes = $4
       WHERE application_id = $5`,
      [studentId, scholarshipId, termId, notes, id]
    );

    if (canEditStatus && newStatus && newStatus !== cur.current_status) {
      await changeStatus(db, id, newStatus, remarks, req.user.staff_id);
    }
    return getApplication(db, id);
  });
  res.json(updated);
}));

// Staff status buttons use this one
router.put('/applications/:id/status', requireStaff, wrap(async (req, res) => {
  await withTx((db) =>
    changeStatus(db, Number(req.params.id), str(req.body.status), str(req.body.remarks) || null, req.user.staff_id)
  );
  res.json({ message: 'Status updated' });
}));

// ---------- Delete (admin: any, student: withdraw own Pending) ----------
router.delete('/applications/:id', requireStudentOrAdmin, wrap(async (req, res) => {
  const id = Number(req.params.id);
  const found = await pool.query(
    'SELECT student_id, current_status FROM applications WHERE application_id = $1',
    [id]
  );
  const app = found.rows[0];
  if (!app || (isStudent(req) && app.student_id !== req.user.student_id)) {
    throw new HttpError(404, 'Application not found');
  }
  if (isStudent(req) && app.current_status !== 'Pending') {
    throw new HttpError(400, 'Only pending applications can be withdrawn');
  }
  // documents and history are removed by the database (ON DELETE CASCADE)
  await pool.query('DELETE FROM applications WHERE application_id = $1', [id]);
  res.status(204).end();
}));

export default router;
