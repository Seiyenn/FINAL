import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API, authFetch, getRole } from '../api';
import Pager, { usePaging } from '../Pager';

const fmt = (d) =>
  new Date(d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

export default function Applications() {
  const student = getRole() === 'Student';
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    authFetch(`${API}/api/applications`)
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(setItems)
      .catch(() => setError('Please log in to see applications'));
  }, []);

  const filtered = items.filter((a) => {
    const text = `${a.student_name} ${a.student_number} ${a.scholarship_name}`.toLowerCase();
    return (
      text.includes(search.toLowerCase()) &&
      (statusFilter === '' || a.current_status === statusFilter)
    );
  });
  const paging = usePaging(filtered, 10, search + statusFilter);

  return (
    <div>
      <h1>{student ? 'My Applications' : 'Applications'}</h1>
      <p className="page-sub">Track scholarship applications and their status.</p>
      {error && <p className="error">{error}</p>}

      <div className="card">
        <div className="toolbar">
          <input
            placeholder={student ? 'Search scholarships...' : 'Search student or scholarship...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            <option>Pending</option>
            <option>Under Review</option>
            <option>Approved</option>
            <option>Rejected</option>
          </select>
        </div>

        <table>
          <thead>
            <tr>
              <th>ID</th>
              {!student && <th>Student Name</th>}
              <th>Scholarship</th>
              <th>Term</th>
              <th>Status</th>
              {student && <th>Latest update</th>}
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {paging.shown.map((a) => (
              <tr key={a.application_id}>
                <td>{a.application_id}</td>
                {!student && <td>{a.student_name}</td>}
                <td>{a.scholarship_name}</td>
                <td>{a.academic_year} {a.semester}</td>
                <td>
                  <span className={`badge ${a.current_status.replace(' ', '-')}`}>
                    {a.current_status}
                  </span>
                  {student && a.has_update ? <span className="badge New">New</span> : null}
                </td>
                {student && (
                  <td>
                    <div>{a.latest_remark || 'No remarks yet'}</div>
                    <div className="latest">{a.latest_update ? fmt(a.latest_update) : ''}</div>
                  </td>
                )}
                <td>
                  <Link className="btn btn-sm" to={`/applications/${a.application_id}`}>View</Link>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan="6" className="empty">No applications found.</td></tr>
            )}
          </tbody>
        </table>
        <Pager paging={paging} />
      </div>
    </div>
  );
}