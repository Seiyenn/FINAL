import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getScholarship } from '../api';

// Format a date like "Dec 12, 2026"
const fmt = (d) =>
  new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('en-PH', {
    month: 'short', day: 'numeric', year: 'numeric',
  });

// One scholarship: description, eligibility, application period and the required documents
export default function ScholarshipDetail() {
  const { id } = useParams();
  const [s, setS] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    // load the data from the API and show an error message if it fails
    async function load() {
      try {
        setS(await getScholarship(id));
      } catch (e) {
        setError(e.message);
      }
    }
    load();
  }, [id]);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!s) return <p>Loading...</p>;

  const label = s.is_open ? 'Open' : 'Closed';

  return (
    <div>
      <div className="detail-head">
        <div className="head-row">
          <span className="head-tile">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="8" r="5" /><path d="M8.5 13 7 22l5-3 5 3-1.5-9" />
            </svg>
          </span>
          <div>
            <h1>{s.scholarship_name}</h1>
            <p className="head-sub">
              Application period: {fmt(s.application_start_date)} to {fmt(s.application_end_date)}
            </p>
          </div>
        </div>
        <div className="detail-meta">
          <span>Status: <span className={`badge ${label}`}>{label}</span></span>
          {s.is_open && (
            <Link className="btn btn-sm" to={`/apply?scholarship=${s.scholarship_id}`}>
              Apply for this scholarship
            </Link>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-title"><h2>About</h2></div>
        <p>{s.description || 'No description.'}</p>
        <p><strong>Eligibility:</strong> {s.eligibility_criteria}</p>
      </div>

      <div className="card">
        <div className="card-title"><h2>Required documents</h2></div>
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
