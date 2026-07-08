import axios from "axios";

// The backend now serves this app's static build directly (single-domain
// deployment), so the API defaults to a same-origin relative path. Set
// VITE_API_URL only for local dev, when the backend runs on a different port.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  // Send/receive the httpOnly "token" cookie set by the backend on login.
  // This replaces the old localStorage-token + Authorization-header flow
  // with a secure, XSS-resistant session mechanism.
  withCredentials: true,
});

export default api;
