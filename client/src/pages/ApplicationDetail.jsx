import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getApplication, deleteApplication } from '../api';

// Format a date and time, like "12/12/2026, 2:43:38 PM"
const fmt = (d) => new Date(d).toLocaleString('en-PH');
// Format a date only, like "December 12, 2026"
const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' });

// One application: progress timeline, status history, details and the required documents
export default function ApplicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [app, setApp] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    // load the data from the API and show an error message if it fails
    async function load() {
      try {
        setApp(await getApplication(id));
      } catch (e) {
        setError(e.message);
      }
    }
    load();
  }, [id]);

  // ask for confirmation, delete (DELETE) the application, then go back to the list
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
  const decided = app.current_status === 'Approved' || app.current_status === 'Rejected';
  const lastEntry = app.history[app.history.length - 1];
  const reviewEntry = app.history.find((h) => h.status === 'Under Review');

  // progress steps, worked out from the real status history
  const steps = [
    {
      title: 'Application submitted',
      state: 'done',
      detail: fmtDate(app.history[0] ? app.history[0].status_date : app.submission_date),
    },
    {
      title: 'Staff review',
      state: decided ? 'done' : app.current_status === 'Under Review' ? 'current' : 'todo',
      detail: decided
        ? 'Review completed'
        : app.current_status === 'Under Review'
          ? `In progress${reviewEntry ? `, since ${fmtDate(reviewEntry.status_date)}` : ''}`
          : 'Waiting for staff to start',
    },
    {
      title: 'Final decision',
      state: app.current_status === 'Rejected' ? 'rejected' : decided ? 'done' : 'todo',
      detail: decided
        ? `${app.current_status}, ${fmtDate(lastEntry.status_date)}`
        : 'You will be informed of the result here',
      pill: !decided,
    },
  ];

  return (
    <div>
      <div className="detail-head">
        <div className="head-row">
          <span className="head-tile">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5M9 13h6M9 17h6" />
            </svg>
          </span>
          <div>
            <h1>Application #{app.application_id}</h1>
            <p className="head-sub">
              {app.student_name} ({app.student_number}) &middot; Applied for{' '}
              <strong>{app.scholarship_name}</strong> &middot; {app.academic_year} {app.semester}
            </p>
          </div>
        </div>
        <div className="detail-meta">
          <span>
            Current status:{' '}
            <span className={`badge ${app.current_status.replace(' ', '-')}`}>
              {app.current_status}
            </span>
          </span>
          <span>Submitted: <strong>{fmtDate(app.submission_date)}</strong></span>
        </div>
      </div>

      <div className="card">
        <div className="card-title">
          <span className="tile">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />
            </svg>
          </span>
          <h2>Application progress</h2>
        </div>
        <div className="progress-body">
          <div className="progress-main">
            <ol className="timeline">
              {steps.map((st) => (
                <li key={st.title} className={`tl-step ${st.state}`}>
                  <span className="tl-dot" />
                  <div className="tl-text">
                    <strong>{st.title}</strong>
                    <span className={st.pill ? 'pill' : undefined}>{st.detail}</span>
                  </div>
                </li>
              ))}
            </ol>

            <h3 className="tl-sub">History</h3>
            <ul className="tl-history">
              {app.history.map((h) => (
                <li key={h.history_no}>
                  <div>
                    <strong>{h.status}</strong>
                    {h.remarks ? <span>{h.remarks}</span> : null}
                  </div>
                  <div className="latest">{fmt(h.status_date)}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title"><h2>Your details</h2></div>
        <p><strong>Contact number:</strong> {app.contact_number}</p>
        <p><strong>GWA:</strong> {Number(app.gwa).toFixed(2)}</p>
        <p><strong>Financial need:</strong> {app.financial_need}</p>
        <p><strong>Notes:</strong> {app.notes || 'None'}</p>
        {pending ? (
          <div className="cell-actions">
            <Link className="btn" to={`/applications/${app.application_id}/edit`}>Edit</Link>
            <button type="button" className="btn-danger" onClick={remove}>Delete</button>
          </div>
        ) : (
          <p className="hint">
            This application is {app.current_status}, so it can no longer be edited or deleted.
          </p>
        )}
      </div>

      <div className="card">
        <div className="card-title">
          <span className="tile">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            </svg>
          </span>
          <h2>Required documents</h2>
        </div>
        <ul>
          {app.requirements.map((r) => (
            <li key={r.requirement_name}>
              {r.requirement_name}{' '}
              <span className="latest">({r.is_mandatory ? 'required' : 'optional'})</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
