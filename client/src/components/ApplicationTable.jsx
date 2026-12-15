import ApplicationRow from './ApplicationRow';

const COLUMNS = [
  ['application_id', 'ID'],
  ['scholarship_name', 'Scholarship'],
  ['term', 'Term'],
  ['submission_date', 'Submitted'],
  ['current_status', 'Status'],
];

export default function ApplicationTable({ rows, sort, onSort, onDelete, loading, filtered, staff }) {
  const columns = staff ? [COLUMNS[0], ['student_name', 'Student'], ...COLUMNS.slice(1)] : COLUMNS;
  const span = columns.length + 2;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map(([key, label]) => (
              <th
                key={key}
                scope="col"
                aria-sort={sort.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
              >
                <button type="button" className="th-sort" onClick={() => onSort(key)}>
                  {label}{sort.key === key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}
                </button>
              </th>
            ))}
            <th scope="col">Progress</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <ApplicationRow key={a.application_id} application={a} onDelete={onDelete} staff={staff} />
          ))}
          {loading && <tr><td colSpan={span} className="empty">Loading applications...</td></tr>}
          {!loading && rows.length === 0 && (
            <tr>
              <td colSpan={span} className="empty">
                {filtered ? 'No applications match your search.' : 'No applications yet.'}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
