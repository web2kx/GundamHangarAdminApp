import { IonButton, IonContent } from '@ionic/react';
import { useState } from 'react';

import AppHeader from '../components/AppHeader';
import { scanBarcode } from '../components/scanBarcode';
import './DashboardPage.css';

const DashboardPage: React.FC = () => {
  const onScanClick = async () => {
    const code = await scanBarcode();
    if (code) {
      setBarcode(code);
    }
  };

  const [barcode, setBarcode] = useState('');
  const [isSummaryExpanded, setIsSummaryExpanded] = useState(false);

  return (
    <>
      <AppHeader title="Gundam Hangar" />
      <IonContent fullscreen className="dashboard-content">
        <main className="dashboard-shell">
          <header className="dashboard-intro">
            <div>
              <p className="dashboard-eyebrow">STATS / OVERVIEW</p>
              <h1>Admin Overview</h1>
              <p className="dashboard-subtitle">Business status at a glance.</p>
            </div>
          </header>

          <div className={`dashboard-summary-heading${isSummaryExpanded ? ' is-expanded' : ''}`}>
            <span>BUSINESS SUMMARY</span>
            <button
              type="button"
              aria-expanded={isSummaryExpanded}
              aria-controls="business-summary"
              onClick={() => setIsSummaryExpanded((isExpanded) => !isExpanded)}
            >
              {isSummaryExpanded ? '− Collapse' : '+ Expand'}
            </button>
          </div>
          {isSummaryExpanded && (
            <section className="dashboard-metrics" id="business-summary" aria-label="Business summary">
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
          )}

          <section className="dashboard-inventory" aria-labelledby="inventory-title">
            <div className="dashboard-section-heading">
              <div>
                <p className="dashboard-eyebrow">SCAN BARCODE {barcode}</p>
              </div>
            </div>
            <div className="dashboard-empty-state">
              <IonButton className="scan-button" expand="block" type="submit" onClick={onScanClick}>
                Scan Barcode
              </IonButton>
            </div>
          </section>
        </main>
      </IonContent>
    </>
  );
};

export default DashboardPage;
