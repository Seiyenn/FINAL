import jwt from 'jsonwebtoken';
import pool from './db.js';

// ---------- Errors: always { error: "...", errors: ["..."] } ----------
export class HttpError extends Error {
  constructor(status, message, errors, fields) {
    super(message);
    this.status = status;
    this.errors = errors || [message];
    this.fields = fields;
  }
}

// fields = { first_name: 'First name is required', ... }
export function invalid(fields) {
  const msgs = Object.values(fields);
  return new HttpError(400, msgs.join('. '), msgs, fields);
}

export function fail(res, status, message, errors, fields) {
  const body = { error: message, errors: errors || [message] };
  if (fields) body.fields = fields;
  return res.status(status).json(body);
}

// Users get a short message; the details go to the server console only
export function handle(res, err) {
  if (err instanceof HttpError) return fail(res, err.status, err.message, err.errors, err.fields);
  if (err && err.code === '23505') return fail(res, 409, 'That record already exists');
  if (err && err.code === '23503') return fail(res, 409, 'That record is linked to other data');
  console.error(err);
  return fail(res, 500, 'Something went wrong. Please try again.');
}

export const wrap = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    handle(res, err);
  }
};

// Run several queries as one all-or-nothing transaction
export async function withTx(fn) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const result = await fn(db);
    await db.query('COMMIT');
    return result;
  } catch (err) {
    await db.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    db.release();
  }
}

// ---------- Input helpers ----------
export const str = (v) => (typeof v === 'string' ? v.trim() : '');
export const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e || '');
export const phoneOk = (p) => /^[0-9+\-\s()]{7,20}$/.test(p || '');
export const dateOk = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '');

// A positive whole number, or null
export function parseId(v) {
  if (!/^\d{1,9}$/.test(String(v))) return null;
  const n = Number(v);
  return n > 0 ? n : null;
}

// Every :id in the router's URLs must be a positive whole number
export function idParam(router) {
  router.param('id', (req, res, next, value) => {
    if (!parseId(value)) {
      return fail(res, 400, 'Invalid id', ['The id must be a positive whole number']);
    }
    next();
  });
}

// ---------- Login checks ----------
export function requireLogin(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    fail(res, 401, 'Please log in');
  }
}

const requireRole = (...roles) => [
  requireLogin,
  (req, res, next) =>
    roles.includes(req.user.role) ? next() : fail(res, 403, 'Not allowed for your role'),
];

export const requireStaff = requireRole('Staff', 'Admin');
export const requireStudentOrAdmin = requireRole('Student', 'Admin');
export const requireAdmin = requireRole('Admin');
export const isStudent = (req) => req.user.role === 'Student';
