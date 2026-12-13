import { useEffect, useState } from 'react';
import { useRole } from './role';
import { Routes, Route, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Scholarships from './pages/Scholarships';
import ScholarshipDetail from './pages/ScholarshipDetail';
import Terms from './pages/Terms';
import Applications from './pages/Applications';
import ApplicationDetail from './pages/ApplicationDetail';
import Apply from './pages/Apply';
import EditApplication from './pages/EditApplication';

// Page titles for the top bar (the applications title differs for staff)
const TITLES = [
  [/^\/$/, 'Dashboard'],
  [/^\/scholarships\/\d+/, 'Scholarship details'],
  [/^\/scholarships/, 'Scholarships'],
  [/^\/terms/, 'Academic terms'],
  [/^\/applications\/\d+\/edit/, 'Edit application'],
  [/^\/applications\/\d+/, 'Application details'],
  [/^\/applications/, 'My applications'],
  [/^\/apply/, 'New application'],
];

// Wrapper that draws the icon shapes inside a 24x24 SVG
function Icon({ children }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg>;
}
// Sidebar icons
const icons = {
  home: (
    <Icon>
      <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
    </Icon>
  ),
  award: (
    <Icon><circle cx="12" cy="8" r="5" /><path d="M8.5 13 7 22l5-3 5 3-1.5-9" /></Icon>
  ),
  file: (
    <Icon>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5M9 13h6M9 17h6" />
    </Icon>
  ),
  calendar: (
    <Icon><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18" /></Icon>
  ),
  plus: (
    <Icon><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></Icon>
  ),
};

// Page shell: sidebar, top bar and the routes. Everything else renders inside <main>.
export default function App() {
  const [menuOpen, setMenuOpen] = useState(false); // phone drawer, closed when the app opens
  const location = useLocation();
  const navigate = useNavigate();
  const { role, toggle } = useRole();
  const staff = role === 'staff';

  const path = location.pathname;
  const pageTitle = staff && /^\/applications$/.test(path)
    ? 'Applications'
    : (TITLES.find(([re]) => re.test(path)) || [])[1] || '';

  // pages one level below a section get a back arrow
  let backTo = null;
  if (path.startsWith('/scholarships/')) backTo = '/scholarships';
  else if (path === '/apply' || path.startsWith('/applications/')) backTo = '/applications';

  // close the phone menu after choosing a page, and when Escape is pressed
  useEffect(() => setMenuOpen(false), [path]);
  useEffect(() => {
    // closes the menu when Escape is pressed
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
          <NavLink to="/" end>{icons.home}Dashboard</NavLink>
          {!staff && <NavLink to="/scholarships">{icons.award}Scholarships</NavLink>}
          {!staff && <NavLink to="/terms">{icons.calendar}Terms</NavLink>}
          <NavLink to="/applications">{icons.file}{staff ? 'Applications' : 'My Applications'}</NavLink>
          {!staff && <NavLink to="/apply">{icons.plus}Apply</NavLink>}
        </nav>

        <div className="side-bottom">
          <button
            type="button"
            className="role-switch"
            onClick={() => {
              toggle();
              navigate('/');
            }}
          >
            {staff ? 'Switch to student view' : 'Switch to staff view'}
          </button>
        </div>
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
          <div className="heading">
            <span className="page-eyebrow">{staff ? 'Staff portal' : 'Student portal'}</span>
            <span className="page-title">{pageTitle}</span>
          </div>
          <span className="spacer" />
        </header>

        <main className="content">
          {/* key = role, so every page loads fresh data after the switch */}
          <Routes key={role}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/applications" element={<Applications />} />
            <Route path="/applications/:id" element={<ApplicationDetail />} />
            {!staff && <Route path="/scholarships" element={<Scholarships />} />}
            {!staff && <Route path="/scholarships/:id" element={<ScholarshipDetail />} />}
            {!staff && <Route path="/terms" element={<Terms />} />}
            {!staff && <Route path="/applications/:id/edit" element={<EditApplication />} />}
            {!staff && <Route path="/apply" element={<Apply />} />}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
