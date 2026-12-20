import { IonPage } from '@ionic/react';
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { useAuth } from '../contexts/useAuth';
import { isTokenExpired } from '../services/authService';
import './PrivateRoute.css';

interface PrivateRouteProps {
  children: ReactNode;
}

const PrivateRoute: React.FC<PrivateRouteProps> = ({ children }) => {
  const { isAuthenticated, isLoading, sessionVersion, logout } = useAuth();
  const [validatedSessionVersion, setValidatedSessionVersion] = useState<number | null>(null);
  const [hasValidToken, setHasValidToken] = useState(false);
  const isCheckingToken = isLoading || (isAuthenticated && validatedSessionVersion !== sessionVersion);

  useEffect(() => {
    let isMounted = true;

    if (isLoading || !isAuthenticated) {
      return () => {
        isMounted = false;
      };
    }

    const validateToken = async () => {
      try {
        const { value: token } = await SecureStoragePlugin.get({ key: 'token' });
        const isExpired = isTokenExpired(token);
        if (isMounted) {
          setHasValidToken(!isExpired);
          setValidatedSessionVersion(sessionVersion);
        }
        if (isExpired && isMounted) {
          await logout();
        }
      } catch {
        if (isMounted) {
          setHasValidToken(false);
          setValidatedSessionVersion(sessionVersion);
          await logout();
        }
      }
    };

    void validateToken();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, isLoading, logout, sessionVersion]);

  if (isLoading || (isAuthenticated && isCheckingToken)) {
    return (
      <IonPage>
        <div className="private-route-loading" role="status">
          Checking session...
        </div>
      </IonPage>
    );
  }

  if (!isAuthenticated || !hasValidToken) {
    return <Navigate to="/" replace />;
  }

  return <IonPage>{children}</IonPage>;
};

export default PrivateRoute;
