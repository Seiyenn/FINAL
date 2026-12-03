import { useEffect, useState } from 'react';
import { Routes, Route, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { getMe } from './api';
import Dashboard from './pages/Dashboard';
import Scholarships from './pages/Scholarships';
import ScholarshipDetail from './pages/ScholarshipDetail';
import Terms from './pages/Terms';
import Applications from './pages/Applications';
import ApplicationDetail from './pages/ApplicationDetail';
import Apply from './pages/Apply';
import EditApplication from './pages/EditApplication';

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false); // phone drawer, closed when the app opens
  const [student, setStudent] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  // pages one level below a section get a back arrow
  const path = location.pathname;
  let backTo = null;
  if (path.startsWith('/scholarships/')) backTo = '/scholarships';
  else if (path === '/apply' || path.startsWith('/applications/')) backTo = '/applications';

  useEffect(() => {
    getMe().then(setStudent).catch(() => {});
  }, []);

  // close the phone menu after choosing a page, and when Escape is pressed
  useEffect(() => setMenuOpen(false), [path]);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="layout">
      <div
        className={`backdrop ${menuOpen ? 'show' : ''}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />
      <aside id="sidebar" className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand">
          <img src="/logo.png" alt="" onError={(e) => (e.target.style.display = 'none')} />
          <h2>ParSU-SMART</h2>
          <p>Scholarship Management and Application Records Tracking System</p>
        </div>

        <nav className="side-nav" aria-label="Main">
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/scholarships">Scholarships</NavLink>
          <NavLink to="/terms">Terms</NavLink>
          <NavLink to="/applications">My Applications</NavLink>
          <NavLink to="/apply">Apply</NavLink>
        </nav>
      </aside>

      <div className="main">
        <header className="topbar">
          <button
            type="button"
            className="hamburger"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="sidebar"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="bars" />
          </button>
          {backTo && (
            <button className="back-btn" onClick={() => navigate(backTo)} aria-label="Back">
              &larr;
            </button>
          )}
          <span className="spacer" />
          {student && <span className="user-chip">{student.student_name}</span>}
        </header>

        <main className="content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/scholarships" element={<Scholarships />} />
            <Route path="/scholarships/:id" element={<ScholarshipDetail />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/applications" element={<Applications />} />
            <Route path="/applications/:id" element={<ApplicationDetail />} />
            <Route path="/applications/:id/edit" element={<EditApplication />} />
            <Route path="/apply" element={<Apply />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
