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

import packageJson from '../../package.json';
import { useAuth } from '../contexts/useAuth';
import './MobileMenu.css';

const MobileMenu: React.FC = () => {
  const { isAuthenticated, logout } = useAuth();
  const router = useIonRouter();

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
          <p className="mobile-menu-version">Version {packageJson.version}</p>
        </div>
      </IonContent>
    </IonMenu>
  );
};

export default MobileMenu;
