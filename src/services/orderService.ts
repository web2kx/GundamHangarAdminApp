import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';

import type { NewOrderPayload } from '../model/types';

export interface CreateOrderResult {
  orderIds: string[];
}

const getApiErrorMessage = (payload: unknown): string | undefined => {
  if (typeof payload !== 'object' || payload === null || !('message' in payload)) {
    return undefined;
  }

  return typeof payload.message === 'string' ? payload.message : undefined;
};

const toOrderIds = (value: unknown): string[] => {
  if (typeof value === 'number' || typeof value === 'string') {
    return [String(value)];
  }

  if (Array.isArray(value)) {
    return value.flatMap((item) => toOrderIds(item));
  }

  if (typeof value !== 'object' || value === null) {
    return [];
  }

  for (const key of ['id', 'order_id', 'orderId']) {
    if (key in value) {
      return toOrderIds(value[key as keyof typeof value]);
    }
  }

  for (const key of ['order_ids', 'orderIds', 'ids', 'orders', 'data']) {
    if (key in value) {
      return toOrderIds(value[key as keyof typeof value]);
    }
  }

  return [];
};

export const createOrder = async (payload: NewOrderPayload): Promise<CreateOrderResult> => {
  const apiUrl = import.meta.env.VITE_API_URL?.trim();
  if (!apiUrl) {
    throw new Error('VITE_API_URL is not configured.');
  }

  const { value: token } = await SecureStoragePlugin.get({ key: 'token' });
  if (!token) {
    throw new Error('You must be signed in to create an order.');
  }

  const response = await fetch(`${apiUrl.replace(/\/+$/, '')}/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorPayload: unknown = await response.json().catch(() => undefined);
    throw new Error(getApiErrorMessage(errorPayload) ?? 'Unable to create the order.');
  }

  const responsePayload: unknown = await response.json().catch(() => undefined);
  const orderIds = [...new Set(toOrderIds(responsePayload))];
  if (orderIds.length === 0) {
    throw new Error('The order was created, but the response did not include an order ID.');
  }

  return { orderIds };
};
