import { IonButton, IonContent } from '@ionic/react';
import { useState } from 'react';

import AppHeader from '../components/AppHeader';
import { scanBarcode } from '../components/scanBarcode';
import type { Product } from '../services/productService';
import { searchProductBySku, searchProducts, updateProductSku } from '../services/productService';
import './DashboardPage.css';

const formatPrice = (value: number) => `$${value.toFixed(2)}`;

const DashboardPage: React.FC = () => {
  const onScanClick = async () => {
    const code = await scanBarcode();
    if (code) {
      setBarcode(code);
      setScannedProduct(searchProductBySku(code));
      setProductSearch('');
      setWasProductSuggested(false);
      setSkuUpdateMessage(undefined);
    }
  };

  const [barcode, setBarcode] = useState('');
  const [scannedProduct, setScannedProduct] = useState<Product>();
  const [isSummaryExpanded, setIsSummaryExpanded] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [wasProductSuggested, setWasProductSuggested] = useState(false);
  const [isUpdatingSku, setIsUpdatingSku] = useState(false);
  const [skuUpdateMessage, setSkuUpdateMessage] = useState<string>();
  const productSuggestions = searchProducts(productSearch);

  const selectSuggestedProduct = (product: Product) => {
    setScannedProduct(product);
    setProductSearch(product.name);
    setWasProductSuggested(true);
    setSkuUpdateMessage(undefined);
  };

  const handleSkuUpdate = async () => {
    if (!scannedProduct || !barcode) {
      return;
    }

    setIsUpdatingSku(true);
    setSkuUpdateMessage(undefined);
    try {
      await updateProductSku(scannedProduct.id, barcode);
      setScannedProduct({ ...scannedProduct, sku: barcode });
      setSkuUpdateMessage('Product SKU updated successfully.');
    } catch (error) {
      setSkuUpdateMessage(error instanceof Error ? error.message : 'Unable to update the product SKU.');
    } finally {
      setIsUpdatingSku(false);
    }
  };

  const clearScanResult = () => {
    setBarcode('');
    setScannedProduct(undefined);
    setProductSearch('');
    setWasProductSuggested(false);
    setIsUpdatingSku(false);
    setSkuUpdateMessage(undefined);
  };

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
            {barcode && (
              <section className="dashboard-scan-result" aria-live="polite" aria-labelledby="scan-result-title">
                <p className="dashboard-eyebrow">SCAN RESULT</p>
                {scannedProduct ? (
                  <>
                    <h2 id="scan-result-title">Product found</h2>
                    <dl>
                      <div>
                        <dt>Product ID</dt>
                        <dd>{scannedProduct.id}</dd>
                      </div>
                      <div>
                        <dt>Name</dt>
                        <dd>{scannedProduct.name}</dd>
                      </div>
                      <div>
                        <dt>SKU</dt>
                        <dd>{scannedProduct.sku}</dd>
                      </div>
                      <div>
                        <dt>Price</dt>
                        <dd>{formatPrice(scannedProduct.price)}</dd>
                      </div>
                      <div>
                        <dt>Discount</dt>
                        <dd>{formatPrice(scannedProduct.discountedPrice)}</dd>
                      </div>
                    </dl>
                    {wasProductSuggested && (
                      <button
                        type="button"
                        className="dashboard-update-sku-button"
                        disabled={isUpdatingSku}
                        onClick={() => void handleSkuUpdate()}
                      >
                        {isUpdatingSku ? 'Updating Product SKU...' : 'Update Product SKU'}
                      </button>
                    )}
                    {skuUpdateMessage && (
                      <p className="dashboard-sku-update-message" role="status">
                        {skuUpdateMessage}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <h2 id="scan-result-title">No matching product</h2>
                    <p>
                      No product was found for SKU <strong>{barcode}</strong>.
                    </p>
                    <div className="dashboard-product-search">
                      <label htmlFor="dashboard-product-search-input">Find the closest product match</label>
                      <input
                        id="dashboard-product-search-input"
                        type="search"
                        autoComplete="off"
                        role="combobox"
                        aria-autocomplete="list"
                        aria-expanded={productSuggestions.length > 0}
                        aria-controls="dashboard-product-suggestions"
                        placeholder="Search by product name or SKU"
                        value={productSearch}
                        onChange={(event) => setProductSearch(event.target.value)}
                      />
                      {productSuggestions.length > 0 && (
                        <ul id="dashboard-product-suggestions" role="listbox">
                          {productSuggestions.map((suggestion) => (
                            <li key={suggestion.id} role="option" aria-selected={false}>
                              <button type="button" onClick={() => selectSuggestedProduct(suggestion)}>
                                <span>{suggestion.name}</span>
                                <small>{suggestion.sku}</small>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </>
                )}
                <button
                  type="button"
                  className="dashboard-clear-scan-button"
                  disabled={isUpdatingSku}
                  onClick={clearScanResult}
                >
                  Clear
                </button>
              </section>
            )}
          </section>
        </main>
      </IonContent>
    </>
  );
};

export default DashboardPage;
