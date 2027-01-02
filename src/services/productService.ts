import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';

import productsCsv from '../assets/data/products_for_app_update.csv?raw';

export interface Product {
  id: number;
  name: string;
  sku: string;
  price: number;
  discountedPrice: number;
}

export const PRODUCT_SKU_OVERRIDES_KEY = 'gundam-hangar:product-sku-overrides';

const isSkuOverrides = (value: unknown): value is Record<string, string> =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  Object.entries(value).every(
    ([productId, sku]) => Number.isInteger(Number(productId)) && typeof sku === 'string' && sku.trim().length > 0,
  );

export const getProductSkuOverrides = (): Record<string, string> => {
  const storedValue = localStorage.getItem(PRODUCT_SKU_OVERRIDES_KEY);
  if (!storedValue) {
    return {};
  }

  try {
    const parsedValue: unknown = JSON.parse(storedValue);
    if (isSkuOverrides(parsedValue)) {
      return parsedValue;
    }
    throw new Error('The stored product SKU overrides have an invalid format.');
  } catch (error) {
    console.error('Unable to load stored product SKU overrides:', error);
    localStorage.removeItem(PRODUCT_SKU_OVERRIDES_KEY);
    return {};
  }
};

export const clearProductSkuOverrides = (): void => {
  localStorage.removeItem(PRODUCT_SKU_OVERRIDES_KEY);
};

const getProductsWithSkuOverrides = (): Product[] => {
  const overrides = getProductSkuOverrides();
  return products.map((product) => ({ ...product, sku: overrides[String(product.id)] ?? product.sku }));
};

const parseCsvRows = (csv: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < csv.length; index += 1) {
    const character = csv[index];

    if (character === '"') {
      if (quoted && csv[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === ',' && !quoted) {
      row.push(field);
      field = '';
    } else if ((character === '\n' || character === '\r') && !quoted) {
      if (character === '\r' && csv[index + 1] === '\n') {
        index += 1;
      }
      row.push(field);
      if (row.some((value) => value.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else {
      field += character;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
};

const parseProducts = (): Product[] => {
  const [headers, ...rows] = parseCsvRows(productsCsv.replace(/^\uFEFF/, ''));
  const idIndex = headers.indexOf('id');
  const nameIndex = headers.indexOf('name');
  const skuIndex = headers.indexOf('sku');
  const priceIndex = headers.indexOf('price');
  const discountedPriceIndex = headers.indexOf('discounted_price');

  if (idIndex < 0 || nameIndex < 0 || skuIndex < 0 || priceIndex < 0 || discountedPriceIndex < 0) {
    throw new Error('The product data source is missing a required product column.');
  }

  return rows.map((row) => {
    const id = Number(row[idIndex]);
    const name = row[nameIndex]?.trim();
    const sku = row[skuIndex]?.trim();
    const price = Number(row[priceIndex]);
    const discountedPrice = Number(row[discountedPriceIndex]);

    if (!Number.isInteger(id) || !name || !sku || !Number.isFinite(price) || !Number.isFinite(discountedPrice)) {
      throw new Error('The product data source contains an invalid product record.');
    }

    return { id, name, sku, price, discountedPrice };
  });
};

const products = parseProducts();

const normalizeSearchText = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const getEditDistance = (left: string, right: string): number => {
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  const current = new Array<number>(right.length + 1);

  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    current[0] = leftIndex;
    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      const substitutionCost = left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1;
      current[rightIndex] = Math.min(
        current[rightIndex - 1] + 1,
        previous[rightIndex] + 1,
        previous[rightIndex - 1] + substitutionCost,
      );
    }
    previous.splice(0, previous.length, ...current);
  }

  return previous[right.length];
};

const getProductMatchScore = (product: Product, query: string): number => {
  const name = normalizeSearchText(product.name);
  const sku = normalizeSearchText(product.sku);
  const terms = query.split(' ').filter(Boolean);
  const matchedTerms = terms.filter((term) => name.includes(term) || sku.includes(term)).length;
  const searchableValues = [name, sku];

  if (searchableValues.some((value) => value === query)) {
    return 1000 + query.length;
  }
  if (searchableValues.some((value) => value.startsWith(query))) {
    return 800 + query.length;
  }
  if (searchableValues.some((value) => value.includes(query))) {
    return 600 + query.length;
  }
  if (matchedTerms > 0) {
    return 300 + matchedTerms * 20 - (terms.length - matchedTerms) * 5;
  }

  const closestDistance = Math.min(
    ...searchableValues.map((value) => getEditDistance(query, value.slice(0, query.length))),
  );
  return Math.max(0, 200 - closestDistance * 20);
};

export const searchProductBySku = (sku: string): Product | undefined => {
  const normalizedSku = sku.trim().toLowerCase();
  if (!normalizedSku) {
    return undefined;
  }

  return getProductsWithSkuOverrides().find((product) => product.sku.toLowerCase() === normalizedSku);
};

export const searchProducts = (searchTerm: string, limit = 8): Product[] => {
  const query = normalizeSearchText(searchTerm);
  if (query.length < 2 || limit <= 0) {
    return [];
  }

  return getProductsWithSkuOverrides()
    .map((product) => ({ product, score: getProductMatchScore(product, query) }))
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score || left.product.name.localeCompare(right.product.name))
    .slice(0, limit)
    .map(({ product }) => product);
};

export const updateProductSku = async (productId: number, sku: string): Promise<void> => {
  const apiUrl = import.meta.env.VITE_API_URL?.trim();
  if (!apiUrl) {
    throw new Error('VITE_API_URL is not configured.');
  }

  const { value: token } = await SecureStoragePlugin.get({ key: 'token' });
  if (!token) {
    throw new Error('You must be signed in to update a product.');
  }

  const response = await fetch(`${apiUrl.replace(/\/+$/, '')}/products/${productId}/sku`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ sku }),
  });

  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => undefined);
    const message =
      typeof payload === 'object' && payload !== null && 'message' in payload && typeof payload.message === 'string'
        ? payload.message
        : 'Unable to update the product SKU.';
    throw new Error(message);
  }

  const overrides = getProductSkuOverrides();
  overrides[String(productId)] = sku;
  localStorage.setItem(PRODUCT_SKU_OVERRIDES_KEY, JSON.stringify(overrides));
};
