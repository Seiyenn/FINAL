export const API = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:3000`;

function tokenExpired(token) {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(part));
    return payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

export function getToken() {
  const token = localStorage.getItem('token');
  if (token && tokenExpired(token)) {
    localStorage.clear();
    sessionStorage.setItem('sessionExpired', '1');
    return null;
  }
  return token;
}

export const getRole = () => localStorage.getItem('role');
export const isAdmin = () => !!getToken() && getRole() === 'Admin';
export const canReview = () => !!getToken() && ['Staff', 'Admin'].includes(getRole());
export const canApply = () => !!getToken() && ['Student', 'Admin'].includes(getRole());

export async function authFetch(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${getToken()}`,
    },
  });
  if (res.status === 401) {
    localStorage.clear();
    sessionStorage.setItem('sessionExpired', '1');
    window.location.href = '/login';
  }
  return res;
}