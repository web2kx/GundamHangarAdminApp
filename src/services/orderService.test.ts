import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { beforeEach, expect, test, vi } from 'vitest';

import type { NewOrderPayload } from '../model/types';

import { createOrder } from './orderService';

vi.mock('capacitor-secure-storage-plugin', () => ({
  SecureStoragePlugin: { get: vi.fn() },
}));

const getSecureValue = vi.mocked(SecureStoragePlugin.get);
const payload: NewOrderPayload = {
  items: [{ product_id: 1, quantity: 3 }],
  shipping: 0,
  tax_rate: 0.13,
  user_id: 1,
};

beforeEach(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:3005/api/');
  vi.stubGlobal('fetch', vi.fn());
  getSecureValue.mockReset().mockResolvedValue({ value: 'access-token' });
});

test('posts an authenticated order to the orders endpoint', async () => {
  vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ id: 42 }), { status: 201 }));

  await expect(createOrder(payload)).resolves.toEqual({ orderIds: ['42'] });

  expect(fetch).toHaveBeenCalledWith('http://localhost:3005/api/orders', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer access-token',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
});

test('extracts multiple order IDs from a nested response', async () => {
  vi.mocked(fetch).mockResolvedValue(
    new Response(JSON.stringify({ data: { orders: [{ id: 101 }, { order_id: 102 }] } }), { status: 201 }),
  );

  await expect(createOrder(payload)).resolves.toEqual({ orderIds: ['101', '102'] });
});

test('returns the API error message when order creation fails', async () => {
  vi.mocked(fetch).mockResolvedValue(
    new Response(JSON.stringify({ message: 'Unable to fulfill the order.' }), { status: 400 }),
  );

  await expect(createOrder(payload)).rejects.toThrow('Unable to fulfill the order.');
});
