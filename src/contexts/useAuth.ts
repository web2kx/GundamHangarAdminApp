import { useContext } from 'react';

import type { AuthContextValue } from './auth-context';
import { AuthContext } from './auth-context';

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
};
