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

export const AUTH_TOKENS_UPDATED_EVENT = 'auth:tokens-updated';
const REFRESH_THRESHOLD_SECONDS = 60;
let refreshRequest: Promise<string> | null = null;

export const isTokenExpired = (token: string): boolean => {
  try {
    const { exp } = jwtDecode<{ exp?: number }>(token);
    return typeof exp !== 'number' || !Number.isFinite(exp) || exp * 1000 <= Date.now();
  } catch {
    return true;
  }
};

export const getTokenRemainingSeconds = (token: string, now = Date.now()): number => {
  try {
    const { exp } = jwtDecode<{ exp?: number }>(token);
    if (typeof exp !== 'number' || !Number.isFinite(exp)) {
      return 0;
    }

    return Math.max(0, Math.ceil((exp * 1000 - now) / 1000));
  } catch {
    return 0;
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

const storeAuthTokens = async ({ token, refreshToken }: AuthTokens): Promise<void> => {
  const results = await Promise.all([
    SecureStoragePlugin.set({ key: 'token', value: token }),
    SecureStoragePlugin.set({ key: 'refreshToken', value: refreshToken }),
  ]);

  if (results.some(({ value }) => !value)) {
    throw new Error('Unable to securely store authentication tokens.');
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_TOKENS_UPDATED_EVENT));
  }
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

  await storeAuthTokens(payload);
};

export const refreshAccessToken = async (): Promise<string> => {
  if (refreshRequest) {
    return refreshRequest;
  }

  refreshRequest = (async () => {
    const apiUrl = import.meta.env.VITE_API_URL?.trim();
    if (!apiUrl) {
      throw new Error('VITE_API_URL is not configured.');
    }

    const { value: refreshToken } = await SecureStoragePlugin.get({ key: 'refreshToken' });
    if (!refreshToken) {
      throw new Error('Your session has expired. Please sign in again.');
    }

    const response = await fetch(`${apiUrl.replace(/\/+$/, '')}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      const errorPayload: unknown = await response.json().catch(() => undefined);
      throw new Error(getApiErrorMessage(errorPayload) ?? 'Your session has expired. Please sign in again.');
    }

    const payload: unknown = await response.json();
    if (!isAuthTokens(payload)) {
      throw new Error('The refresh response did not include valid authentication tokens.');
    }

    await storeAuthTokens(payload);
    return payload.token;
  })();

  try {
    return await refreshRequest;
  } finally {
    refreshRequest = null;
  }
};

export const getValidAccessToken = async (): Promise<string> => {
  const { value: token } = await SecureStoragePlugin.get({ key: 'token' });
  if (token && getTokenRemainingSeconds(token) > REFRESH_THRESHOLD_SECONDS) {
    return token;
  }

  return refreshAccessToken();
};

export const authenticatedFetch = async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
  const sendRequest = async (token: string) => {
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    return fetch(input, { ...init, headers });
  };

  const response = await sendRequest(await getValidAccessToken());
  if (response.status !== 401) {
    return response;
  }

  return sendRequest(await refreshAccessToken());
};
