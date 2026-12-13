// Online: the Vercel API URL. Locally: falls back to the Express server on port 3000.
import { getRole } from './role';

const BASE = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:3000`;

// An error from the API: message for the page, fields for the form
// (constructor stores the message, per-field errors and HTTP status)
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
      headers: {
        'X-Role': getRole(),
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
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

// Current student's profile
export const getMe = () => request('/me');

// All scholarships
export const listScholarships = () => request('/scholarships');
// One scholarship with its required documents
export const getScholarship = (id) => request(`/scholarships/${id}`);
// All academic terms
export const listTerms = () => request('/terms');

// List the student's applications, optionally filtered by search text (q) and status
export const listApplications = ({ q = '', status = '' } = {}) => {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (status) params.set('status', status);
  return request(`/applications?${params}`);
};
// One application
export const getApplication = (id) => request(`/applications/${id}`);
// Create (POST) a new application
export const createApplication = (body) => request('/applications', { method: 'POST', body });
// Update (PUT) an existing application
export const updateApplication = (id, body) => request(`/applications/${id}`, { method: 'PUT', body });
// Delete (DELETE) an application
export const deleteApplication = (id) => request(`/applications/${id}`, { method: 'DELETE' });
