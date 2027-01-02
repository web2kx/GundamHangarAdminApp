import { render, screen } from '@testing-library/react';
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { expect, test, vi } from 'vitest';

import { AuthProvider } from './AuthContext';
import { useAuth } from './useAuth';

vi.mock('capacitor-secure-storage-plugin', () => ({
  SecureStoragePlugin: { get: vi.fn(), remove: vi.fn(), set: vi.fn().mockResolvedValue({ value: true }) },
}));

const getSecureValue = vi.mocked(SecureStoragePlugin.get);

const AuthStatus: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  return <p>{isLoading ? 'Loading' : isAuthenticated ? 'Authenticated' : 'Unauthenticated'}</p>;
};

const renderAuthStatus = () =>
  render(
    <AuthProvider>
      <AuthStatus />
    </AuthProvider>,
  );

test('restores a session with an unexpired access token at startup', async () => {
  const validToken = `e30.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 300 }))}.signature`;
  getSecureValue.mockImplementation(async ({ key }) => ({ value: key === 'token' ? validToken : 'refresh-token' }));

  renderAuthStatus();

  expect(await screen.findByText('Authenticated')).toBeDefined();
});

test('refreshes an expired access token at startup', async () => {
  const expiredToken = `e30.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) - 60 }))}.signature`;
  vi.stubEnv('VITE_API_URL', 'https://api.example.test/api/');
  getSecureValue.mockImplementation(async ({ key }) => ({ value: key === 'token' ? expiredToken : 'refresh-token' }));
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          token: `e30.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 300 }))}.signature`,
          refreshToken: 'new-refresh-token',
        }),
        { status: 200 },
      ),
    ),
  );

  renderAuthStatus();

  expect(await screen.findByText('Authenticated')).toBeDefined();
});
