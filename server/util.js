import pool from './db.js';

// ---------- Errors: always { error: "...", errors: ["..."] } ----------
// An error with an HTTP status; handle() turns it into a JSON reply
export class HttpError extends Error {
  constructor(status, message, errors, fields) {
    super(message);
    this.status = status;
    this.errors = errors || [message];
    this.fields = fields;
  }
}

// fields = { student_id: 'Please select a student', ... }
// Builds a 400 error from the invalid fields
export function invalid(fields) {
  const msgs = Object.values(fields);
  return new HttpError(400, msgs.join('. '), msgs, fields);
}

// Sends the standard JSON error reply
export function fail(res, status, message, errors, fields) {
  const body = { error: message, errors: errors || [message] };
  if (fields) body.fields = fields;
  return res.status(status).json(body);
}

// Users get a short message; the details go to the server console only
// Turns any error into a reply: known errors keep their status, database conflicts become 409, the rest 500
export function handle(res, err) {
  if (err instanceof HttpError) return fail(res, err.status, err.message, err.errors, err.fields);
  if (err && err.code === '23505') return fail(res, 409, 'That record already exists');
  if (err && err.code === '23503') return fail(res, 409, 'That record is linked to other data');
  console.error(err);
  return fail(res, 500, 'Something went wrong. Please try again.');
}

// Wraps an async route so a thrown error goes to handle() instead of crashing
export const wrap = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    handle(res, err);
  }
};

// Run several queries as one all-or-nothing transaction
// (BEGIN, then COMMIT on success or ROLLBACK if anything throws)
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
// Trimmed text, or an empty string if the value is not text
export const str = (v) => (typeof v === 'string' ? v.trim() : '');

// A positive whole number, or null
export function parseId(v) {
  if (!/^\d{1,9}$/.test(String(v))) return null;
  const n = Number(v);
  return n > 0 ? n : null;
}

// Every :id in the router's URLs must be a positive whole number
// (answers 400 "Invalid id" before the route runs)
export function idParam(router) {
  router.param('id', (req, res, next, value) => {
    if (!parseId(value)) {
      return fail(res, 400, 'Invalid id', ['The id must be a positive whole number']);
    }
    next();
  });
}

// The app runs as one signed-in student (no login screen)
// Id of the student the app acts as (DEMO_STUDENT_ID, default 1)
export const STUDENT_ID = parseId(process.env.DEMO_STUDENT_ID) || 1;

// Which side of the demo the request comes from: 'staff' or 'student' (default)
// Reads the X-Role header sent by the client's Student / Staff button (demo only, not security)
export const roleOf = (req) => (req.get('X-Role') === 'staff' ? 'staff' : 'student');
