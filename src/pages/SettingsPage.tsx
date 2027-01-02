import { IonContent } from '@ionic/react';
import { useState } from 'react';

import AppHeader from '../components/AppHeader';
import { clearProductSkuOverrides, getProductSkuOverrides } from '../services/productService';
import './SettingsPage.css';

const SettingsPage: React.FC = () => {
  const [overrideCount, setOverrideCount] = useState(() => Object.keys(getProductSkuOverrides()).length);
  const [message, setMessage] = useState<string>();

  const clearLocalProductData = () => {
    clearProductSkuOverrides();
    setOverrideCount(0);
    setMessage('Local product SKU updates cleared.');
  };

  return (
    <>
      <AppHeader title="Settings" />
      <IonContent fullscreen className="settings-content">
        <main className="settings-shell">
          <header className="settings-intro">
            <p className="settings-eyebrow">LOCAL APP DATA</p>
            <h1>Settings</h1>
            <p>Manage product SKU updates stored on this device.</p>
          </header>

          <section className="settings-card" aria-labelledby="local-product-data-title">
            <h2 id="local-product-data-title">Local product SKU updates</h2>
            <p>
              {overrideCount === 1
                ? '1 product update is stored on this device.'
                : `${overrideCount} product updates are stored on this device.`}
            </p>
            <button type="button" disabled={overrideCount === 0} onClick={clearLocalProductData}>
              Clear Local Product SKU Updates
            </button>
            {message && (
              <p className="settings-message" role="status">
                {message}
              </p>
            )}
          </section>
        </main>
      </IonContent>
    </>
  );
};

export default SettingsPage;
