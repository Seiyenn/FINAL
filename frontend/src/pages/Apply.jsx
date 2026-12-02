import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API, authFetch, isAdmin, canApply } from '../api';

const nameOf = (p) =>
  p ? [p.first_name, p.middle_name, p.last_name].filter(Boolean).join(' ') : '';

function isOpen(s) {
  const now = new Date();
  return (
    now >= new Date(s.application_start_date) &&
    now < new Date(s.application_end_date).getTime() + 86400000
  );
}

export default function Apply() {
  const navigate = useNavigate();
  const admin = isAdmin();

  const [me, setMe] = useState(null);
  const [students, setStudents] = useState([]);
  const [scholarships, setScholarships] = useState([]);
  const [terms, setTerms] = useState([]);
  const [requirements, setRequirements] = useState([]);

  const [studentId, setStudentId] = useState('');
  const [scholarshipId, setScholarshipId] = useState('');
  const [termId, setTermId] = useState('');
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState({});
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const fe = (name) =>
    fieldErrors[name] ? (
      <p className="error field-error" id={`${name}-err`}>{fieldErrors[name]}</p>
    ) : null;

  useEffect(() => {
    if (admin) {
      authFetch(`${API}/api/students`).then((r) => r.json()).then(setStudents);
    } else if (canApply()) {
      authFetch(`${API}/api/me`).then((r) => r.json()).then(setMe);
    }
    fetch(`${API}/api/scholarships`)
      .then((r) => r.json())
      .then((list) => setScholarships(admin ? list : list.filter(isOpen)));
    fetch(`${API}/api/terms`)
      .then((r) => r.json())
      .then((list) => {
        const open = admin ? list : list.filter((t) => !t.is_past);
        setTerms(open);
        const current =
          open.find((t) => t.is_current) ||
          [...open].reverse().find((t) => !t.is_past) ||
          open[0];
        if (current) setTermId(String(current.term_id));
      });
  }, [admin]);

  const selected = students.find((s) => String(s.student_id) === studentId);
  const person = admin ? selected : me;

  async function pickScholarship(e) {
    const id = e.target.value;
    setScholarshipId(id);
    setFiles({});
    setRequirements([]);
    if (id) {
      const d = await fetch(`${API}/api/scholarships/${id}`).then((r) => r.json());
      setRequirements(d.requirements || []);
    }
  }

  async function submit(e) {
    e.preventDefault();
    setMessage('');
    setFieldErrors({});
    setBusy(true);
    try {
      const res = await authFetch(`${API}/api/applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_id: admin ? Number(studentId) : undefined,
          scholarship_id: Number(scholarshipId),
          term_id: Number(termId),
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFieldErrors(data.fields || {});
        setMessage(data.fields ? 'Please fix the highlighted fields.' : data.error);
        setBusy(false);
        return;
      }

      const failed = [];
      for (const r of requirements) {
        const file = files[r.requirement_id];
        if (!file) continue;
        const form = new FormData();
        form.append('requirement_id', r.requirement_id);
        form.append('file', file);
        const up = await authFetch(
          `${API}/api/applications/${data.application_id}/documents`,
          { method: 'POST', body: form }
        );
        if (!up.ok) failed.push(r.requirement_name);
      }
      if (failed.length) {
        alert(`Application submitted, but these files failed to upload: ${failed.join(', ')}. You can upload them again on the next page.`);
      }
      navigate(`/applications/${data.application_id}`);
    } catch {
      setMessage('Cannot reach the backend. Is it running?');
      setBusy(false);
    }
  }

  if (!canApply()) return <p className="error">Applying is for students only.</p>;

  return (
    <div>
      <div className="page-banner">
        <h1>Scholarship Application</h1>
        <p>Fill out the form to apply for a scholarship.</p>
      </div>

      <form className="card apply-form" onSubmit={submit}>
        <h2>Applicant Information</h2>
        {!admin && (
          <p className="hint">
            These details come from your profile. To change them, go to{' '}
            <Link to="/profile">My Profile</Link>.
          </p>
        )}

        <label htmlFor="student-id">Student ID</label>
        {admin ? (
          <select id="student-id" value={studentId} onChange={(e) => setStudentId(e.target.value)} required>
            <option value="">Select student ID</option>
            {students.map((s) => (
              <option key={s.student_id} value={s.student_id}>{s.student_number}</option>
            ))}
          </select>
        ) : (
          <input id="student-id" value={me ? me.student_number : ''} readOnly />
        )}
        {fe('student_id')}

        <label htmlFor="student-name">Student Name</label>
        <input id="student-name" value={nameOf(person)} placeholder="Full name" readOnly />

        <label htmlFor="contact">Contact Number</label>
        <input
          id="contact"
          value={person?.contact_number || ''}
          placeholder="Not set in profile"
          readOnly
        />

        <label htmlFor="scholarship">Scholarship</label>
        <select
          id="scholarship"
          value={scholarshipId}
          onChange={pickScholarship}
          required
          aria-invalid={!!fieldErrors.scholarship_id}
          aria-describedby={fieldErrors.scholarship_id ? 'scholarship_id-err' : undefined}
        >
          <option value="">Select a scholarship</option>
          {scholarships.map((s) => (
            <option key={s.scholarship_id} value={s.scholarship_id}>{s.scholarship_name}</option>
          ))}
        </select>
        {fe('scholarship_id')}

        {scholarships.length === 0 && (
          <p className="hint">No scholarships are open for applications right now.</p>
        )}

        <label htmlFor="term">Academic Term</label>
        <select
          id="term"
          value={termId}
          onChange={(e) => setTermId(e.target.value)}
          required
          aria-invalid={!!fieldErrors.term_id}
          aria-describedby={fieldErrors.term_id ? 'term_id-err' : undefined}
        >
          <option value="">Select academic term</option>
          {terms.map((t) => (
            <option key={t.term_id} value={t.term_id}>
              {t.academic_year} {t.semester}
            </option>
          ))}
        </select>
        {fe('term_id')}

        <p className="label-text">Required Documents</p>
        {!scholarshipId && (
          <p className="hint">Select a scholarship to see its required documents.</p>
        )}
        {requirements.map((r) => (
          <div className="doc-row" key={r.requirement_id}>
            <label htmlFor={`file-${r.requirement_id}`}>
              {r.requirement_name}{r.is_mandatory ? ' (required)' : ''}
            </label>
            <input
              id={`file-${r.requirement_id}`}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              required={!!r.is_mandatory}
              onChange={(e) =>
                setFiles({ ...files, [r.requirement_id]: e.target.files[0] })
              }
            />
          </div>
        ))}
        {requirements.length > 0 && <p className="hint">PDF, JPG or PNG, up to 4 MB each.</p>}

        <label htmlFor="notes">Additional Notes</label>
        <textarea
          id="notes"
          placeholder="Enter additional information"
          value={notes}
          maxLength={1000}
          onChange={(e) => setNotes(e.target.value)}
        />
        {fe('notes')}

        {message && <p className="error" role="alert">{message}</p>}

        <div className="actions">
          <button type="submit" disabled={busy}>
            {busy ? 'Submitting...' : 'Submit Application'}
          </button>
          <button type="button" className="btn-outline" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </form>
    </div>
  );
}