import axios from 'axios';

const TOKEN_KEY = 'sms_access_token';

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// VITE_API_URL is the origin only (e.g. http://localhost:3000, or empty/relative in production;
// trailing slash tolerated). The API itself is mounted under /api; resolveAssetUrl paths (e.g.
// photoUrl) already include their own /api/... prefix from the server, so only the origin gets
// prepended there.
const API_ORIGIN = import.meta.env.VITE_API_URL.replace(/\/+$/, '');

export const apiClient = axios.create({
  baseURL: `${API_ORIGIN}/api`,
});

export const resolveAssetUrl = (path?: string): string | undefined => (path ? `${API_ORIGIN}${path}` : undefined);

apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      tokenStorage.clear();
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  },
);
