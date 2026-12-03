// On Vercel this comes from VITE_API_URL; locally it falls back to port 3000
export const API = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:3000`;

// Reads the JSON body of a response; returns {} if there is none (for example 204)
export const readJson = (res) => res.json().catch(() => ({}));
