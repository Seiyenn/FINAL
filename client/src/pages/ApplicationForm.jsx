import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API, readJson } from '../api';

// must match the transitions in the backend
const NEXT = {
  Pending: ['Under Review'],
  'Under Review': ['Approved', 'Rejected'],
};

// One form for both adding (no `application`) and editing (pre-filled from `application`)
export default function ApplicationForm({ application }) {
  const navigate = useNavigate();
  const editing = !!application;

  const [students, setStudents] = useState([]);
  const [scholarships, setScholarships] = useState([]);
  const [terms, setTerms] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState({
    student_id: application ? String(application.student_id) : '',
    scholarship_id: application ? String(application.scholarship_id) : '',
    term_id: application ? String(application.term_id) : '',
    notes: application?.notes || '',
    current_status: application?.current_status || '',
    remarks: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  // fill the three dropdowns
  useEffect(() => {
    Promise.all(
      ['students', 'scholarships', 'terms'].map((name) =>
        fetch(`${API}/api/${name}`).then((r) => {
          if (!r.ok) throw new Error();
          return r.json();
        })
      )
    )
      .then(([stu, sch, trm]) => {
        setStudents(stu);
        setScholarships(sch);
        setTerms(trm);
        // a new application starts on the current term
        if (!editing) {
          const current = trm.find((t) => t.is_current) || trm[0];
          if (current) setForm((f) => ({ ...f, term_id: String(current.term_id) }));
        }
      })
      .catch(() => setLoadError('Could not load the lists. Please refresh the page.'));
  }, [editing]);

  // checks in the browser before anything is sent
  function validate() {
    const f = {};
    if (!form.student_id) f.student_id = 'Please select a student';
    if (!form.scholarship_id) f.scholarship_id = 'Please select a scholarship';
    if (!form.term_id) f.term_id = 'Please select an academic term';
    if (form.notes.length > 1000) f.notes = 'Notes must be 1000 characters or less';
    if (editing && form.current_status !== application.current_status
        && form.current_status === 'Rejected' && !form.remarks.trim()) {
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
      const body = {
        student_id: Number(form.student_id),
        scholarship_id: Number(form.scholarship_id),
        term_id: Number(form.term_id),
        notes: form.notes,
      };
      if (editing) {
        body.current_status = form.current_status;
        body.remarks = form.remarks;
      }
      const res = await fetch(
        editing ? `${API}/api/applications/${application.application_id}` : `${API}/api/applications`,
        {
          method: editing ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      );
      const data = await readJson(res);
      if (!res.ok) {
        setFieldErrors(data.fields || {});
        setMessage(data.fields ? 'Please fix the highlighted fields.' : data.error || 'Could not save.');
        setBusy(false);
        return;
      }
      navigate('/applications', {
        state: { notice: `Application #${data.application_id} was ${editing ? 'updated' : 'created'}.` },
      });
    } catch {
      setMessage('Cannot reach the server. Please try again.');
      setBusy(false);
    }
  }

  const fe = (name) =>
    fieldErrors[name] ? <p className="error field-error" id={`${name}-err`}>{fieldErrors[name]}</p> : null;
  const aria = (name) => ({
    'aria-invalid': !!fieldErrors[name],
    'aria-describedby': fieldErrors[name] ? `${name}-err` : undefined,
  });
  const statusOptions = editing
    ? [application.current_status, ...(NEXT[application.current_status] || [])]
    : [];

  return (
    <form className="card apply-form" onSubmit={submit} noValidate>
      {loadError && <p className="error" role="alert">{loadError}</p>}

      <label htmlFor="student_id">Student</label>
      <select id="student_id" value={form.student_id} onChange={set('student_id')} {...aria('student_id')}>
        <option value="">Select student</option>
        {students.map((s) => (
          <option key={s.student_id} value={s.student_id}>
            {s.student_number} - {s.student_name}
          </option>
        ))}
      </select>
      {fe('student_id')}

      <label htmlFor="scholarship_id">Scholarship</label>
      <select id="scholarship_id" value={form.scholarship_id} onChange={set('scholarship_id')} {...aria('scholarship_id')}>
        <option value="">Select a scholarship</option>
        {scholarships.map((s) => (
          <option key={s.scholarship_id} value={s.scholarship_id}>{s.scholarship_name}</option>
        ))}
      </select>
      {fe('scholarship_id')}

      <label htmlFor="term_id">Academic Term</label>
      <select id="term_id" value={form.term_id} onChange={set('term_id')} {...aria('term_id')}>
        <option value="">Select academic term</option>
        {terms.map((t) => (
          <option key={t.term_id} value={t.term_id}>{t.academic_year} {t.semester}</option>
        ))}
      </select>
      {fe('term_id')}

      {editing && (
        <>
          <label htmlFor="current_status">Status</label>
          <select id="current_status" value={form.current_status} onChange={set('current_status')} {...aria('current_status')}>
            {statusOptions.map((s) => <option key={s}>{s}</option>)}
          </select>
          {fe('current_status')}

          {form.current_status !== application.current_status && (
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
        placeholder="Enter additional information"
        value={form.notes}
        maxLength={1000}
        onChange={set('notes')}
        {...aria('notes')}
      />
      {fe('notes')}

      {message && <p className="error" role="alert">{message}</p>}

      <div className="actions">
        <button type="submit" disabled={busy}>
          {busy ? 'Saving...' : editing ? 'Save changes' : 'Submit Application'}
        </button>
        <button type="button" className="btn-outline" onClick={() => navigate('/applications')}>
          Cancel
        </button>
      </div>
    </form>
  );
}
