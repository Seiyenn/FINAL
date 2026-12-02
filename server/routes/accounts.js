import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import COURSES from '../courses.js';
import {
  HttpError, invalid, wrap, withTx, str, emailOk, phoneOk, idParam,
  requireLogin, requireAdmin, isStudent,
} from '../util.js';

const router = Router();
idParam(router);

router.get('/courses', (req, res) => res.json(COURSES));

// ---------- Creating accounts ----------
async function createStudent(body) {
  const f = {};
  const student_number = str(body.student_number);
  const first_name = str(body.first_name);
  const middle_name = str(body.middle_name) || null;
  const last_name = str(body.last_name);
  const email = str(body.email);
  const contact_number = str(body.contact_number) || null;
  const course = str(body.course);
  const year_level = Number(body.year_level);
  const password = typeof body.password === 'string' ? body.password : '';

  if (!/^[A-Za-z0-9-]{3,30}$/.test(student_number)) f.student_number = 'Student ID can only use letters, numbers and dashes (3 to 30 characters)';
  if (!first_name) f.first_name = 'First name is required';
  if (!last_name) f.last_name = 'Last name is required';
  if (!emailOk(email)) f.email = 'Enter a valid email address';
  if (contact_number && !phoneOk(contact_number)) f.contact_number = 'Enter a valid contact number';
  if (!COURSES.includes(course)) f.course = 'Please choose a course from the list';
  if (!Number.isInteger(year_level) || year_level < 1 || year_level > 4) f.year_level = 'Year level must be 1 to 4';
  if (password.length < 8) f.password = 'Password must be at least 8 characters';
  if (Object.keys(f).length) throw invalid(f);

  const clash = await pool.query('SELECT 1 FROM osas_staff WHERE username = $1', [student_number]);
  if (clash.rowCount > 0) throw new HttpError(409, 'That ID is already in use');

  const hash = await bcrypt.hash(password, 10);
  try {
    await pool.query(
      `INSERT INTO students
       (student_number, first_name, middle_name, last_name, email, contact_number,
        course, year_level, registration_date, password_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_DATE, $9)`,
      [student_number, first_name, middle_name, last_name, email, contact_number, course, year_level, hash]
    );
  } catch (err) {
    if (err.code === '23505') throw new HttpError(409, 'Student ID or email is already registered');
    throw err;
  }
}

// Public: students register themselves
router.post('/register', wrap(async (req, res) => {
  await createStudent(req.body);
  res.status(201).json({ message: 'Student account created' });
}));

// Admin: create a student account
router.post('/students', requireAdmin, wrap(async (req, res) => {
  await createStudent(req.body);
  res.status(201).json({ message: 'Student account created' });
}));

// Admin: create a staff account
router.post('/staff', requireAdmin, wrap(async (req, res) => {
  const f = {};
  const first_name = str(req.body.first_name);
  const last_name = str(req.body.last_name);
  const position = str(req.body.position);
  const email = str(req.body.email);
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!first_name) f.first_name = 'First name is required';
  if (!last_name) f.last_name = 'Last name is required';
  if (!position) f.position = 'Position is required';
  if (!emailOk(email)) f.email = 'Enter a valid email address';
  if (password.length < 8) f.password = 'Password must be at least 8 characters';
  if (Object.keys(f).length) throw invalid(f);

  const hash = await bcrypt.hash(password, 10);
  try {
    // the username column is required by the table, so it mirrors the email
    await pool.query(
      `INSERT INTO osas_staff (first_name, last_name, position, email, username, password_hash, role)
       VALUES ($1, $2, $3, $4, $4, $5, 'Staff')`,
      [first_name, last_name, position, email, hash]
    );
  } catch (err) {
    if (err.code === '23505') throw new HttpError(409, 'A staff account with that email already exists');
    throw err;
  }
  res.status(201).json({ message: 'Staff account created' });
}));

// ---------- Admin: list, delete, reset password ----------
router.get('/students', requireAdmin, wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT student_id, student_number, first_name, middle_name, last_name,
            email, contact_number, course, year_level
     FROM students ORDER BY last_name`
  );
  res.json(rows);
}));

router.get('/staff', requireAdmin, wrap(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT staff_id, first_name, last_name, position, email, role
     FROM osas_staff WHERE role <> 'Admin' ORDER BY staff_id`
  );
  res.json(rows);
}));

