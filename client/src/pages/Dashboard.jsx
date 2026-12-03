import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMe, listApplications, listScholarships } from '../api';
import StatusBadge from '../components/StatusBadge';

const STATUSES = ['Pending', 'Under Review', 'Approved', 'Rejected'];

export default function Dashboard() {
  const [me, setMe] = useState(null);
  const [apps, setApps] = useState(null);
  const [scholarships, setScholarships] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([getMe(), listApplications(), listScholarships()])
      .then(([m, a, s]) => {
        setMe(m);
        setApps(a);
        setScholarships(s);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!apps) return <p>Loading...</p>;

  const count = (status) => apps.filter((a) => a.current_status === status).length;
  const open = scholarships.filter((s) => s.is_open);

  return (
    <div>
      <h1>Dashboard</h1>
      <p className="page-sub">Welcome back, {me.first_name}! Here is where your applications stand.</p>

      <div className="stats">
        {STATUSES.map((s) => (
          <Link key={s} className="stat" to={`/applications?status=${encodeURIComponent(s)}`}>
            <div className="value">{count(s)}</div>
            <div className="label">{s}</div>
          </Link>
        ))}
      </div>

      <div className="card">
        <h2>Latest applications</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>ID</th><th>Scholarship</th><th>Term</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {apps.slice(0, 5).map((a) => (
                <tr key={a.application_id}>
                  <td>{a.application_id}</td>
                  <td>{a.scholarship_name}</td>
                  <td>{a.academic_year} {a.semester}</td>
                  <td><StatusBadge status={a.current_status} /></td>
                  <td><Link className="btn btn-sm" to={`/applications/${a.application_id}`}>View</Link></td>
                </tr>
              ))}
              {apps.length === 0 && <tr><td colSpan="5" className="empty">No applications yet.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="hint"><Link to="/applications">See all {apps.length} applications</Link></p>
      </div>

      <div className="card">
        <h2>Open for applications ({open.length})</h2>
        <ul>
          {open.map((s) => (
            <li key={s.scholarship_id}>
              <Link to={`/scholarships/${s.scholarship_id}`}>{s.scholarship_name}</Link>
            </li>
          ))}
          {open.length === 0 && <li>No scholarships are open right now.</li>}
        </ul>
      </div>
    </div>
  );
}
