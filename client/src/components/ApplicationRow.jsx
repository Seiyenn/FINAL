import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';

const fmt = (d) =>
  new Date(d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

// One table row. Edit and Delete only appear while the application is Pending.
export default function ApplicationRow({ application: a, onDelete }) {
  const pending = a.current_status === 'Pending';
  return (
    <tr>
      <td>{a.application_id}</td>
      <td>{a.scholarship_name}</td>
      <td>{a.academic_year} {a.semester}</td>
      <td>{fmt(a.submission_date)}</td>
      <td><StatusBadge status={a.current_status} /></td>
      <td>
        <div className="cell-actions">
          <Link className="btn btn-sm" to={`/applications/${a.application_id}`}>View</Link>
          {pending && (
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
