import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { API, readJson } from '../api';

const fmt = (d) => new Date(d).toLocaleString('en-PH');

export default function ApplicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [app, setApp] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${API}/api/applications/${id}`)
      .then(async (r) => {
        const data = await readJson(r);
        if (!r.ok) throw new Error(data.error || 'Could not load the application');
        return data;
      })
      .then(setApp)
      .catch((e) => setError(e.message));
  }, [id]);

  async function remove() {
    if (!window.confirm(`Delete application #${app.application_id}? This cannot be undone.`)) return;
    const res = await fetch(`${API}/api/applications/${id}`, { method: 'DELETE' });
    if (res.status === 204) {
      navigate('/applications', { state: { notice: `Application #${id} was deleted.` } });
    } else {
      const data = await readJson(res);
      setError(data.error || 'Could not delete the application.');
    }
  }

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!app) return <p>Loading...</p>;

  return (
    <div>
      <h1>Application #{app.application_id}</h1>
      <p>
        <span className={`badge ${app.current_status.replace(' ', '-')}`}>{app.current_status}</span>
      </p>

      <div className="card">
        <h2>Details</h2>
        <p><strong>Student:</strong> {app.student_name} ({app.student_number})</p>
        <p><strong>Scholarship:</strong> {app.scholarship_name}</p>
        <p><strong>Term:</strong> {app.academic_year} {app.semester}</p>
        <p><strong>Submitted:</strong> {fmt(app.submission_date)}</p>
        <p><strong>Notes:</strong> {app.notes || 'None'}</p>
        <div className="cell-actions">
          <Link className="btn" to={`/applications/${app.application_id}/edit`}>Edit</Link>
          <button type="button" className="btn-danger" onClick={remove}>Delete</button>
        </div>
      </div>

      <div className="card">
        <h2>Status history</h2>
        <ol>
          {app.history.map((h) => (
            <li key={h.history_no}>
              {h.status}{h.remarks ? `: ${h.remarks}` : ''} <span className="latest">({fmt(h.status_date)})</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
