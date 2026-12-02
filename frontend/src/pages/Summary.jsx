import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API, authFetch, canReview } from '../api';

const fmt = (d) =>
  new Date(d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const waiting = (days) => (days <= 0 ? 'Today' : plural(days, 'day'));

export default function Summary({
  title = 'Application Summary',
  subtitle = 'What needs attention right now.',
}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!canReview()) return;
    authFetch(`${API}/api/summary`)
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(setData)
      .catch(() => setError('Could not load the summary'));
  }, []);

  if (!canReview()) return <p className="error">Staff and admin only.</p>;
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>Loading...</p>;

  const { byStatus, pending, incomplete, unverified } = data;
  const docsToVerify = unverified.reduce((sum, r) => sum + r.pending_docs, 0);

  const lines = [];
  lines.push(
    pending.length
      ? `${plural(pending.length, 'application')} ${pending.length === 1 ? 'is' : 'are'} still pending.`
      : 'No applications are waiting in Pending.'
  );
  if (pending.length) {
    const oldest = pending[0];
    lines.push(
      `The longest wait is ${oldest.student_name} (${oldest.scholarship_name}), submitted ${waiting(oldest.days_waiting).toLowerCase()}${oldest.days_waiting > 0 ? ' ago' : ''}.`
    );
  }
  lines.push(
    incomplete.length
      ? `${plural(incomplete.length, 'application')} ${incomplete.length === 1 ? 'is' : 'are'} missing required documents.`
      : 'Every open application has all its required documents.'
  );
  lines.push(
    docsToVerify
      ? `${plural(docsToVerify, 'document')} across ${plural(unverified.length, 'application')} ${docsToVerify === 1 ? 'is' : 'are'} waiting to be verified.`
      : 'No documents are waiting to be verified.'
  );

  const cards = [
    { label: 'Pending Applications', value: byStatus.Pending },
    { label: 'Under Review', value: byStatus['Under Review'] },
    { label: 'Incomplete Submissions', value: incomplete.length },
    { label: 'Documents to Verify', value: docsToVerify },
  ];

  return (
    <div>
      <h1>{title}</h1>
      <p className="page-sub">{subtitle}</p>

      <div className="stats">
        {cards.map((c) => (
          <div className="stat" key={c.label}>
            <div className="value">{c.value}</div>
            <div className="label">{c.label}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Overview</h2>
        <ul>
          {lines.map((l) => <li key={l}>{l}</li>)}
        </ul>
      </div>

      <div className="card">
        <h2>Pending applications ({pending.length})</h2>
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Scholarship</th>
              <th>Submitted</th>
              <th>Waiting</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {pending.map((a) => (
              <tr key={a.application_id}>
                <td>{a.student_name} ({a.student_number})</td>
                <td>{a.scholarship_name}</td>
                <td>{fmt(a.submission_date)}</td>
                <td>{waiting(a.days_waiting)}</td>
                <td><Link className="btn btn-sm" to={`/applications/${a.application_id}`}>View</Link></td>
              </tr>
            ))}
            {pending.length === 0 && (
              <tr><td colSpan="5" className="empty">Nothing pending.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h2>Incomplete submissions ({incomplete.length})</h2>
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Scholarship</th>
              <th>Status</th>
              <th>Missing documents</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {incomplete.map((a) => (
              <tr key={a.application_id}>
                <td>{a.student_name} ({a.student_number})</td>
                <td>{a.scholarship_name}</td>
                <td>
                  <span className={`badge ${a.current_status.replace(' ', '-')}`}>
                    {a.current_status}
                  </span>
                </td>
                <td>{a.missing}</td>
                <td><Link className="btn btn-sm" to={`/applications/${a.application_id}`}>View</Link></td>
              </tr>
            ))}
            {incomplete.length === 0 && (
              <tr><td colSpan="5" className="empty">No incomplete submissions.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h2>Waiting for document verification ({unverified.length})</h2>
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Scholarship</th>
              <th>Status</th>
              <th>Documents to verify</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {unverified.map((a) => (
              <tr key={a.application_id}>
                <td>{a.student_name} ({a.student_number})</td>
                <td>{a.scholarship_name}</td>
                <td>
                  <span className={`badge ${a.current_status.replace(' ', '-')}`}>
                    {a.current_status}
                  </span>
                </td>
                <td>{a.pending_docs}</td>
                <td><Link className="btn btn-sm" to={`/applications/${a.application_id}`}>View</Link></td>
              </tr>
            ))}
            {unverified.length === 0 && (
              <tr><td colSpan="5" className="empty">Nothing to verify.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}