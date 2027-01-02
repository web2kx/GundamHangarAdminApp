import { IonButton, IonContent } from '@ionic/react';
import { useState } from 'react';

import AppHeader from '../components/AppHeader';
import { scanBarcode } from '../components/scanBarcode';
import { createOrder } from '../services/orderService';
import type { Product } from '../services/productService';
import { searchProductBySku } from '../services/productService';
import './SystemOrderPage.css';

const formatPrice = (value: number) => `$${value.toFixed(2)}`;

interface QueuedProduct {
  product: Product;
  quantity: number;
}

const SystemOrderPage: React.FC = () => {
  const [scannedSku, setScannedSku] = useState<string>();
  const [product, setProduct] = useState<Product>();
  const [quantity, setQuantity] = useState('1');
  const [orderProducts, setOrderProducts] = useState<QueuedProduct[]>([]);
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [orderMessage, setOrderMessage] = useState<string>();
  const [isScanning, setIsScanning] = useState(false);

  const onScanClick = async () => {
    setIsScanning(true);
    const sku = await scanBarcode();
    setIsScanning(false);

    if (!sku) {
      return;
    }

    setScannedSku(sku);
    setProduct(searchProductBySku(sku));
    setQuantity('1');
  };

  const changeQuantity = (value: number) => {
    setQuantity(String(Math.max(1, value)));
  };

  const addToOrder = () => {
    if (!product) {
      return;
    }

    const productQuantity = Math.max(1, Number(quantity) || 1);
    setOrderProducts((currentProducts) => {
      const existingProduct = currentProducts.find((item) => item.product.sku === product.sku);
      if (!existingProduct) {
        return [...currentProducts, { product, quantity: productQuantity }];
      }

      return currentProducts.map((item) =>
        item.product.sku === product.sku ? { ...item, quantity: item.quantity + productQuantity } : item,
      );
    });
    setScannedSku(undefined);
    setProduct(undefined);
    setQuantity('1');
    setOrderMessage(undefined);
  };

  const submitOrder = async () => {
    setIsCreatingOrder(true);
    setOrderMessage(undefined);

    try {
      const { orderIds } = await createOrder({
        items: orderProducts.map(({ product: orderedProduct, quantity: orderedQuantity }) => ({
          product_id: orderedProduct.id,
          quantity: orderedQuantity,
        })),
        shipping: 0,
        tax_rate: 0.13,
        user_id: 1,
      });
      setOrderProducts([]);
      const orderLabel = orderIds.length === 1 ? 'Order ID' : 'Order IDs';
      setOrderMessage(`Order created successfully. ${orderLabel}: ${orderIds.join(', ')}`);
    } catch (error) {
      setOrderMessage(error instanceof Error ? error.message : 'Unable to create the order.');
    } finally {
      setIsCreatingOrder(false);
    }
  };

  const removeFromOrder = (sku: string) => {
    setOrderProducts((currentProducts) => currentProducts.filter((item) => item.product.sku !== sku));
    setOrderMessage(undefined);
  };

  return (
    <>
      <AppHeader title="System Order" />
      <IonContent fullscreen className="system-order-content">
        <main className="system-order-shell">
          <header className="system-order-intro">
            <p className="system-order-eyebrow">PRODUCT LOOKUP</p>
            <h1>System Order</h1>
          </header>

          <section className="system-order-scanner" aria-labelledby="scanner-title">
            <div>
              <p className="system-order-eyebrow">BARCODE SCANNER</p>
              <h2 id="scanner-title">Find a product</h2>
            </div>
            <IonButton
              className="system-order-scan-button"
              expand="block"
              disabled={isScanning}
              onClick={() => void onScanClick()}
            >
              {isScanning ? 'Scanning...' : 'Scan Barcode'}
            </IonButton>
          </section>

          {scannedSku && (
            <section className="system-order-result" aria-live="polite" aria-labelledby="result-title">
              <p className="system-order-eyebrow">SCAN RESULT</p>
              {product ? (
                <>
                  <h2 id="result-title">Product found</h2>
                  <dl>
                    <div>
                      <dt>Product ID</dt>
                      <dd>{product.id}</dd>
                    </div>
                    <div>
                      <dt>Name</dt>
                      <dd>{product.name}</dd>
                    </div>
                    <div>
                      <dt>SKU</dt>
                      <dd>{product.sku}</dd>
                    </div>
                    <div>
                      <dt>Price</dt>
                      <dd>{formatPrice(product.price)}</dd>
                    </div>
                    <div>
                      <dt>Discount</dt>
                      <dd>{formatPrice(product.discountedPrice)}</dd>
                    </div>
                    <div className="system-order-quantity-row">
                      <dt>Quantity</dt>
                      <dd>
                        <div className="system-order-quantity">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            disabled={Number(quantity) <= 1}
                            onClick={() => changeQuantity(Number(quantity) - 1)}
                          >
                            ↓
                          </button>
                          <input
                            aria-label="Quantity"
                            type="number"
                            inputMode="numeric"
                            min="1"
                            step="1"
                            value={quantity}
                            onBlur={() => {
                              if (!quantity) {
                                setQuantity('1');
                              }
                            }}
                            onChange={(event) => {
                              const value = event.target.value;
                              const parsedValue = Number(value);
                              if (value === '' || (Number.isInteger(parsedValue) && parsedValue >= 1)) {
                                setQuantity(value);
                              }
                            }}
                          />
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => changeQuantity(Number(quantity) + 1)}
                          >
                            ↑
                          </button>
                        </div>
                        <button type="button" className="system-order-add-button" onClick={addToOrder}>
                          Add to Order
                        </button>
                      </dd>
                    </div>
                  </dl>
                </>
              ) : (
                <>
                  <h2 id="result-title">No matching product</h2>
                  <p>
                    No product was found for SKU <strong>{scannedSku}</strong>.
                  </p>
                </>
              )}
            </section>
          )}

          {orderProducts.length > 0 && (
            <section className="system-order-queue" aria-labelledby="order-queue-title">
              <p className="system-order-eyebrow">ORDER PRODUCT LIST</p>
              <h2 id="order-queue-title">Queued Products</h2>
              <ul>
                {orderProducts.map(({ product: orderedProduct, quantity: orderedQuantity }) => (
                  <li key={orderedProduct.sku}>
                    <span className="system-order-queued-name">{orderedProduct.name}</span>
                    <div className="system-order-queued-actions">
                      <strong aria-label={`Quantity ${orderedQuantity}`}>× {orderedQuantity}</strong>
                      <button
                        type="button"
                        className="system-order-remove-button"
                        aria-label={`Remove ${orderedProduct.name} from order`}
                        onClick={() => removeFromOrder(orderedProduct.sku)}
                      >
                        ×
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="system-order-create-button"
                disabled={isCreatingOrder}
                onClick={() => void submitOrder()}
              >
                {isCreatingOrder ? 'Creating Order...' : 'Create Order'}
              </button>
            </section>
          )}
          {orderMessage && (
            <p className="system-order-message" role="status">
              {orderMessage}
            </p>
          )}
        </main>
      </IonContent>
    </>
  );
};

export default SystemOrderPage;
