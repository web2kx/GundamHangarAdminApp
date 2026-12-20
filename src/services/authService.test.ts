import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { beforeEach, expect, test, vi } from 'vitest';

import { isTokenExpired, login } from './authService';

vi.mock('capacitor-secure-storage-plugin', () => ({
  SecureStoragePlugin: { set: vi.fn() },
}));

const setSecureValue = vi.mocked(SecureStoragePlugin.set);

const encodeBase64Url = (value: string) => btoa(value).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

beforeEach(() => {
  vi.stubEnv('VITE_API_URL', 'https://api.example.test/');
  vi.stubGlobal('fetch', vi.fn());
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