router.delete('/staff/:id', requireAdmin, wrap(async (req, res) => {
  const id = Number(req.params.id);
  const target = await pool.query('SELECT role FROM osas_staff WHERE staff_id = $1', [id]);
  if (target.rowCount === 0) throw new HttpError(404, 'Staff not found');
  if (target.rows[0].role === 'Admin') throw new HttpError(403, 'Admin accounts cannot be deleted');

  await withTx(async (db) => {
    // history rows must keep a staff id, so they move to the admin doing the delete
    await db.query('UPDATE application_status_history SET updated_by = $1 WHERE updated_by = $2', [req.user.staff_id, id]);
    await db.query('DELETE FROM osas_staff WHERE staff_id = $1', [id]);
  });
  res.status(204).end();
}));

router.delete('/students/:id', requireAdmin, wrap(async (req, res) => {
  await withTx(async (db) => {
    // documents and history go with the applications (ON DELETE CASCADE)
    await db.query('DELETE FROM applications WHERE student_id = $1', [Number(req.params.id)]);
    const r = await db.query('DELETE FROM students WHERE student_id = $1', [Number(req.params.id)]);
    if (r.rowCount === 0) throw new HttpError(404, 'Student not found');
  });
  res.status(204).end();
}));

router.put('/students/:id/password', requireAdmin, wrap(async (req, res) => {
  const pw = typeof req.body.new_password === 'string' ? req.body.new_password : '';
  if (pw.length < 8) throw invalid({ new_password: 'Password must be at least 8 characters' });
  const hash = await bcrypt.hash(pw, 10);
  const r = await pool.query('UPDATE students SET password_hash = $1 WHERE student_id = $2', [hash, Number(req.params.id)]);
  if (r.rowCount === 0) throw new HttpError(404, 'Student not found');
  res.json({ message: 'Password reset' });
}));

router.put('/staff/:id/password', requireAdmin, wrap(async (req, res) => {
  const pw = typeof req.body.new_password === 'string' ? req.body.new_password : '';
  if (pw.length < 8) throw invalid({ new_password: 'Password must be at least 8 characters' });
  const hash = await bcrypt.hash(pw, 10);
  const r = await pool.query(
    "UPDATE osas_staff SET password_hash = $1 WHERE staff_id = $2 AND role <> 'Admin'",
    [hash, Number(req.params.id)]
  );
  if (r.rowCount === 0) throw new HttpError(404, 'Staff not found');
  res.json({ message: 'Password reset' });
}));

// ---------- Login: staff by email, admin by username, students by student ID ----------
router.post('/login', wrap(async (req, res) => {
  const id = str(req.body.id);
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const type = req.body.type === 'staff' ? 'staff' : 'student';
  const wrong = new HttpError(401, 'Wrong login or password');
  if (!id || !password) throw wrong;

  const staffRows = type === 'staff'
    ? await pool.query(
        `SELECT * FROM osas_staff
         WHERE (role = 'Admin' AND username = $1) OR (role <> 'Admin' AND email = $1)`,
        [id]
      )
    : await pool.query("SELECT * FROM osas_staff WHERE role = 'Admin' AND username = $1", [id]);

  const staff = staffRows.rows[0];
  if (staff) {
    if (!(await bcrypt.compare(password, staff.password_hash))) throw wrong;
    const token = jwt.sign({ staff_id: staff.staff_id, role: staff.role }, process.env.JWT_SECRET, { expiresIn: '8h' });
    return res.json({ token, role: staff.role, name: `${staff.first_name} ${staff.last_name}`.trim() });
  }

  if (type === 'student') {
    const stu = (await pool.query('SELECT * FROM students WHERE student_number = $1', [id])).rows[0];
    if (stu && stu.password_hash && (await bcrypt.compare(password, stu.password_hash))) {
      const token = jwt.sign({ student_id: stu.student_id, role: 'Student' }, process.env.JWT_SECRET, { expiresIn: '8h' });
      return res.json({ token, role: 'Student', name: `${stu.first_name} ${stu.last_name}` });
    }
  }
  throw wrong;
}));

// ---------- Current user ----------
router.get('/me', requireLogin, wrap(async (req, res) => {
  if (!isStudent(req)) throw new HttpError(400, 'Students only');
  const { rows } = await pool.query(
    `SELECT student_id, student_number, first_name, middle_name, last_name, contact_number
     FROM students WHERE student_id = $1`,
    [req.user.student_id]
  );
  if (rows.length === 0) throw new HttpError(404, 'Student not found');
  res.json(rows[0]);
}));

