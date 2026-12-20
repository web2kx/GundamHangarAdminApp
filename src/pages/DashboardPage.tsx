import { IonButton, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/react';

import { useAuth } from '../contexts/useAuth';
import './DashboardPage.css';

const DashboardPage: React.FC = () => {
  const { logout } = useAuth();

  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Gundam Hangar</IonTitle>
          <IonButton slot="end" fill="clear" onClick={() => void logout()}>
            Sign out
          </IonButton>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen className="dashboard-content">
        <main className="dashboard-shell">
          <header className="dashboard-intro">
            <div>
              <p className="dashboard-eyebrow">STATS / OVERVIEW</p>
              <h1>Admin Overview</h1>
              <p className="dashboard-subtitle">Business status at a glance.</p>
            </div>
            <span className="dashboard-status">
              <span className="dashboard-status-dot" />
              SYSTEM READY
            </span>
          </header>

          <section className="dashboard-metrics" aria-label="Fleet summary">
            <article className="dashboard-metric">
              <span className="dashboard-metric-label">REGISTERED USERS</span>
              <strong>0</strong>
              <span className="dashboard-metric-note">Across the site</span>
            </article>
            <article className="dashboard-metric">
              <span className="dashboard-metric-label">ALL PRODUCTS</span>
              <strong>0</strong>
              <span className="dashboard-metric-note">Available units / Empty stock</span>
            </article>
            <article className="dashboard-metric">
              <span className="dashboard-metric-label">ALL SHIPMENTS</span>
              <strong>0</strong>
              <span className="dashboard-metric-note">Pending to serve / Already serviced</span>
            </article>
          </section>

          
        </main>
      </IonContent>
    </>
  );
};

export default DashboardPage;
