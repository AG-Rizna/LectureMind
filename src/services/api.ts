import axios from 'axios';
import { auth } from '../lib/firebase';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

// Hold university email/password Bearer token strictly in JS memory rather than localStorage/sessionStorage
let inMemoryAuthToken: string | null = null;

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token || null;
}

export function clearAuthStorage(): void {
  inMemoryAuthToken = null;
}

export async function getActiveBearerToken(): Promise<string | null> {
  if (auth.currentUser) {
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return inMemoryAuthToken;
    }
  }
  return inMemoryAuthToken;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
});

api.interceptors.request.use(async (config) => {
  const token = await getActiveBearerToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const reqUrl = error.config?.url || '';
      if (
        !reqUrl.includes('/auth/login') &&
        !reqUrl.includes('/auth/register') &&
        !reqUrl.includes('/auth/reset-password')
      ) {
        clearAuthStorage();
        window.dispatchEvent(new Event('lecturemind:unauthorized'));
      }
    }
    return Promise.reject(error);
  },
);

export function getErrorMessage(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  const e = err as {
    response?: { data?: { detail?: string; error?: string } };
    message?: string;
  };
  return (
    e?.response?.data?.detail ||
    e?.response?.data?.error ||
    e?.message ||
    fallback
  );
}

export default api;
