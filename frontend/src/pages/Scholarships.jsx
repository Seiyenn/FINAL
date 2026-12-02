import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API, authFetch, canReview, isAdmin } from '../api';
import Pager, { usePaging } from '../Pager';

const fmt = (d) =>
  new Date(d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

function isActive(s) {
  const now = new Date();
  return (
    now >= new Date(s.application_start_date) &&
    now < new Date(s.application_end_date).getTime() + 86400000
  );
}

export default function Scholarships() {
  const reviewer = canReview();
  const admin = isAdmin();
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [openId, setOpenId] = useState(null);
  const [details, setDetails] = useState({});

  useEffect(() => {
    fetch(`${API}/api/scholarships`)
      .then((r) => r.json())
      .then(setItems)
      .catch(() => setError('Could not load scholarships'));
  }, []);

  async function toggle(id) {
    if (openId === id) return setOpenId(null);
    setOpenId(id);
    if (!details[id]) {
      const data = await fetch(`${API}/api/scholarships/${id}`).then((r) => r.json());
      setDetails((d) => ({ ...d, [id]: data }));
    }
  }

  async function remove(s) {
    if (!window.confirm(`Delete "${s.scholarship_name}"? This cannot be undone.`)) return;
    const res = await authFetch(`${API}/api/scholarships/${s.scholarship_id}`, {
      method: 'DELETE',
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setItems((list) => list.filter((x) => x.scholarship_id !== s.scholarship_id));
    } else {
      alert(data.error || 'Could not delete the scholarship');
    }
  }

  const filtered = items.filter((s) => {
    const label = isActive(s) ? 'Active' : 'Inactive';
    return (
      s.scholarship_name.toLowerCase().includes(search.toLowerCase()) &&
      (statusFilter === '' || label === statusFilter)
    );
  });
  const paging = usePaging(filtered, 10, search + statusFilter);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Scholarships</h1>
          <p className="page-sub">Manage available scholarships in ParSU-SMART.</p>
        </div>
        {reviewer && (
          <Link className="btn" to="/scholarships/new">+ Add Scholarship</Link>
        )}
      </div>
      {error && <p className="error">{error}</p>}

      <div className="card">
        <div className="toolbar">
          <input
            placeholder="Search scholarships..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            <option>Active</option>
            <option>Inactive</option>
          </select>
        </div>

        <table>
          <thead>
            <tr>
              <th>Scholarship Name</th>
              <th>Deadline</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {paging.shown.map((s) => {
              const label = isActive(s) ? 'Active' : 'Inactive';
              const d = details[s.scholarship_id];
              return (
                <Fragment key={s.scholarship_id}>
                  <tr>
                    <td>{s.scholarship_name}</td>
                    <td>{fmt(s.application_end_date)}</td>
                    <td><span className={`badge ${label}`}>{label}</span></td>
                    <td>
                      <div className="cell-actions">
                        <button className="btn-sm" onClick={() => toggle(s.scholarship_id)}>
                          {openId === s.scholarship_id ? 'Hide' : 'View'}
                        </button>
                        {reviewer && (
                          <Link
                            className="btn btn-sm btn-outline"
                            to={`/scholarships/${s.scholarship_id}/edit`}
                          >
                            Edit
                          </Link>
                        )}
                        {admin && (
                          <button className="btn-sm btn-danger" onClick={() => remove(s)}>
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {openId === s.scholarship_id && (
                    <tr>
                      <td colSpan="4" style={{ background: '#fafbff' }}>
                        <p>{s.description}</p>
                        <p><strong>Eligibility:</strong> {s.eligibility_criteria}</p>
                        <p>
                          <strong>Application period:</strong>{' '}
                          {fmt(s.application_start_date)} to {fmt(s.application_end_date)}
                        </p>
                        <strong>Requirements:</strong>
                        <ul>
                          {d
                            ? d.requirements.map((r) => (
                                <li key={r.requirement_id}>
                                  {r.requirement_name}
                                  {r.is_mandatory ? ' (required)' : ' (optional)'}
                                </li>
                              ))
                            : <li>Loading...</li>}
                        </ul>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {filtered.length === 0 && (
              <tr><td colSpan="4" className="empty">No scholarships found.</td></tr>
            )}
          </tbody>
        </table>
        <Pager paging={paging} />
      </div>
    </div>
  );
}