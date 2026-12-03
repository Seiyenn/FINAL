// Online: the Vercel API URL. Locally: falls back to the Express server on port 3000.
const BASE = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:3000`;

// An error from the API: message for the page, fields for the form
export class ApiError extends Error {
  constructor(message, fields = {}, status = 0) {
    super(message);
    this.fields = fields;
    this.status = status;
  }
}

// The one place that calls fetch. Returns parsed JSON (or null for 204).
async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      ...options,
      headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Please try again.');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || 'Something went wrong.', data.fields, res.status);
  return data;
}

export const getMe = () => request('/me');

export const listScholarships = () => request('/scholarships');
export const getScholarship = (id) => request(`/scholarships/${id}`);
export const listTerms = () => request('/terms');

export const listApplications = ({ q = '', status = '' } = {}) => {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (status) params.set('status', status);
  return request(`/applications?${params}`);
};
export const getApplication = (id) => request(`/applications/${id}`);
export const createApplication = (body) => request('/applications', { method: 'POST', body });
export const updateApplication = (id, body) => request(`/applications/${id}`, { method: 'PUT', body });
export const deleteApplication = (id) => request(`/applications/${id}`, { method: 'DELETE' });
