import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listScholarships } from '../api';

// Format a date like "Dec 12, 2026"
const fmt = (d) =>
  new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('en-PH', {
    month: 'short', day: 'numeric', year: 'numeric',
  });

// Scholarship cards with a search box; Apply Now is disabled when applications are closed
export default function Scholarships() {
  const navigate = useNavigate();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    // load the data from the API and show an error message if it fails
    async function load() {
      try {
        setItems(await listScholarships());
      } catch (e) {
        setError(e.message);
      }
    }
    load();
  }, []);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!items) return <p>Loading...</p>;

  const shown = items.filter((s) =>
    `${s.scholarship_name} ${s.description || ''}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Find your scholarship</h1>
          <p className="page-sub">Browse available scholarships and find the right one for you.</p>
        </div>
      </div>

      <div className="search-row">
        <div className="search-box">
          <input
            type="search"
            aria-label="Search scholarships"
            placeholder="Search scholarships..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" />
          </svg>
        </div>
      </div>

      <div className="sch-grid">
        {shown.map((s) => {
          const label = s.is_open ? 'Open' : 'Closed';
          return (
            <div className="sch-card" key={s.scholarship_id}>
              <h3>{s.scholarship_name}</h3>
              <p className="sch-desc">{s.description || 'No description provided.'}</p>
              <div className="sch-meta">
                <span className="sch-date">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M8 3v4M16 3v4M3 10h18" />
                  </svg>
                  Deadline: {fmt(s.application_end_date)}
                </span>
                <span className={`badge ${label}`}>{label}</span>
              </div>
              <div className="sch-btns">
                <Link className="btn btn-outline" to={`/scholarships/${s.scholarship_id}`}>
                  View Details
                </Link>
                <button
                  type="button"
                  disabled={!s.is_open}
                  onClick={() => navigate(`/apply?scholarship=${s.scholarship_id}`)}
                >
                  Apply Now
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {shown.length === 0 && <p className="empty">No scholarships found.</p>}
    </div>
  );
}
