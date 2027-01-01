import { IonContent, IonHeader, IonItem, IonList, IonMenu, IonMenuToggle, IonTitle, IonToolbar } from '@ionic/react';

import { useAuth } from '../contexts/useAuth';
import './MobileMenu.css';

const MobileMenu: React.FC = () => {
  const { isAuthenticated, logout } = useAuth();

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
      <IonContent>
        <IonList className="mobile-menu-list">
          <IonMenuToggle autoHide={false}>
            <IonItem button detail={false} routerDirection="root" routerLink="/dashboard">
              Dashboard
            </IonItem>
          </IonMenuToggle>
          <IonMenuToggle autoHide={false}>
            <IonItem button detail={false} routerDirection="root" routerLink="/system-order">
              System Order
            </IonItem>
          </IonMenuToggle>
          <IonMenuToggle autoHide={false}>
            <IonItem button detail={false} onClick={() => void logout()}>
              Sign out
            </IonItem>
          </IonMenuToggle>
        </IonList>
      </IonContent>
    </IonMenu>
  );
};

export default MobileMenu;
