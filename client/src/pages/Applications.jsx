import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { listApplications, deleteApplication } from '../api';
import { useRole } from '../role';
import Pager, { usePaging } from '../Pager';
import SearchBar from '../components/SearchBar';
import ApplicationTable from '../components/ApplicationTable';

const sortValue = (a, key) =>
  key === 'term' ? `${a.academic_year} ${a.semester}` : a[key];

export default function Applications() {
  const location = useLocation();
  const staff = useRole().role === 'staff';
  const [params] = useSearchParams();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.notice || '');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState(params.get('status') || '');
  const [sort, setSort] = useState({ key: 'submission_date', dir: 'desc' });

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    async function load() {
      try {
        const data = await listApplications({ q: query, status });
        if (!cancelled) setItems(data);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [query, status]);

  const sorted = useMemo(() => {
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...items].sort((x, y) => {
      const a = sortValue(x, sort.key);
      const b = sortValue(y, sort.key);
      return (a < b ? -1 : a > b ? 1 : 0) * dir;
    });
  }, [items, sort]);

  const paging = usePaging(sorted, 10, query + status + sort.key + sort.dir);

  const onSort = (key) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));

  async function remove(a) {
    if (!window.confirm(`Delete application #${a.application_id} (${a.scholarship_name})? This cannot be undone.`)) return;
    setNotice('');
    setError('');
    try {
      await deleteApplication(a.application_id);
      setItems((list) => list.filter((x) => x.application_id !== a.application_id));
      setNotice(`Application #${a.application_id} was deleted.`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{staff ? 'Applications' : 'My Applications'}</h1>
          <p className="page-sub">
            {staff
              ? 'Review the applications of all students.'
              : 'Track your scholarship applications and their status.'}
          </p>
        </div>
        {!staff && <Link className="btn" to="/apply">New application</Link>}
      </div>

      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}

      <div className="card">
        <SearchBar search={search} onSearch={setSearch} status={status} onStatus={setStatus} />
        <ApplicationTable
          rows={paging.shown}
          sort={sort}
          onSort={onSort}
          onDelete={remove}
          staff={staff}
          loading={loading}
          filtered={!!(query || status)}
        />
        <Pager paging={paging} />
      </div>
    </div>
  );
}
