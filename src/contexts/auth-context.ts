import { createContext } from 'react';

import type { LoginCredentials } from '../services/authService';

export interface AuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  sessionVersion: number;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
