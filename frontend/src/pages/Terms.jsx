import { useEffect, useState } from 'react';
import { API, authFetch, canReview } from '../api';

const json = { 'Content-Type': 'application/json' };
const SEMESTERS = ['1st Semester', '2nd Semester', 'Summer'];
const empty = { academic_year: '', semester: '', start_date: '', end_date: '' };

const toInput = (d) => {
  const x = new Date(d);
  const m = String(x.getMonth() + 1).padStart(2, '0');
  const day = String(x.getDate()).padStart(2, '0');
  return `${x.getFullYear()}-${m}-${day}`;
};

const fmt = (d) =>
  new Date(d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

export default function Terms() {
  const [terms, setTerms] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function load() {
    fetch(`${API}/api/terms`)
      .then((r) => r.json())
      .then(setTerms);
  }

  useEffect(() => {
    if (canReview()) load();
  }, []);

  function reset() {
    setForm(empty);
    setEditingId(null);
  }

  async function save(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    const res = await authFetch(
      editingId ? `${API}/api/terms/${editingId}` : `${API}/api/terms`,
      {
        method: editingId ? 'PUT' : 'POST',
        headers: json,
        body: JSON.stringify(form),
      }
    );
    const data = await res.json();
    if (res.ok) {
      setMessage(data.message);
      reset();
      load();
    } else {
      setError(data.error);
    }
  }

  function edit(t) {
    setEditingId(t.term_id);
    setForm({
      academic_year: t.academic_year,
      semester: t.semester,
      start_date: toInput(t.start_date),
      end_date: toInput(t.end_date),
    });
    setMessage('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function remove(t) {
    if (!window.confirm(`Delete ${t.academic_year} ${t.semester}?`)) return;
    setMessage('');
    setError('');
    const res = await authFetch(`${API}/api/terms/${t.term_id}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok) {
      setMessage(data.message);
      if (editingId === t.term_id) reset();
      load();
    } else {
      setError(data.error);
    }
  }

  if (!canReview()) return <p className="error">Staff and admin only.</p>;

  return (
    <div>
      <h1>Academic Terms</h1>
      <p className="page-sub">Set up the terms students can apply under.</p>

      <form className="card apply-form" onSubmit={save}>
        <h2>{editingId ? 'Edit term' : 'Add term'}</h2>
        <div className="form-grid">
          <div>
            <label>Academic year *</label>
            <input
              placeholder="2026-2027"
              value={form.academic_year}
              onChange={set('academic_year')}
              required
            />
          </div>
          <div>
            <label>Semester *</label>
            <select value={form.semester} onChange={set('semester')} required>
              <option value="">Select semester</option>
              {SEMESTERS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label>Start date *</label>
            <input type="date" value={form.start_date} onChange={set('start_date')} required />
          </div>
          <div>
            <label>End date *</label>
            <input type="date" value={form.end_date} onChange={set('end_date')} required />
          </div>
        </div>

        {message && <div className="notice" style={{ marginTop: 16 }}>{message}</div>}
        {error && <p className="error">{error}</p>}

        <div className="actions">
          <button type="submit">{editingId ? 'Save changes' : 'Add term'}</button>
          {editingId && (
            <button type="button" className="btn-outline" onClick={reset}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="card">
        <h2>All terms</h2>
        <table>
          <thead>
            <tr>
              <th>Academic year</th>
              <th>Semester</th>
              <th>Start</th>
              <th>End</th>
              <th>Status</th>
              <th>Applications</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {terms.map((t) => {
              const label = t.is_current ? 'Current' : t.is_past ? 'Past' : 'Upcoming';
              const badge = t.is_current ? 'Active' : t.is_past ? 'Inactive' : 'Under-Review';
              return (
                <tr key={t.term_id}>
                  <td>{t.academic_year}</td>
                  <td>{t.semester}</td>
                  <td>{fmt(t.start_date)}</td>
                  <td>{fmt(t.end_date)}</td>
                  <td><span className={`badge ${badge}`}>{label}</span></td>
                  <td>{t.applications}</td>
                  <td>
                    <div className="cell-actions">
                      <button className="btn-sm btn-outline" onClick={() => edit(t)}>Edit</button>
                      <button
                        className="btn-sm btn-danger"
                        disabled={t.applications > 0}
                        title={t.applications > 0 ? 'Applications use this term' : ''}
                        onClick={() => remove(t)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {terms.length === 0 && (
              <tr><td colSpan="7" className="empty">No terms yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}