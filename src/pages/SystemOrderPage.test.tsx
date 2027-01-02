import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { scanBarcode } from '../components/scanBarcode';
import { createOrder } from '../services/orderService';

import SystemOrderPage from './SystemOrderPage';

vi.mock('../components/scanBarcode', () => ({
  scanBarcode: vi.fn(),
}));

vi.mock('../contexts/useAuth', () => ({
  useAuth: () => ({ logout: vi.fn() }),
}));

vi.mock('../services/orderService', () => ({
  createOrder: vi.fn(),
}));

const mockScanBarcode = vi.mocked(scanBarcode);
const mockCreateOrder = vi.mocked(createOrder);

test('scans a barcode and displays the matching product', async () => {
  mockScanBarcode.mockResolvedValue('mg-rx0-unicorn-nt');
  render(<SystemOrderPage />);

  fireEvent.click(screen.getByText('Scan Barcode'));

  await screen.findByText('Product found');
  expect(screen.getByText('P.Bandai MG 1/100 RX-0 Unicorn Gundam 03 Phenex [Narrative Ver.]')).toBeDefined();
  expect(screen.getByText('mg-rx0-unicorn-nt')).toBeDefined();
  expect(screen.getByText('$300.00')).toBeDefined();
  expect(screen.getByText('$270.00')).toBeDefined();
  expect(screen.getByRole('spinbutton', { name: 'Quantity' })).toHaveValue(1);
});

test('changes quantity with numeric input and arrow buttons', async () => {
  mockScanBarcode.mockResolvedValue('mg-rx0-unicorn-nt');
  render(<SystemOrderPage />);

  fireEvent.click(screen.getByText('Scan Barcode'));
  const quantityInput = await screen.findByRole('spinbutton', { name: 'Quantity' });

  fireEvent.change(quantityInput, { target: { value: '5' } });
  fireEvent.click(screen.getByRole('button', { name: 'Increase quantity' }));
  expect(quantityInput).toHaveValue(6);

  fireEvent.click(screen.getByRole('button', { name: 'Decrease quantity' }));
  expect(quantityInput).toHaveValue(5);

  fireEvent.change(quantityInput, { target: { value: '0' } });
  expect(quantityInput).toHaveValue(5);
});

test('does not allow quantity below one', async () => {
  mockScanBarcode.mockResolvedValue('mg-rx0-unicorn-nt');
  render(<SystemOrderPage />);

  fireEvent.click(screen.getByText('Scan Barcode'));
  await screen.findByText('Product found');

  expect(screen.getByRole('button', { name: 'Decrease quantity' })).toBeDisabled();
});

test('adds the product and quantity to the order queue', async () => {
  mockScanBarcode.mockResolvedValue('mg-rx0-unicorn-nt');
  render(<SystemOrderPage />);

  fireEvent.click(screen.getByText('Scan Barcode'));
  const quantityInput = await screen.findByRole('spinbutton', { name: 'Quantity' });
  fireEvent.change(quantityInput, { target: { value: '3' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add to Order' }));

  const queue = screen.getByRole('region', { name: 'Queued Products' });
  expect(within(queue).getByText('P.Bandai MG 1/100 RX-0 Unicorn Gundam 03 Phenex [Narrative Ver.]')).toBeDefined();
  expect(within(queue).getByLabelText('Quantity 3')).toBeDefined();
  expect(screen.queryByText('Product found')).toBeNull();
  expect(screen.queryByRole('spinbutton', { name: 'Quantity' })).toBeNull();
});

test('combines quantities when the same product is added again', async () => {
  mockScanBarcode.mockResolvedValue('mg-rx0-unicorn-nt');
  render(<SystemOrderPage />);

  fireEvent.click(screen.getByText('Scan Barcode'));
  await screen.findByText('Product found');
  fireEvent.click(screen.getByRole('button', { name: 'Add to Order' }));
  fireEvent.click(screen.getByText('Scan Barcode'));
  await screen.findByText('Product found');
  fireEvent.click(screen.getByRole('button', { name: 'Add to Order' }));

  const queue = screen.getByRole('region', { name: 'Queued Products' });
  expect(within(queue).getByLabelText('Quantity 2')).toBeDefined();
  expect(within(queue).getAllByRole('listitem')).toHaveLength(1);
});

test('removes a product from the order queue', async () => {
  mockScanBarcode.mockResolvedValue('mg-rx0-unicorn-nt');
  render(<SystemOrderPage />);

  fireEvent.click(screen.getByText('Scan Barcode'));
  await screen.findByText('Product found');
  fireEvent.click(screen.getByRole('button', { name: 'Add to Order' }));
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Remove P.Bandai MG 1/100 RX-0 Unicorn Gundam 03 Phenex [Narrative Ver.] from order',
    }),
  );

  expect(screen.queryByRole('region', { name: 'Queued Products' })).toBeNull();
});

test('creates an order from the queued products', async () => {
  mockScanBarcode.mockResolvedValue('mg-rx0-unicorn-nt');
  mockCreateOrder.mockResolvedValue({ orderIds: ['42', '43'] });
  render(<SystemOrderPage />);

  fireEvent.click(screen.getByText('Scan Barcode'));
  const quantityInput = await screen.findByRole('spinbutton', { name: 'Quantity' });
  fireEvent.change(quantityInput, { target: { value: '3' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add to Order' }));
  fireEvent.click(screen.getByRole('button', { name: 'Create Order' }));

  await screen.findByText('Order created successfully. Order IDs: 42, 43');
  expect(mockCreateOrder).toHaveBeenCalledWith({
    items: [{ product_id: 1, quantity: 3 }],
    shipping: 0,
    tax_rate: 0.13,
    user_id: 1,
  });
  expect(screen.queryByRole('region', { name: 'Queued Products' })).toBeNull();

  fireEvent.click(screen.getByText('Scan Barcode'));
  await screen.findByText('Product found');
  fireEvent.click(screen.getByRole('button', { name: 'Add to Order' }));

  expect(screen.queryByText('Order created successfully. Order IDs: 42, 43')).toBeNull();
});

test('clears an order error after removing a queued product', async () => {
  mockScanBarcode.mockResolvedValue('mg-rx0-unicorn-nt');
  mockCreateOrder.mockRejectedValue(new Error('Order request failed.'));
  render(<SystemOrderPage />);

  fireEvent.click(screen.getByText('Scan Barcode'));
  await screen.findByText('Product found');
  fireEvent.click(screen.getByRole('button', { name: 'Add to Order' }));
  fireEvent.click(screen.getByRole('button', { name: 'Create Order' }));
  await screen.findByText('Order request failed.');

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Remove P.Bandai MG 1/100 RX-0 Unicorn Gundam 03 Phenex [Narrative Ver.] from order',
    }),
  );

  expect(screen.queryByText('Order request failed.')).toBeNull();
});

test('shows the scanned SKU when no product matches', async () => {
  mockScanBarcode.mockResolvedValue('unknown-sku');
  render(<SystemOrderPage />);

  fireEvent.click(screen.getByText('Scan Barcode'));

  await screen.findByText('No matching product');
  expect(screen.getByText('unknown-sku')).toBeDefined();
});

test('does not search when scanning is canceled', async () => {
  mockScanBarcode.mockResolvedValue(null);
  render(<SystemOrderPage />);

  fireEvent.click(screen.getByText('Scan Barcode'));

  await waitFor(() => expect(screen.getByText('Scan Barcode')).toBeDefined());
  expect(screen.queryByText('Product found')).toBeNull();
  expect(screen.queryByText('No matching product')).toBeNull();
});
