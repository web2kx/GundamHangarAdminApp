import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';

import { AuthProvider } from './contexts/AuthContext';
import LoginPage from './pages/LoginPage';

vi.mock('capacitor-secure-storage-plugin', () => ({
  SecureStoragePlugin: { get: vi.fn().mockRejectedValue(new Error('No stored session')) },
}));

test('renders the login form', async () => {
  const { container } = render(
    <AuthProvider>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </AuthProvider>,
  );

  await screen.findByText('Sign in');
  expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeDefined();
  expect(container.querySelectorAll('ion-input')).toHaveLength(2);
  expect(container.querySelector('ion-button')?.textContent).toBe('Sign in');
});
