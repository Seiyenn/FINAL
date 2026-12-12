import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMe, listApplications, listScholarships } from '../api';
import { STEPS, progressOf } from '../progress';

const DAY = 86400000;
const fmt = (d) =>
  new Date(d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
const dateOnly = (d) => new Date(`${String(d).slice(0, 10)}T00:00:00`);

function Ico({ children }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg>;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

const daysLeft = (s) => Math.ceil((dateOnly(s.application_end_date).getTime() + DAY - Date.now()) / DAY);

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
  const open = scholarships
    .filter((s) => s.is_open)
    .sort((a, b) => dateOnly(a.application_end_date) - dateOnly(b.application_end_date));
  const latest = apps[0];
  const inReview = count('Under Review');

  const sub =
    apps.length === 0
      ? 'You have not applied yet. Explore the open scholarships to get started.'
      : inReview > 0
        ? `You have ${inReview} application${inReview === 1 ? '' : 's'} under review.`
        : 'Here is where your applications stand.';

  const cards = [
    {
      label: 'Pending', value: count('Pending'), sub: 'Waiting for review', status: 'Pending',
      icon: <Ico><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Ico>,
    },
    {
      label: 'Under review', value: inReview, sub: 'Being checked by staff', status: 'Under Review',
      icon: <Ico><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></Ico>,
    },
    {
      label: 'Approved', value: count('Approved'), sub: 'Final decision made', status: 'Approved',
      icon: <Ico><path d="M5 12l5 5 9-10" /></Ico>,
    },
    {
      label: 'Rejected', value: count('Rejected'), sub: 'Not selected', status: 'Rejected',
      icon: <Ico><path d="M6 6l12 12M18 6L6 18" /></Ico>,
    },
  ];

  return (
    <div>
      <div className="hero">
        <div>
          <h1>{greeting()}, {me.first_name}.</h1>
          <p className="page-sub">{sub}</p>
        </div>
        <Link className="btn" to="/scholarships">Explore scholarships</Link>
      </div>

      <div className="stats">
        {cards.map((c) => (
          <Link
            key={c.label}
            className="stat"
            to={`/applications?status=${encodeURIComponent(c.status)}`}
          >
            <span className="tile">{c.icon}</span>
            <div className="value">{c.value}</div>
            <div className="label">{c.label}</div>
            <div className="sub">{c.sub}</div>
          </Link>
        ))}
      </div>

      {latest ? (
        <div className="feature">
          <div className="feature-main">
            <span className="tile dark">
              <Ico>
                <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                <path d="M14 3v5h5M9 13h6M9 17h6" />
              </Ico>
            </span>
            <div>
              <div className="feature-title">
                <strong>{latest.scholarship_name}</strong>
                <span className={`badge ${latest.current_status.replace(' ', '-')}`}>
                  {latest.current_status}
                </span>
              </div>
              <div className="latest">
                Application #{latest.application_id} · Submitted {fmt(latest.submission_date)}
              </div>
            </div>
          </div>
          <div className="feature-progress">
            <div className="progress-head">
              <span>Review progress</span>
              <span>Step {progressOf(latest)} of {STEPS}</span>
            </div>
            <div
              className={`progress wide ${latest.current_status.replace(' ', '-')}`}
              role="progressbar"
              aria-label="Application progress"
              aria-valuemin={0}
              aria-valuemax={STEPS}
              aria-valuenow={progressOf(latest)}
            >
              <span style={{ width: `${(progressOf(latest) / STEPS) * 100}%` }} />
            </div>
          </div>
          <Link className="btn btn-outline" to={`/applications/${latest.application_id}`}>
            View details
          </Link>
        </div>
      ) : (
        <div className="feature">
          <div>
            <strong>No applications yet</strong>
            <div className="latest">Pick a scholarship and submit your first application.</div>
          </div>
          <Link className="btn" to="/apply">New application</Link>
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <div className="card-head">
            <h2>Recent applications</h2>
            <Link to="/applications">View all</Link>
          </div>
          {apps.slice(1, 11).map((a) => (
            <div className="list-row" key={a.application_id}>
              <div>
                <div className="row-title">{a.scholarship_name}</div>
                <div className="latest">Submitted {fmt(a.submission_date)}</div>
              </div>
              <div className="row-end">
                <span className={`badge ${a.current_status.replace(' ', '-')}`}>
                  {a.current_status}
                </span>
                <Link className="btn btn-sm btn-outline" to={`/applications/${a.application_id}`}>
                  View
                </Link>
              </div>
            </div>
          ))}
          {apps.length < 2 && <p className="empty">No other applications yet.</p>}
        </div>

        <div className="card">
          <div className="card-head"><h2>Upcoming deadlines</h2></div>
          {open.slice(0, 4).map((s) => {
            const end = dateOnly(s.application_end_date);
            const left = daysLeft(s);
            return (
              <div className="list-row" key={s.scholarship_id}>
                <div className="deadline">
                  <div className="date-tile">
                    <span>{end.toLocaleDateString('en-PH', { month: 'short' })}</span>
                    <strong>{end.getDate()}</strong>
                  </div>
                  <div>
                    <Link className="row-title" to={`/scholarships/${s.scholarship_id}`}>
                      {s.scholarship_name}
                    </Link>
                    <div className="latest">
                      {left <= 1 ? 'Last day to apply' : `${left} days remaining`}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {open.length === 0 && <p className="empty">No scholarships are open right now.</p>}
        </div>
      </div>
    </div>
  );
}
