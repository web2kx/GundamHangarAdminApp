import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import type { PropsWithChildren } from 'react';
import { useCallback, useEffect, useState } from 'react';

import type { LoginCredentials } from '../services/authService';
import { isTokenExpired, login as loginWithCredentials } from '../services/authService';

import { AuthContext } from './auth-context';

export const AuthProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionVersion, setSessionVersion] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      try {
        const [token, refreshToken] = await Promise.all([
          SecureStoragePlugin.get({ key: 'token' }),
          SecureStoragePlugin.get({ key: 'refreshToken' }),
        ]);
        if (isMounted) {
          const hasValidSession = Boolean(token.value && refreshToken.value && !isTokenExpired(token.value));
          setIsAuthenticated(hasValidSession);
          if (hasValidSession) {
            setSessionVersion((currentVersion) => currentVersion + 1);
          }
        }
      } catch {
        if (isMounted) {
          setIsAuthenticated(false);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void restoreSession();
    return () => {
      isMounted = false;
    };
  }, []);

  const logout = useCallback(async () => {
    await Promise.allSettled([
      SecureStoragePlugin.remove({ key: 'token' }),
      SecureStoragePlugin.remove({ key: 'refreshToken' }),
    ]);
    setIsAuthenticated(false);
    setSessionVersion((currentVersion) => currentVersion + 1);
  }, []);

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      await loginWithCredentials(credentials);
      const { value: token } = await SecureStoragePlugin.get({ key: 'token' });
      if (isTokenExpired(token)) {
        await logout();
        throw new Error('The access token has expired. Please sign in again.');
      }
      setIsAuthenticated(true);
      setSessionVersion((currentVersion) => currentVersion + 1);
    },
    [logout],
  );

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, sessionVersion, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
