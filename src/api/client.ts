import axios from 'axios';

let currentAccessToken: string | null =
  typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;

export function setAccessToken(token: string | null) {
  currentAccessToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem('auth_token', token);
    } else {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_refresh_token');
      localStorage.removeItem('auth_user');
    }
  }
}

export function getAccessToken(): string | null {
  return currentAccessToken;
}

const envBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const API_BASE = envBase ? (envBase.endsWith('/api/v1') ? envBase : `${envBase}/api/v1`) : '/api/v1';

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (currentAccessToken) {
    config.headers.Authorization = `Bearer ${currentAccessToken}`;
  }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz) {
      config.headers['x-client-timezone'] = tz;
    }
  } catch {
    // fallback if Intl not supported
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isAuthEndpoint =
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/refresh') ||
      originalRequest?.url?.includes('/auth/logout');

    // Only retry refresh for protected API calls on 401, never for login or refresh itself
    if (error.response?.status === 401 && !originalRequest?._retry && !isAuthEndpoint) {
      originalRequest._retry = true;
      try {
        const savedRefreshToken =
          typeof window !== 'undefined' ? localStorage.getItem('auth_refresh_token') : null;
        const refreshResponse = await axios.post(
          `${API_BASE}/auth/refresh`,
          { refreshToken: savedRefreshToken },
          { withCredentials: true }
        );
        const { accessToken: newToken, refreshToken: newRefreshToken, user: refreshedUser } =
          refreshResponse.data?.data || {};
        if (newToken) {
          setAccessToken(newToken);
          if (newRefreshToken && typeof window !== 'undefined') {
            localStorage.setItem('auth_refresh_token', newRefreshToken);
          }
          if (refreshedUser && typeof window !== 'undefined') {
            localStorage.setItem('auth_user', JSON.stringify(refreshedUser));
          }
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        }
      } catch (refreshErr) {
        setAccessToken(null);
        return Promise.reject(refreshErr);
      }
    }
    return Promise.reject(error);
  }
);
