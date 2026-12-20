import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { jwtDecode } from 'jwt-decode';

export interface LoginCredentials {
  email: string;
  password: string;
}

interface AuthTokens {
  refreshToken: string;
  token: string;
}

export const isTokenExpired = (token: string): boolean => {
  try {
    const { exp } = jwtDecode<{ exp?: number }>(token);
    return typeof exp !== 'number' || !Number.isFinite(exp) || exp * 1000 <= Date.now();
  } catch {
    return true;
  }
};

const getApiErrorMessage = (payload: unknown): string | undefined => {
  if (typeof payload !== 'object' || payload === null || !('message' in payload)) {
    return undefined;
  }

  return typeof payload.message === 'string' ? payload.message : undefined;
};

const isAuthTokens = (payload: unknown): payload is AuthTokens => {
  if (typeof payload !== 'object' || payload === null || !('token' in payload) || !('refreshToken' in payload)) {
    return false;
  }

  return typeof payload.token === 'string' && typeof payload.refreshToken === 'string';
};

export const login = async ({ email, password }: LoginCredentials): Promise<void> => {
  const apiUrl = import.meta.env.VITE_API_URL?.trim();
  if (!apiUrl) {
    throw new Error('VITE_API_URL is not configured.');
  }

  const response = await fetch(`${apiUrl.replace(/\/+$/, '')}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const errorPayload: unknown = await response.json().catch(() => undefined);
    throw new Error(getApiErrorMessage(errorPayload) ?? 'Unable to sign in. Please check your credentials.');
  }

  const payload: unknown = await response.json();
  if (!isAuthTokens(payload)) {
    throw new Error('The login response did not include valid authentication tokens.');
  }

  const results = await Promise.all([
    SecureStoragePlugin.set({ key: 'token', value: payload.token }),
    SecureStoragePlugin.set({ key: 'refreshToken', value: payload.refreshToken }),
  ]);

  if (results.some(({ value }) => !value)) {
    throw new Error('Unable to securely store authentication tokens.');
  }
};
