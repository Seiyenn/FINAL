import { createContext, useContext, useState } from 'react';
let current = 'student';
try {
  if (localStorage.getItem('role') === 'staff') current = 'staff';
} catch {
}

export const getRole = () => current;

const RoleContext = createContext({ role: 'student', toggle: () => {} });
export function RoleProvider({ children }) {
  const [role, setRole] = useState(current);

  function toggle() {
    current = role === 'staff' ? 'student' : 'staff';
    try {
      localStorage.setItem('role', current);
    } catch {}
    setRole(current);
  }

  return <RoleContext.Provider value={{ role, toggle }}>{children}</RoleContext.Provider>;
}

export const useRole = () => useContext(RoleContext);
