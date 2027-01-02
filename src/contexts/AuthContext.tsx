import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import type { PropsWithChildren } from 'react';
import { useCallback, useEffect, useState } from 'react';

import type { LoginCredentials } from '../services/authService';
import { AUTH_TOKENS_UPDATED_EVENT, getValidAccessToken, login as loginWithCredentials } from '../services/authService';

import { AuthContext } from './auth-context';

export const AuthProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionVersion, setSessionVersion] = useState(0);

  useEffect(() => {
    const onTokensUpdated = () => setSessionVersion((currentVersion) => currentVersion + 1);
    window.addEventListener(AUTH_TOKENS_UPDATED_EVENT, onTokensUpdated);
    return () => window.removeEventListener(AUTH_TOKENS_UPDATED_EVENT, onTokensUpdated);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      try {
        const { value: refreshToken } = await SecureStoragePlugin.get({ key: 'refreshToken' });
        const token = await getValidAccessToken();
        if (isMounted) {
          const hasValidSession = Boolean(token && refreshToken);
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
      try {
        await getValidAccessToken();
      } catch {
        await logout();
        throw new Error('The access token has expired. Please sign in again.');
      }
      setIsAuthenticated(true);
      setSessionVersion((currentVersion) => currentVersion + 1);
    },
    [logout],
  );

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    const validateSession = () => {
      void getValidAccessToken().catch(logout);
    };
    const intervalId = window.setInterval(validateSession, 30_000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        validateSession();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAuthenticated, logout]);

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, sessionVersion, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
