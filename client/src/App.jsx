import { useEffect, useState } from 'react';
import { Routes, Route, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Applications from './pages/Applications';
import ApplicationDetail from './pages/ApplicationDetail';
import Apply from './pages/Apply';
import EditApplication from './pages/EditApplication';

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false); // phone drawer, closed when the app opens
  const location = useLocation();
  const navigate = useNavigate();

  // pages one level below the list get a back arrow
  const backTo =
    location.pathname === '/applications' || location.pathname === '/' ? null : '/applications';

  // close the phone menu after choosing a page, and when Escape is pressed
  useEffect(() => setMenuOpen(false), [location.pathname]);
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
          <NavLink to="/applications" end>Applications</NavLink>
          <NavLink to="/apply">New application</NavLink>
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
            <button className="back-btn" onClick={() => navigate(backTo)} aria-label="Back to applications">
              &larr;
            </button>
          )}
        </header>

        <main className="content">
          <Routes>
            <Route path="/applications" element={<Applications />} />
            <Route path="/applications/:id" element={<ApplicationDetail />} />
            <Route path="/applications/:id/edit" element={<EditApplication />} />
            <Route path="/apply" element={<Apply />} />
            <Route path="*" element={<Navigate to="/applications" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
