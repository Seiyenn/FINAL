import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { API, authFetch, getRole } from '../api';

// must match the transitions in the backend
const NEXT = {
  Pending: ['Under Review'],
  'Under Review': ['Approved', 'Rejected'],
};

export default function EditApplication() {
  const { id } = useParams();
  const navigate = useNavigate();
  const role = getRole();
  const canCore = role === 'Student' || role === 'Admin'; // scholarship, term, notes
  const canStatus = role === 'Staff' || role === 'Admin'; // status

  const [app, setApp] = useState(null);
  const [students, setStudents] = useState([]);
  const [scholarships, setScholarships] = useState([]);
  const [terms, setTerms] = useState([]);
  const [form, setForm] = useState({
    student_id: '', scholarship_id: '', term_id: '', notes: '', current_status: '', remarks: '',
  });
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  useEffect(() => {
    Promise.all([
      authFetch(`${API}/api/applications/${id}`).then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      }),
      fetch(`${API}/api/scholarships`).then((r) => r.json()),
      fetch(`${API}/api/terms`).then((r) => r.json()),
      role === 'Admin' ? authFetch(`${API}/api/students`).then((r) => r.json()) : [],
    ])
      .then(([a, sch, t, stu]) => {
        setApp(a);
        setScholarships(sch);
        setTerms(t);
        setStudents(stu);
        // pre-fill the form with the saved values
        setForm({
          student_id: String(a.student_id),
          scholarship_id: String(a.scholarship_id),
          term_id: String(a.term_id),
          notes: a.notes || '',
          current_status: a.current_status,
          remarks: '',
        });
      })
      .catch(() => setLoadError('Application not found'));
  }, [id, role]);

  // checks in the browser before anything is sent
  function validate() {
    const f = {};
    if (role === 'Admin' && !form.student_id) f.student_id = 'Please select a student';
    if (canCore && !form.scholarship_id) f.scholarship_id = 'Please select a scholarship';
    if (canCore && !form.term_id) f.term_id = 'Please select an academic term';
    if (form.notes.length > 1000) f.notes = 'Notes must be 1000 characters or less';
    if (canStatus && form.current_status === 'Rejected' && app.current_status !== 'Rejected' && !form.remarks.trim()) {
      f.remarks = 'Remarks are required when rejecting an application';
    }
    return f;
  }

  async function submit(e) {
    e.preventDefault();
    setMessage('');
    const problems = validate();
    setFieldErrors(problems);
    if (Object.keys(problems).length) {
      setMessage('Please fix the highlighted fields.');
      return;
    }

    setBusy(true);
    try {
      const body = { notes: form.notes };
      if (canCore) {
        body.scholarship_id = Number(form.scholarship_id);
        body.term_id = Number(form.term_id);
      }
      if (role === 'Admin') body.student_id = Number(form.student_id);
      if (canStatus) {
        body.current_status = form.current_status;
        body.remarks = form.remarks;
      }
      const res = await authFetch(`${API}/api/applications/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFieldErrors(data.fields || {});
        setMessage(data.fields ? 'Please fix the highlighted fields.' : data.error || 'Could not save.');
        setBusy(false);
        return;
      }
      navigate('/applications', { state: { notice: `Application #${id} was updated.` } });
    } catch {
      setMessage('Cannot reach the server. Please try again.');
      setBusy(false);
    }
  }

  if (loadError) return <p className="error" role="alert">{loadError}</p>;
  if (!app) return <p>Loading...</p>;

  const locked = role === 'Student' && app.current_status !== 'Pending';
  const statusOptions = [app.current_status, ...(NEXT[app.current_status] || [])];

  const fe = (name) =>
    fieldErrors[name] ? <p className="error field-error" id={`${name}-err`}>{fieldErrors[name]}</p> : null;
  const aria = (name) => ({
    'aria-invalid': !!fieldErrors[name],
    'aria-describedby': fieldErrors[name] ? `${name}-err` : undefined,
  });

  return (
    <div>
      <div className="page-banner">
        <h1>Edit Application #{app.application_id}</h1>
        <p>{app.student_name} ({app.student_number})</p>
      </div>

      {locked && (
        <p className="error" role="alert">
          This application is {app.current_status}, so it can no longer be edited.
        </p>
      )}

      <form className="card apply-form" onSubmit={submit} noValidate>
        {role === 'Admin' ? (
          <>
            <label htmlFor="student_id">Student</label>
            <select id="student_id" value={form.student_id} onChange={set('student_id')} {...aria('student_id')}>
              <option value="">Select student</option>
              {students.map((s) => (
                <option key={s.student_id} value={s.student_id}>
                  {s.student_number} - {s.first_name} {s.last_name}
                </option>
              ))}
            </select>
            {fe('student_id')}
          </>
        ) : (
          <>
            <label htmlFor="student_name">Student</label>
            <input id="student_name" value={`${app.student_number} - ${app.student_name}`} readOnly />
          </>
        )}

        <label htmlFor="scholarship_id">Scholarship</label>
        <select
          id="scholarship_id"
          value={form.scholarship_id}
          onChange={set('scholarship_id')}
          disabled={!canCore || locked}
          {...aria('scholarship_id')}
        >
          <option value="">Select a scholarship</option>
          {scholarships.map((s) => (
            <option key={s.scholarship_id} value={s.scholarship_id}>{s.scholarship_name}</option>
          ))}
        </select>
        {fe('scholarship_id')}

        <label htmlFor="term_id">Academic Term</label>
        <select
          id="term_id"
          value={form.term_id}
          onChange={set('term_id')}
          disabled={!canCore || locked}
          {...aria('term_id')}
        >
          <option value="">Select academic term</option>
          {terms.map((t) => (
            <option key={t.term_id} value={t.term_id}>{t.academic_year} {t.semester}</option>
          ))}
        </select>
        {fe('term_id')}

        {canStatus && (
          <>
            <label htmlFor="current_status">Status</label>
            <select id="current_status" value={form.current_status} onChange={set('current_status')}>
              {statusOptions.map((s) => <option key={s}>{s}</option>)}
            </select>
            {form.current_status !== app.current_status && (
              <>
                <label htmlFor="remarks">
                  Remarks{form.current_status === 'Rejected' ? ' (required)' : ''}
                </label>
                <input id="remarks" value={form.remarks} onChange={set('remarks')} {...aria('remarks')} />
                {fe('remarks')}
              </>
            )}
          </>
        )}

        <label htmlFor="notes">Additional Notes</label>
        <textarea
          id="notes"
          value={form.notes}
          maxLength={1000}
          onChange={set('notes')}
          disabled={locked}
          {...aria('notes')}
        />
        {fe('notes')}

        {message && <p className="error" role="alert">{message}</p>}

        <div className="actions">
          <button type="submit" disabled={busy || locked}>
            {busy ? 'Saving...' : 'Save changes'}
          </button>
          <button type="button" className="btn-outline" onClick={() => navigate('/applications')}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
