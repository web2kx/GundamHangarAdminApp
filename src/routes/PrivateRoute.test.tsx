import { render, screen } from '@testing-library/react';
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, test, vi } from 'vitest';

import { AuthContext } from '../contexts/auth-context';

import PrivateRoute from './PrivateRoute';

vi.mock('capacitor-secure-storage-plugin', () => ({
  SecureStoragePlugin: { get: vi.fn(), remove: vi.fn().mockResolvedValue({ value: true }) },
}));

const getSecureValue = vi.mocked(SecureStoragePlugin.get);

beforeEach(() => {
  getSecureValue.mockReset();
});

const renderProtectedDashboard = (isAuthenticated: boolean, logout = vi.fn()) =>
  render(
    <AuthContext.Provider value={{ isAuthenticated, isLoading: false, sessionVersion: 1, login: vi.fn(), logout }}>
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/" element={<p>Login page</p>} />
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <h1>Dashboard</h1>
              </PrivateRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );

test('redirects to login when secure storage has no tokens', async () => {
  renderProtectedDashboard(false);

  expect(await screen.findByText('Login page')).toBeDefined();
});

test('renders the dashboard when both tokens are restored', async () => {
  const validToken = `e30.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 300 }))}.signature`;
  getSecureValue.mockResolvedValue({ value: validToken });

  renderProtectedDashboard(true);

  expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeDefined();
});

test('redirects and logs out when the access token has expired', async () => {
  const expiredToken = `e30.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) - 60 }))}.signature`;
  const logout = vi.fn().mockResolvedValue(undefined);
  getSecureValue.mockResolvedValue({ value: expiredToken });
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 401 })));

  renderProtectedDashboard(true, logout);

  expect(await screen.findByText('Login page')).toBeDefined();
  expect(logout).toHaveBeenCalledOnce();
});
