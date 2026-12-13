import { useEffect, useState } from 'react';
import { listTerms } from '../api';

// Format a date like "Dec 12, 2026"
const fmt = (d) =>
  new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('en-PH', {
    month: 'short', day: 'numeric', year: 'numeric',
  });

// Academic terms with their dates, Current / Ended / Upcoming status and the student's application count for each
export default function Terms() {
  const [terms, setTerms] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    // load the data from the API and show an error message if it fails
    async function load() {
      try {
        setTerms(await listTerms());
      } catch (e) {
        setError(e.message);
      }
    }
    load();
  }, []);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!terms) return <p>Loading...</p>;

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Academic Terms</h1>
          <p className="page-sub">The terms you can apply under.</p>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Term</th><th>Dates</th><th>Status</th><th>My applications</th></tr>
            </thead>
            <tbody>
              {terms.map((t) => (
                <tr key={t.term_id}>
                  <td>{t.academic_year} {t.semester}</td>
                  <td>{fmt(t.start_date)} to {fmt(t.end_date)}</td>
                  <td>
                    {t.is_current && <span className="badge Active">Current</span>}
                    {t.is_past && <span className="badge Inactive">Ended</span>}
                    {!t.is_current && !t.is_past && <span className="badge Under-Review">Upcoming</span>}
                  </td>
                  <td>{t.my_applications}</td>
                </tr>
              ))}
              {terms.length === 0 && <tr><td colSpan="4" className="empty">No terms yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
