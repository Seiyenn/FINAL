import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API, authFetch, canReview } from '../api';
import Summary from './Summary';

function StudentDashboard({ name }) {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    authFetch(`${API}/api/stats`).then((r) => r.json()).then(setStats);
    authFetch(`${API}/api/applications`)
      .then((r) => r.json())
      .then((rows) => setRecent(rows.slice(0, 5)));
  }, []);

  const cards = stats
    ? [
        { label: 'My Applications', value: stats.applications },
        { label: 'Active Scholarships', value: stats.activeScholarships },
        { label: 'Pending Applications', value: stats.pending },
        { label: 'Approved Applications', value: stats.approved },
      ]
    : [];

  return (
    <div>
      <h1>Dashboard</h1>
      <p className="page-sub">Welcome back, {name}!</p>

      <div className="stats">
        {cards.map((c) => (
          <div className="stat" key={c.label}>
            <div className="value">{c.value}</div>
            <div className="label">{c.label}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>Recent Applications</h2>
          <Link to="/applications">View All</Link>
        </div>
        <table style={{ marginTop: 14 }}>
          <thead>
            <tr>
              <th>Scholarship</th>
              <th>Application Date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((a) => (
              <tr key={a.application_id}>
                <td>{a.scholarship_name}</td>
                <td>
                  {new Date(a.submission_date).toLocaleDateString('en-PH', {
                    month: 'short', day: 'numeric', year: 'numeric',
                  })}
                </td>
                <td>
                  <span className={`badge ${a.current_status.replace(' ', '-')}`}>
                    {a.current_status}
                  </span>
                </td>
                <td>
                  <Link className="btn btn-sm" to={`/applications/${a.application_id}`}>View</Link>
                </td>
              </tr>
            ))}
            {recent.length === 0 && (
              <tr><td colSpan="4" className="empty">No applications yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const name = localStorage.getItem('name') || '';

  if (canReview()) {
    return (
      <Summary
        title="Dashboard"
        subtitle={`Welcome back, ${name}! Here is what needs attention.`}
      />
    );
  }
  return <StudentDashboard name={name} />;
}