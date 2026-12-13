import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { STEPS, progressOf } from '../progress';

// Format a date like "Dec 12, 2026"
const fmt = (d) =>
  new Date(d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

// One table row. Students get Edit and Delete while the application is Pending; staff only get View.
export default function ApplicationRow({ application: a, onDelete, staff }) {
  const pending = a.current_status === 'Pending';
  const step = progressOf(a);
  return (
    <tr>
      <td>{a.application_id}</td>
      {staff && <td>{a.student_name}<div className="latest">{a.student_number}</div></td>}
      <td>{a.scholarship_name}</td>
      <td>{a.academic_year} {a.semester}</td>
      <td>{fmt(a.submission_date)}</td>
      <td><StatusBadge status={a.current_status} /></td>
      <td>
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
      <td>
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
