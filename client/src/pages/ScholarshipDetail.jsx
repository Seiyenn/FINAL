import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getScholarship } from '../api';

const fmt = (d) =>
  new Date(`${d}T00:00:00`).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

export default function ScholarshipDetail() {
  const { id } = useParams();
  const [s, setS] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getScholarship(id).then(setS).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!s) return <p>Loading...</p>;

  return (
    <div>
      <h1>{s.scholarship_name}</h1>
      <p>
        <span className={`badge ${s.is_open ? 'Active' : 'Inactive'}`}>{s.is_open ? 'Open' : 'Closed'}</span>
      </p>

      <div className="card">
        <h2>About</h2>
        <p>{s.description || 'No description.'}</p>
        <p><strong>Eligibility:</strong> {s.eligibility_criteria}</p>
        <p><strong>Application period:</strong> {fmt(s.application_start_date)} to {fmt(s.application_end_date)}</p>
        {s.is_open && <Link className="btn" to={`/apply?scholarship=${s.scholarship_id}`}>Apply for this scholarship</Link>}
      </div>

      <div className="card">
        <h2>Required documents</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Document</th><th>Description</th><th>Type</th></tr></thead>
            <tbody>
              {s.requirements.map((r) => (
                <tr key={r.requirement_id}>
                  <td>{r.requirement_name}</td>
                  <td>{r.description || ''}</td>
                  <td>{r.is_mandatory ? 'Required' : 'Optional'}</td>
                </tr>
              ))}
              {s.requirements.length === 0 && <tr><td colSpan="3" className="empty">No documents listed.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
