import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getApplication, deleteApplication } from '../api';
import StatusBadge from '../components/StatusBadge';

const fmt = (d) => new Date(d).toLocaleString('en-PH');

export default function ApplicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [app, setApp] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getApplication(id).then(setApp).catch((e) => setError(e.message));
  }, [id]);

  async function remove() {
    if (!window.confirm(`Delete application #${app.application_id}? This cannot be undone.`)) return;
    try {
      await deleteApplication(id);
      navigate('/applications', { state: { notice: `Application #${id} was deleted.` } });
    } catch (e) {
      setError(e.message);
    }
  }

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!app) return <p>Loading...</p>;

  const pending = app.current_status === 'Pending';

  return (
    <div>
      <h1>Application #{app.application_id}</h1>
      <p><StatusBadge status={app.current_status} /></p>

      <div className="card">
        <h2>Details</h2>
        <p><strong>Student:</strong> {app.student_name} ({app.student_number})</p>
        <p><strong>Scholarship:</strong> {app.scholarship_name}</p>
        <p><strong>Term:</strong> {app.academic_year} {app.semester}</p>
        <p><strong>Submitted:</strong> {fmt(app.submission_date)}</p>
        <p><strong>Notes:</strong> {app.notes || 'None'}</p>
        {pending ? (
          <div className="cell-actions">
            <Link className="btn" to={`/applications/${app.application_id}/edit`}>Edit</Link>
            <button type="button" className="btn-danger" onClick={remove}>Delete</button>
          </div>
        ) : (
          <p className="hint">This application is {app.current_status}, so it can no longer be edited or deleted.</p>
        )}
      </div>

      <div className="card">
        <h2>Required documents</h2>
        <ul>
          {app.requirements.map((r) => (
            <li key={r.requirement_name}>
              {r.requirement_name} <span className="latest">({r.is_mandatory ? 'required' : 'optional'})</span>
            </li>
          ))}
        </ul>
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
