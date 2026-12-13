import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { STEPS, progressOf } from '../progress';

// Format a date like "Dec 12, 2026"
const fmt = (d) =>
  new Date(d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

// One table row (the data-label texts are shown as captions when the table turns into cards on phones). Students get Edit and Delete while the application is Pending; staff only get View.
export default function ApplicationRow({ application: a, onDelete, staff }) {
  const pending = a.current_status === 'Pending';
  const step = progressOf(a);
  return (
    <tr>
      <td data-label="ID">{a.application_id}</td>
      {staff && <td data-label="Student">{a.student_name}<div className="latest">{a.student_number}</div></td>}
      <td data-label="Scholarship">{a.scholarship_name}</td>
      <td data-label="Term">{a.academic_year} {a.semester}</td>
      <td data-label="Submitted">{fmt(a.submission_date)}</td>
      <td data-label="Status"><StatusBadge status={a.current_status} /></td>
      <td data-label="Progress">
        <div
          className={`progress ${a.current_status.replace(' ', '-')}`}
          role="progressbar"
          aria-label="Application progress"
          aria-valuemin={0}
          aria-valuemax={STEPS}
          aria-valuenow={step}
        >
          <span style={{ width: `${(step / STEPS) * 100}%` }} />
        </div>
        <div className="latest">Step {step} of {STEPS}</div>
      </td>
      <td data-label="Actions">
        <div className="cell-actions">
          <Link className="btn btn-sm" to={`/applications/${a.application_id}`}>View</Link>
          {pending && !staff && (
            <>
              <Link className="btn btn-sm btn-outline" to={`/applications/${a.application_id}/edit`}>Edit</Link>
              <button type="button" className="btn-sm btn-danger" onClick={() => onDelete(a)}>Delete</button>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}
