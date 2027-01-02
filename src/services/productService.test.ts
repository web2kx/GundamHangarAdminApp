import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
  PRODUCT_SKU_OVERRIDES_KEY,
  clearProductSkuOverrides,
  getProductSkuOverrides,
  searchProductBySku,
  searchProducts,
  updateProductSku,
} from './productService';

vi.mock('capacitor-secure-storage-plugin', () => ({
  SecureStoragePlugin: { get: vi.fn() },
}));

const getSecureValue = vi.mocked(SecureStoragePlugin.get);
const accessToken = `e30.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 300 }))}.signature`;

beforeEach(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:3005/api/');
  vi.stubGlobal('fetch', vi.fn());
  getSecureValue.mockReset().mockResolvedValue({ value: accessToken });
  localStorage.clear();
});

describe('searchProductBySku', () => {
  test('returns the product with an exact SKU match', () => {
    expect(searchProductBySku('mg-rx0-unicorn-nt')).toEqual({
      id: 1,
      name: 'P.Bandai MG 1/100 RX-0 Unicorn Gundam 03 Phenex [Narrative Ver.]',
      sku: 'mg-rx0-unicorn-nt',
      price: 300,
      discountedPrice: 270,
    });
  });

  test('normalizes surrounding whitespace and casing', () => {
    expect(searchProductBySku('  MG-1-100-GUNDAM-ASTRAY-RED-DRAGON  ')?.id).toBe(2);
  });

  test('does not return partial or empty matches', () => {
    expect(searchProductBySku('mg-rx0')).toBeUndefined();
    expect(searchProductBySku('  ')).toBeUndefined();
  });
});

describe('searchProducts', () => {
  test('returns the closest name matches first', () => {
    const results = searchProducts('phenex narrative');

    expect(results[0]?.sku).toBe('mg-rx0-unicorn-nt');
  });

  test('returns close matches for minor spelling differences', () => {
    expect(searchProducts('unicorn nt')[0]?.id).toBe(1);
  });

  test('limits and ignores short search terms', () => {
    expect(searchProducts('gundam', 3)).toHaveLength(3);
    expect(searchProducts('g')).toEqual([]);
  });
});

describe('updateProductSku', () => {
  test('patches the selected product with the scanned SKU', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 200 }));

    await updateProductSku(1, '4573102618428');

    const [url, options] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe('http://localhost:3005/api/products/1/sku');
    expect(options?.method).toBe('PATCH');
    expect(options?.body).toBe(JSON.stringify({ sku: '4573102618428' }));
    expect(new Headers(options?.headers).get('Authorization')).toBe(`Bearer ${accessToken}`);
    expect(getProductSkuOverrides()).toEqual({ '1': '4573102618428' });
    expect(searchProductBySku('4573102618428')?.id).toBe(1);
  });

  test('clears locally stored product SKU overrides', () => {
    localStorage.setItem(PRODUCT_SKU_OVERRIDES_KEY, JSON.stringify({ '1': 'updated-sku' }));

    clearProductSkuOverrides();

    expect(localStorage.getItem(PRODUCT_SKU_OVERRIDES_KEY)).toBeNull();
  });
});
