import { describe, expect, test } from 'vitest';

import { searchProductBySku } from './productService';

describe('searchProductBySku', () => {
  test('returns the product with an exact SKU match', () => {
    expect(searchProductBySku('mg-rx0-unicorn-nt')).toEqual({
      id: 1,
      name: 'P.Bandai MG 1/100 RX-0 Unicorn Gundam 03 Phenex [Narrative Ver.]',
      sku: 'mg-rx0-unicorn-nt',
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
