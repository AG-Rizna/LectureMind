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
  const extractString = (value: unknown): string | null => {
    if (typeof value === 'string') {
      const trimmed = value.trim();
      return trimmed || null;
    }
    if (value && typeof value === 'object') {
      const obj = value as Record<string, unknown>;
      if (typeof obj.message === 'string' && obj.message.trim()) return obj.message.trim();
      if (typeof obj.detail === 'string' && obj.detail.trim()) return obj.detail.trim();
      if (typeof obj.error === 'string' && obj.error.trim()) return obj.error.trim();
    }
    return null;
  };

  const e = err as {
    response?: { status?: number; data?: Record<string, unknown> | string };
    message?: unknown;
  };

  const data = e?.response?.data;
  if (typeof data === 'string' && data.trim()) {
    return data.includes('FUNCTION_INVOCATION_FAILED')
      ? 'The server could not process this request right now. Please check your server configuration and try again.'
      : data.trim().slice(0, 240);
  }
  if (data && typeof data === 'object') {
    const candidate =
      extractString(data.detail) ||
      extractString(data.error) ||
      extractString(data.message);
    if (candidate) {
      return candidate === 'A server error has occurred'
        ? 'The server could not process this request right now. Please check your deployment environment variables and try again.'
        : candidate;
    }
  }

  return extractString(e?.message) || fallback;
}

export default api;
