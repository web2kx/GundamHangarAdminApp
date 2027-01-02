import { IonButton, IonButtons, IonHeader, IonMenuButton, IonTitle, IonToolbar } from '@ionic/react';

import { useAuth } from '../contexts/useAuth';

interface AppHeaderProps {
  title: string;
}

const AppHeader: React.FC<AppHeaderProps> = ({ title }) => {
  const { logout } = useAuth();

  return (
    <IonHeader>
      <IonToolbar>
        <IonButtons slot="start">
          <IonMenuButton autoHide={false} menu="main-menu" />
        </IonButtons>
        <IonTitle>{title}</IonTitle>
        <IonButton slot="end" fill="clear" onClick={() => void logout()}>
          Sign out
        </IonButton>
      </IonToolbar>
    </IonHeader>
  );
};

export default AppHeader;
