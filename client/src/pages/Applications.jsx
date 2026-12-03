import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { API, readJson } from '../api';
import Pager, { usePaging } from '../Pager';

export default function Applications() {
  const location = useLocation();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.notice || '');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // wait a moment after typing before asking the server
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (statusFilter) params.set('status', statusFilter);

    fetch(`${API}/api/applications?${params}`)
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((data) => !cancelled && setItems(data))
      .catch(() => !cancelled && setError('Could not load applications. Please try again.'))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [query, statusFilter]);

  const paging = usePaging(items, 10, query + statusFilter);

  async function remove(a) {
    const ok = window.confirm(
      `Delete application #${a.application_id} (${a.student_name}, ${a.scholarship_name})? This cannot be undone.`
    );
    if (!ok) return;
    setNotice('');
    setError('');
    try {
      const res = await fetch(`${API}/api/applications/${a.application_id}`, { method: 'DELETE' });
      if (res.status === 204) {
        setItems((list) => list.filter((x) => x.application_id !== a.application_id));
        setNotice(`Application #${a.application_id} was deleted.`);
      } else {
        const data = await readJson(res);
        setError(data.error || 'Could not delete the application.');
      }
    } catch {
      setError('Cannot reach the server. Please try again.');
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Applications</h1>
          <p className="page-sub">Track scholarship applications and their status.</p>
        </div>
        <Link className="btn" to="/apply">New application</Link>
      </div>

      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}

      <div className="card">
        <div className="toolbar">
          <input
            type="search"
            aria-label="Search applications"
            placeholder="Search student, ID or scholarship..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Status</option>
            <option>Pending</option>
            <option>Under Review</option>
            <option>Approved</option>
            <option>Rejected</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Student</th>
                <th>Scholarship</th>
                <th>Term</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paging.shown.map((a) => (
                <tr key={a.application_id}>
                  <td>{a.application_id}</td>
                  <td>{a.student_name}<div className="latest">{a.student_number}</div></td>
                  <td>{a.scholarship_name}</td>
                  <td>{a.academic_year} {a.semester}</td>
                  <td>
                    <span className={`badge ${a.current_status.replace(' ', '-')}`}>
                      {a.current_status}
                    </span>
                  </td>
                  <td>
                    <div className="cell-actions">
                      <Link className="btn btn-sm" to={`/applications/${a.application_id}`}>View</Link>
                      <Link className="btn btn-sm btn-outline" to={`/applications/${a.application_id}/edit`}>
                        Edit
                      </Link>
                      <button type="button" className="btn-sm btn-danger" onClick={() => remove(a)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {loading && (
                <tr><td colSpan="6" className="empty">Loading applications...</td></tr>
              )}
              {!loading && items.length === 0 && !error && (
                <tr>
                  <td colSpan="6" className="empty">
                    {query || statusFilter ? 'No applications match your search.' : 'No applications yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pager paging={paging} />
      </div>
    </div>
  );
}
