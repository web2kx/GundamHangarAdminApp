import { IonButton, IonButtons, IonContent, IonHeader, IonMenuButton, IonTitle, IonToolbar } from '@ionic/react';
import { useState } from 'react';

import { scanBarcode } from '../components/scanBarcode';
import { useAuth } from '../contexts/useAuth';
import './DashboardPage.css';

const DashboardPage: React.FC = () => {
  const { logout } = useAuth();

  const onScanClick = async () => {
    const code = await scanBarcode();
    if (code) {
      setBarcode(code);
    }
  };

  const [barcode, setBarcode] = useState('');

  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton autoHide={false} menu="main-menu" />
          </IonButtons>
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

          <section className="dashboard-metrics" aria-label="Business summary">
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

          <section className="dashboard-inventory" aria-labelledby="inventory-title">
            <div className="dashboard-section-heading">
              <div>
                <p className="dashboard-eyebrow">SCAN BARCODE {barcode}</p>
              </div>
              <span className="dashboard-unit-count">0 UNITS</span>
            </div>
            <div className="dashboard-empty-state">
              <IonButton className="scan-button" expand="block" type="submit" onClick={onScanClick}>
                Scan Barcode
              </IonButton>
              {barcode && <p>Scanned Barcode: {barcode}</p>}
              <IonButton fill="outline" routerLink="/system-order">
                Open System Order
              </IonButton>
            </div>
          </section>
        </main>
      </IonContent>
    </>
  );
};

export default DashboardPage;
