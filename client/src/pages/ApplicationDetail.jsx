import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getApplication, updateApplication, deleteApplication } from '../api';
import { useRole } from '../role';

// The statuses staff can choose
const STATUS_OPTIONS = ['Pending', 'Under Review', 'Approved', 'Rejected'];

// Format a date only, like "December 12, 2026"
const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' });

// One application: progress timeline and details. Students can edit or delete it while Pending; staff change its status.
export default function ApplicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [app, setApp] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const staff = useRole().role === 'staff';

  useEffect(() => {
    // load the data from the API and show an error message if it fails
    async function load() {
      try {
        const data = await getApplication(id);
        setApp(data);
        setNewStatus(data.current_status);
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

  // staff: save the chosen status (PUT) and show the updated application
  async function saveStatus() {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const data = await updateApplication(id, { status: newStatus });
      setApp(data);
      setNotice(`Status changed to ${data.current_status}.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  if (error && !app) return <p className="error" role="alert">{error}</p>;
  if (!app) return <p>Loading...</p>;

  const pending = app.current_status === 'Pending';
  const decided = app.current_status === 'Approved' || app.current_status === 'Rejected';
  // progress steps, worked out from the current status
  const steps = [
    { title: 'Application submitted', state: 'done', detail: fmtDate(app.submission_date) },
    {
      title: 'Staff review',
      state: decided ? 'done' : app.current_status === 'Under Review' ? 'current' : 'todo',
      detail: decided
        ? 'Review completed'
        : app.current_status === 'Under Review'
          ? 'In progress'
          : 'Waiting for staff to start',
    },
    {
      title: 'Final decision',
      state: app.current_status === 'Rejected' ? 'rejected' : decided ? 'done' : 'todo',
      detail: decided ? app.current_status : staff ? 'Not decided yet' : 'You will be informed of the result here',
      pill: !decided,
    },
  ];

  return (
    <div>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}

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
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title"><h2>{staff ? 'Applicant details' : 'Your details'}</h2></div>
        {staff && <p><strong>Course:</strong> {app.course}, year {app.year_level}</p>}
        <p><strong>Contact number:</strong> {app.contact_number}</p>
        <p><strong>GWA:</strong> {Number(app.gwa).toFixed(2)}</p>
        <p><strong>Financial need:</strong> {app.financial_need}</p>
        <p><strong>Notes:</strong> {app.notes || 'None'}</p>
        {staff ? (
          <div className="status-form">
            <label htmlFor="new-status"><strong>Status</strong></label>
            <select id="new-status" value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
              {STATUS_OPTIONS.map((o) => <option key={o}>{o}</option>)}
            </select>
            <button type="button" className="btn" onClick={saveStatus} disabled={saving || newStatus === app.current_status}>
              {saving ? 'Saving...' : 'Update status'}
            </button>
          </div>
        ) : pending ? (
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
    </div>
  );
}
