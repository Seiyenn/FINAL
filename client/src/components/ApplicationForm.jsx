import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listScholarships, listTerms, createApplication, updateApplication } from '../api';

// One form for adding (no `application`) and editing (pre-filled from `application`)
export default function ApplicationForm({ application, initialScholarship = '' }) {
  const navigate = useNavigate();
  const editing = !!application;

  const [scholarships, setScholarships] = useState([]);
  const [terms, setTerms] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState({
    scholarship_id: application ? String(application.scholarship_id) : initialScholarship,
    term_id: application ? String(application.term_id) : '',
    notes: application?.notes || '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  // fill the two dropdowns
  useEffect(() => {
    Promise.all([listScholarships(), listTerms()])
      .then(([sch, trm]) => {
        setScholarships(sch);
        setTerms(trm);
        // a new application starts on the current term
        if (!editing) {
          const current = trm.find((t) => t.is_current) || trm.find((t) => !t.is_past);
          if (current) setForm((f) => ({ ...f, term_id: String(current.term_id) }));
        }
      })
      .catch(() => setLoadError('Could not load the lists. Please refresh the page.'));
  }, [editing]);

  // checks in the browser before anything is sent
  function validate() {
    const f = {};
    if (!form.scholarship_id) f.scholarship_id = 'Please select a scholarship';
    if (!form.term_id) f.term_id = 'Please select an academic term';
    if (form.notes.length > 1000) f.notes = 'Notes must be 1000 characters or less';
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
    const body = {
      scholarship_id: Number(form.scholarship_id),
      term_id: Number(form.term_id),
      notes: form.notes,
    };
    try {
      const saved = editing
        ? await updateApplication(application.application_id, body)
        : await createApplication(body);
      navigate('/applications', {
        state: { notice: `Application #${saved.application_id} was ${editing ? 'updated' : 'submitted'}.` },
      });
    } catch (err) {
      setFieldErrors(err.fields || {});
      setMessage(err.fields && Object.keys(err.fields).length ? 'Please fix the highlighted fields.' : err.message);
      setBusy(false);
    }
  }

  const fe = (name) =>
    fieldErrors[name] ? <p className="error field-error" id={`${name}-err`}>{fieldErrors[name]}</p> : null;
  const aria = (name) => ({
    'aria-invalid': !!fieldErrors[name],
    'aria-describedby': fieldErrors[name] ? `${name}-err` : undefined,
  });

  return (
    <form className="card apply-form" onSubmit={submit} noValidate>
      {loadError && <p className="error" role="alert">{loadError}</p>}

      <label htmlFor="scholarship_id">Scholarship</label>
      <select id="scholarship_id" value={form.scholarship_id} onChange={set('scholarship_id')} {...aria('scholarship_id')}>
        <option value="">Select a scholarship</option>
        {scholarships.map((s) => (
          <option key={s.scholarship_id} value={s.scholarship_id}>
            {s.scholarship_name}{s.is_open ? '' : ' (closed)'}
          </option>
        ))}
      </select>
      {fe('scholarship_id')}

      <label htmlFor="term_id">Academic Term</label>
      <select id="term_id" value={form.term_id} onChange={set('term_id')} {...aria('term_id')}>
        <option value="">Select academic term</option>
        {terms.map((t) => (
          <option key={t.term_id} value={t.term_id}>
            {t.academic_year} {t.semester}{t.is_past ? ' (ended)' : ''}
          </option>
        ))}
      </select>
      {fe('term_id')}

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
