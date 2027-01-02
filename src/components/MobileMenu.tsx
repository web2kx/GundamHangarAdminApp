import {
  IonContent,
  IonHeader,
  IonItem,
  IonList,
  IonMenu,
  IonTitle,
  IonToolbar,
  menuController,
  useIonRouter,
} from '@ionic/react';
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { useEffect, useState } from 'react';

import packageJson from '../../package.json';
import { useAuth } from '../contexts/useAuth';
import { getTokenRemainingSeconds } from '../services/authService';
import './MobileMenu.css';

const formatTokenLifetime = (seconds: number | null): string => {
  if (seconds === null) {
    return 'Session time unavailable';
  }
  if (seconds <= 0) {
    return 'Session expired';
  }

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  const parts = [hours > 0 ? `${hours}h` : '', minutes > 0 ? `${minutes}m` : '', `${remainingSeconds}s`].filter(
    Boolean,
  );

  return `Session expires in ${parts.join(' ')}`;
};

const MobileMenu: React.FC = () => {
  const { isAuthenticated, logout, sessionVersion } = useAuth();
  const router = useIonRouter();
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let isMounted = true;
    let intervalId: ReturnType<typeof setInterval> | undefined;

    const startCountdown = async () => {
      try {
        const { value: token } = await SecureStoragePlugin.get({ key: 'token' });
        if (!isMounted) {
          return;
        }

        const updateRemainingTime = () => {
          setRemainingSeconds(getTokenRemainingSeconds(token));
        };
        updateRemainingTime();
        intervalId = setInterval(updateRemainingTime, 1000);
      } catch (error) {
        console.error('Unable to load the session expiry:', error);
        if (isMounted) {
          setRemainingSeconds(null);
        }
      }
    };

    void startCountdown();
    return () => {
      isMounted = false;
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [isAuthenticated, sessionVersion]);

  const navigate = async (path: string) => {
    await menuController.close('main-menu');
    router.push(path, 'root');
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <IonMenu contentId="main-content" menuId="main-menu" type="overlay">
      <IonHeader>
        <IonToolbar>
          <IonTitle>Gundam Hangar</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="mobile-menu-content">
        <div className="mobile-menu-layout">
          <IonList className="mobile-menu-list">
            <IonItem button detail={false} onClick={() => void navigate('/dashboard')}>
              Dashboard
            </IonItem>
            <IonItem button detail={false} onClick={() => void navigate('/system-order')}>
              System Order
            </IonItem>
            <IonItem button detail={false} onClick={() => void navigate('/settings')}>
              Settings
            </IonItem>
            <IonItem
              button
              detail={false}
              onClick={() => {
                void menuController.close('main-menu').then(logout);
              }}
            >
              Sign out
            </IonItem>
          </IonList>
          <div className="mobile-menu-footer">
            <p>{formatTokenLifetime(remainingSeconds)}</p>
            <p>Version {packageJson.version}</p>
          </div>
        </div>
      </IonContent>
    </IonMenu>
  );
};

export default MobileMenu;
