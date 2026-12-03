import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listScholarships } from '../api';

const fmt = (d) =>
  new Date(`${d}T00:00:00`).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

export default function Scholarships() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    listScholarships().then(setItems).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!items) return <p>Loading...</p>;

  const shown = items.filter((s) =>
    `${s.scholarship_name} ${s.description || ''}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <h1>Scholarships</h1>
      <p className="page-sub">Browse the scholarships you can apply for.</p>

      <div className="card">
        <div className="toolbar">
          <input
            type="search"
            aria-label="Search scholarships"
            placeholder="Search scholarships..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Scholarship</th><th>Application period</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {shown.map((s) => (
                <tr key={s.scholarship_id}>
                  <td>{s.scholarship_name}</td>
                  <td>{fmt(s.application_start_date)} to {fmt(s.application_end_date)}</td>
                  <td>
                    <span className={`badge ${s.is_open ? 'Active' : 'Inactive'}`}>
                      {s.is_open ? 'Open' : 'Closed'}
                    </span>
                  </td>
                  <td><Link className="btn btn-sm" to={`/scholarships/${s.scholarship_id}`}>View</Link></td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan="4" className="empty">No scholarships found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
