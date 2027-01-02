import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { beforeEach, expect, test, vi } from 'vitest';

import { authenticatedFetch, getTokenRemainingSeconds, isTokenExpired, login, refreshAccessToken } from './authService';

vi.mock('capacitor-secure-storage-plugin', () => ({
  SecureStoragePlugin: { get: vi.fn(), set: vi.fn() },
}));

const getSecureValue = vi.mocked(SecureStoragePlugin.get);
const setSecureValue = vi.mocked(SecureStoragePlugin.set);

const encodeBase64Url = (value: string) => btoa(value).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

beforeEach(() => {
  vi.stubEnv('VITE_API_URL', 'https://api.example.test/');
  vi.stubGlobal('fetch', vi.fn());
  getSecureValue.mockReset().mockResolvedValue({ value: 'refresh-token' });
  setSecureValue.mockReset().mockResolvedValue({ value: true });
});

test('posts credentials and securely stores both returned tokens', async () => {
  vi.mocked(fetch).mockResolvedValue(
    new Response(JSON.stringify({ token: 'access-token', refreshToken: 'refresh-token' }), { status: 200 }),
  );

  await login({ email: 'pilot@example.com', password: 'passphrase' });

  expect(fetch).toHaveBeenCalledWith('https://api.example.test/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'pilot@example.com', password: 'passphrase' }),
  });
  expect(setSecureValue).toHaveBeenNthCalledWith(1, { key: 'token', value: 'access-token' });
  expect(setSecureValue).toHaveBeenNthCalledWith(2, { key: 'refreshToken', value: 'refresh-token' });
});

test('returns the API error message without storing tokens', async () => {
  vi.mocked(fetch).mockResolvedValue(
    new Response(JSON.stringify({ message: 'Invalid email or password.' }), { status: 401 }),
  );

  await expect(login({ email: 'pilot@example.com', password: 'wrong' })).rejects.toThrow('Invalid email or password.');
  expect(setSecureValue).not.toHaveBeenCalled();
});

test('detects expired, valid, and malformed JWTs', () => {
  const expiredToken = `e30.${encodeBase64Url(JSON.stringify({ exp: Math.floor(Date.now() / 1000) - 1 }))}.signature`;
  const validToken = `e30.${encodeBase64Url(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 60 }))}.signature`;

  expect(isTokenExpired(expiredToken)).toBe(true);
  expect(isTokenExpired(validToken)).toBe(false);
  expect(isTokenExpired('not-a-jwt')).toBe(true);
});

test('returns the remaining JWT lifetime in seconds', () => {
  const now = 1_700_000_000_000;
  const token = `e30.${encodeBase64Url(JSON.stringify({ exp: now / 1000 + 90 }))}.signature`;

  expect(getTokenRemainingSeconds(token, now)).toBe(90);
  expect(getTokenRemainingSeconds(token, now + 95_000)).toBe(0);
  expect(getTokenRemainingSeconds('not-a-jwt', now)).toBe(0);
});

test('refreshes and securely stores both returned tokens', async () => {
  vi.mocked(fetch).mockResolvedValue(
    new Response(JSON.stringify({ token: 'new-access-token', refreshToken: 'new-refresh-token' }), { status: 200 }),
  );

  await expect(refreshAccessToken()).resolves.toBe('new-access-token');

  expect(fetch).toHaveBeenCalledWith('https://api.example.test/auth/refresh', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: 'refresh-token' }),
  });
  expect(setSecureValue).toHaveBeenNthCalledWith(1, { key: 'token', value: 'new-access-token' });
  expect(setSecureValue).toHaveBeenNthCalledWith(2, { key: 'refreshToken', value: 'new-refresh-token' });
});

test('retries an authenticated request once after a 401', async () => {
  const validToken = `e30.${encodeBase64Url(JSON.stringify({ exp: Date.now() / 1000 + 300 }))}.signature`;
  getSecureValue.mockImplementation(async ({ key }) => ({ value: key === 'token' ? validToken : 'refresh-token' }));
  vi.mocked(fetch)
    .mockResolvedValueOnce(new Response(null, { status: 401 }))
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ token: 'new-access-token', refreshToken: 'new-refresh-token' }), { status: 200 }),
    )
    .mockResolvedValueOnce(new Response(null, { status: 200 }));

  await expect(authenticatedFetch('https://api.example.test/orders')).resolves.toHaveProperty('status', 200);

  expect(fetch).toHaveBeenCalledTimes(3);
  expect(new Headers(vi.mocked(fetch).mock.calls[2][1]?.headers).get('Authorization')).toBe('Bearer new-access-token');
});
