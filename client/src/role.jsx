import { createContext, useContext, useState } from 'react';

// The demo role: 'student' (default) or 'staff'. It only changes the screens,
// it is not a login. The API gets it as the X-Role header (see api.js).
let current = 'student';
try {
  if (localStorage.getItem('role') === 'staff') current = 'staff';
} catch {
  /* storage blocked: stay on student */
}

// The role the next API call should send
export const getRole = () => current;

const RoleContext = createContext({ role: 'student', toggle: () => {} });

// Holds the role for the whole app and remembers it between visits
export function RoleProvider({ children }) {
  const [role, setRole] = useState(current);

  // switch between the student and staff screens
  function toggle() {
    current = role === 'staff' ? 'student' : 'staff';
    try {
      localStorage.setItem('role', current);
    } catch {
      /* storage blocked: the choice just is not remembered */
    }
    setRole(current);
  }

  return <RoleContext.Provider value={{ role, toggle }}>{children}</RoleContext.Provider>;
}

// Read the current role and the toggle function inside any component
export const useRole = () => useContext(RoleContext);