router.get('/profile', requireLogin, wrap(async (req, res) => {
  if (isStudent(req)) {
    const { rows } = await pool.query(
      `SELECT student_number, first_name, middle_name, last_name, email,
              contact_number, course, year_level, registration_date
       FROM students WHERE student_id = $1`,
      [req.user.student_id]
    );
    if (rows.length === 0) throw new HttpError(404, 'Profile not found');
    return res.json({ role: 'Student', ...rows[0] });
  }
  const { rows } = await pool.query(
    'SELECT first_name, last_name, position, email, username FROM osas_staff WHERE staff_id = $1',
    [req.user.staff_id]
  );
  if (rows.length === 0) throw new HttpError(404, 'Profile not found');
  res.json({ role: req.user.role, ...rows[0] });
}));

router.put('/profile', requireLogin, wrap(async (req, res) => {
  try {
    if (isStudent(req)) {
      const f = {};
      const first_name = str(req.body.first_name);
      const middle_name = str(req.body.middle_name) || null;
      const last_name = str(req.body.last_name);
      const email = str(req.body.email);
      const contact_number = str(req.body.contact_number) || null;
      const course = str(req.body.course);
      const year_level = Number(req.body.year_level);
      if (!first_name) f.first_name = 'First name is required';
      if (!last_name) f.last_name = 'Last name is required';
      if (!emailOk(email)) f.email = 'Enter a valid email address';
      if (contact_number && !phoneOk(contact_number)) f.contact_number = 'Enter a valid contact number';
      if (!COURSES.includes(course)) f.course = 'Please choose a course from the list';
      if (!Number.isInteger(year_level) || year_level < 1 || year_level > 4) f.year_level = 'Year level must be 1 to 4';
      if (Object.keys(f).length) throw invalid(f);

      await pool.query(
        `UPDATE students
         SET first_name = $1, middle_name = $2, last_name = $3, email = $4,
             contact_number = $5, course = $6, year_level = $7
         WHERE student_id = $8`,
        [first_name, middle_name, last_name, email, contact_number, course, year_level, req.user.student_id]
      );
      return res.json({ message: 'Profile updated' });
    }

    // Staff and admin
    const f = {};
    const first_name = str(req.body.first_name);
    const last_name = str(req.body.last_name);
    const email = str(req.body.email);
    if (!first_name) f.first_name = 'First name is required';
    if (req.user.role !== 'Admin' && !last_name) f.last_name = 'Last name is required';
    if (!emailOk(email)) f.email = 'Enter a valid email address';
    if (Object.keys(f).length) throw invalid(f);

    // staff log in with their email, so their username follows it
    await pool.query(
      `UPDATE osas_staff
       SET first_name = $1, last_name = $2, email = $3,
           username = CASE WHEN role = 'Admin' THEN username ELSE $3 END
       WHERE staff_id = $4`,
      [first_name, last_name, email, req.user.staff_id]
    );
    res.json({ message: 'Profile updated' });
  } catch (err) {
    if (err.code === '23505') throw new HttpError(409, 'That email is already in use');
    throw err;
  }
}));

router.put('/profile/password', requireLogin, wrap(async (req, res) => {
  const current = typeof req.body.current_password === 'string' ? req.body.current_password : '';
  const next = typeof req.body.new_password === 'string' ? req.body.new_password : '';
  const f = {};
  if (!current) f.current_password = 'Enter your current password';
  if (next.length < 8) f.new_password = 'New password must be at least 8 characters';
  if (Object.keys(f).length) throw invalid(f);

  const student = isStudent(req);
  const found = student
    ? await pool.query('SELECT password_hash FROM students WHERE student_id = $1', [req.user.student_id])
    : await pool.query('SELECT password_hash FROM osas_staff WHERE staff_id = $1', [req.user.staff_id]);
  if (found.rowCount === 0 || !(await bcrypt.compare(current, found.rows[0].password_hash))) {
    throw invalid({ current_password: 'Current password is incorrect' });
  }

  const hash = await bcrypt.hash(next, 10);
  if (student) {
    await pool.query('UPDATE students SET password_hash = $1 WHERE student_id = $2', [hash, req.user.student_id]);
  } else {
    await pool.query('UPDATE osas_staff SET password_hash = $1 WHERE staff_id = $2', [hash, req.user.staff_id]);
  }
  res.json({ message: 'Password changed' });
}));

export default router;
