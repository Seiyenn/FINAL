import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMe, listScholarships, listTerms, createApplication, updateApplication } from '../api';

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
    contact_number: application?.contact_number || '',
    gwa: application ? String(application.gwa) : '',
    financial_need: application?.financial_need || '',
    notes: application?.notes || '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // returns a change handler that updates one form field
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  // fill the two dropdowns
  useEffect(() => {
    // load the lists and the student profile, then set the defaults for a new application
    async function load() {
      try {
        const [sch, trm, me] = await Promise.all([listScholarships(), listTerms(), getMe()]);
        setScholarships(sch);
        setTerms(trm);
        if (!editing) {
          const current = trm.find((t) => t.is_current) || trm.find((t) => !t.is_past);
          setForm((f) => ({
            ...f,
            term_id: current ? String(current.term_id) : f.term_id,
            contact_number: me.contact_number || f.contact_number,
          }));
        }
      } catch {
        setLoadError('Could not load the lists. Please refresh the page.');
      }
    }
    load();
  }, [editing]);

  // checks in the browser before anything is sent
  // (returns an object of messages, one per invalid field)
  function validate() {
    const f = {};
    if (!form.scholarship_id) f.scholarship_id = 'Please select a scholarship';
    if (!form.term_id) f.term_id = 'Please select an academic term';
    if (!form.contact_number.trim()) f.contact_number = 'Contact number is required';
    else if (!/^[0-9+\-\s()]{7,20}$/.test(form.contact_number.trim())) {
      f.contact_number = 'Enter a valid contact number (7 to 20 digits)';
    }
    const gwa = form.gwa.trim();
    if (!gwa) f.gwa = 'GWA is required';
    else if (!/^\d(\.\d{1,2})?$/.test(gwa) || Number(gwa) < 1 || Number(gwa) > 5) {
      f.gwa = 'GWA must be a number from 1.00 to 5.00';
    }
    if (!form.financial_need) f.financial_need = 'Please choose a financial need level';
    if (form.notes.length > 1000) f.notes = 'Notes must be 1000 characters or less';
    return f;
  }

  // validate, then create (POST) or update (PUT) the application and go back to the list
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
      contact_number: form.contact_number.trim(),
      gwa: form.gwa.trim(),
      financial_need: form.financial_need,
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

  // error text under a field, if that field has an error
  const fe = (name) =>
    fieldErrors[name] ? <p className="error field-error" id={`${name}-err`}>{fieldErrors[name]}</p> : null;
  // accessibility attributes that link a field to its error message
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

      <label htmlFor="contact_number">Contact Number</label>
      <input
        id="contact_number"
        type="tel"
        placeholder="09171234567"
        value={form.contact_number}
        maxLength={20}
        onChange={set('contact_number')}
        {...aria('contact_number')}
      />
      {fe('contact_number')}

      <label htmlFor="gwa">GWA (1.00 is highest, 5.00 is lowest)</label>
      <input
        id="gwa"
        inputMode="decimal"
        placeholder="1.75"
        value={form.gwa}
        maxLength={4}
        onChange={set('gwa')}
        {...aria('gwa')}
      />
      {fe('gwa')}

      <label htmlFor="financial_need">Financial Need</label>
      <select id="financial_need" value={form.financial_need} onChange={set('financial_need')} {...aria('financial_need')}>
        <option value="">Select a level</option>
        <option>Low</option>
        <option>Medium</option>
        <option>High</option>
      </select>
      {fe('financial_need')}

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
