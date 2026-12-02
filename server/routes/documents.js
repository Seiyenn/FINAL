import { Router } from 'express';
import multer from 'multer';
import pool from '../db.js';
import {
  HttpError, fail, wrap, withTx, str, parseId, idParam,
  requireLogin, requireStaff, requireStudentOrAdmin, isStudent,
} from '../util.js';

const router = Router();
idParam(router);

// Files are kept in memory, then saved in the database (Vercel has no disk).
// 4 MB stays under Vercel's request size limit.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024 } });

function uploadOne(req, res, next) {
  upload.single('file')(req, res, (err) => {
    if (err) {
      return fail(res, 400, err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 4 MB)' : 'Upload failed');
    }
    next();
  });
}

const cleanName = (name) => String(name || 'file').replace(/[^\w.\-]/g, '_').slice(-200);

// Upload: students for their own application, admin for any
router.post('/applications/:id/documents', requireStudentOrAdmin, uploadOne, wrap(async (req, res) => {
  const requirementId = parseId(req.body.requirement_id);
  if (!req.file || !requirementId) {
    throw new HttpError(400, 'File and requirement are required');
  }
  const owner = await pool.query('SELECT student_id FROM applications WHERE application_id = $1', [req.params.id]);
  if (owner.rows.length === 0 || (isStudent(req) && owner.rows[0].student_id !== req.user.student_id)) {
    throw new HttpError(404, 'Application not found');
  }
  const valid = await pool.query(
    `SELECT 1 FROM applications a
     JOIN scholarship_requirement sr ON sr.scholarship_id = a.scholarship_id
     WHERE a.application_id = $1 AND sr.requirement_id = $2`,
    [req.params.id, requirementId]
  );
  if (valid.rows.length === 0) {
    throw new HttpError(400, 'Requirement does not belong to this scholarship');
  }
  await pool.query(
    `INSERT INTO submitted_document
     (application_id, requirement_id, file_name, file_type, file_data, submission_date, verification_status)
     VALUES ($1, $2, $3, $4, $5, NOW(), 'Pending')`,
    [req.params.id, requirementId, cleanName(req.file.originalname), req.file.mimetype, req.file.buffer]
  );
  res.status(201).json({ message: 'Document uploaded' });
}));

// Replace a wrong upload (not allowed once verified)
router.put('/documents/:id/replace', requireStudentOrAdmin, uploadOne, wrap(async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Please choose a file');
  const found = await pool.query(
    `SELECT d.verification_status, a.student_id
     FROM submitted_document d
     JOIN applications a ON a.application_id = d.application_id
     WHERE d.document_id = $1`,
    [req.params.id]
  );
  const doc = found.rows[0];
  if (!doc || (isStudent(req) && doc.student_id !== req.user.student_id)) {
    throw new HttpError(404, 'Document not found');
  }
  if (doc.verification_status === 'Verified') {
    throw new HttpError(400, 'This document is already verified and cannot be replaced');
  }
  await pool.query(
    `UPDATE submitted_document
     SET file_name = $1, file_type = $2, file_data = $3, submission_date = NOW(),
         verification_status = 'Pending', verified_by = NULL, rejection_reason = NULL
     WHERE document_id = $4`,
    [cleanName(req.file.originalname), req.file.mimetype, req.file.buffer, req.params.id]
  );
  res.json({ message: 'Document replaced' });
}));

// Open a document: students only their own, staff and admin any
const SAFE_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];
router.get('/documents/:id/file', requireLogin, wrap(async (req, res) => {
  const found = await pool.query(
    `SELECT d.file_name, d.file_type, d.file_data, a.student_id
     FROM submitted_document d
     JOIN applications a ON a.application_id = d.application_id
     WHERE d.document_id = $1`,
    [req.params.id]
  );
  const doc = found.rows[0];
  if (!doc || (isStudent(req) && doc.student_id !== req.user.student_id)) {
    throw new HttpError(404, 'Document not found');
  }
  if (!doc.file_data) throw new HttpError(404, 'File is missing');

  // anything that is not a PDF or image is sent as a plain download
  const type = SAFE_TYPES.includes(doc.file_type) ? doc.file_type : 'application/octet-stream';
  res.setHeader('Content-Type', type);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', `inline; filename="${cleanName(doc.file_name)}"`);
  res.send(doc.file_data);
}));

// ---------- Staff + admin ----------
router.put('/documents/:id/verify', requireStaff, wrap(async (req, res) => {
  const result = await pool.query(
    `UPDATE submitted_document
     SET verification_status = 'Verified', verified_by = $1, rejection_reason = NULL
     WHERE document_id = $2 AND verification_status = 'Pending'`,
    [req.user.staff_id, req.params.id]
  );
  if (result.rowCount === 0) throw new HttpError(400, 'Only pending documents can be verified');
  res.json({ message: 'Document verified' });
}));

router.put('/documents/:id/reject', requireStaff, wrap(async (req, res) => {
  const reason = str(req.body.reason);
  if (!reason) throw new HttpError(400, 'Please give a reason for rejecting the document');

  await withTx(async (db) => {
    const found = await db.query(
      `SELECT d.application_id, d.verification_status, rt.requirement_name, a.current_status
       FROM submitted_document d
       JOIN requirement_type rt ON rt.requirement_id = d.requirement_id
       JOIN applications a ON a.application_id = d.application_id
       WHERE d.document_id = $1
       FOR UPDATE OF d`,
      [req.params.id]
    );
    const doc = found.rows[0];
    if (!doc) throw new HttpError(404, 'Document not found');
    if (doc.verification_status !== 'Pending') {
      throw new HttpError(400, 'Only pending documents can be rejected');
    }

    await db.query(
      `UPDATE submitted_document
       SET verification_status = 'Rejected', verified_by = $1, rejection_reason = $2
       WHERE document_id = $3`,
      [req.user.staff_id, reason, req.params.id]
    );

    // log it so the student sees an update
    const next = await db.query(
      `SELECT COALESCE(MAX(history_no), 0) + 1 AS next
       FROM application_status_history WHERE application_id = $1`,
      [doc.application_id]
    );
    await db.query(
      `INSERT INTO application_status_history
       (application_id, history_no, status, remarks, updated_by, status_date)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [
        doc.application_id,
        next.rows[0].next,
        doc.current_status,
        `Document rejected (${doc.requirement_name}): ${reason}`,
        req.user.staff_id,
      ]
    );
  });
  res.json({ message: 'Document rejected' });
}));

export default router;
