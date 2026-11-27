import axios from 'axios';

// EXPO_PUBLIC_API_URL is the origin only (trailing slash tolerated). The API itself is
// mounted under /api; resolveAssetUrl paths (e.g. photoUrl) already include their own
// prefix from the server.
const API_ORIGIN = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

export const apiClient = axios.create({
  baseURL: `${API_ORIGIN}/api`,
});

export const resolveAssetUrl = (path?: string): string | undefined => (path ? `${API_ORIGIN}${path}` : undefined);

let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

apiClient.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});
