import productsCsv from '../assets/data/products_for_app.csv?raw';

export interface Product {
  id: number;
  name: string;
  sku: string;
}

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

  if (idIndex < 0 || nameIndex < 0 || skuIndex < 0) {
    throw new Error('The product data source is missing a required id, name, or sku column.');
  }

  return rows.map((row) => {
    const id = Number(row[idIndex]);
    const name = row[nameIndex]?.trim();
    const sku = row[skuIndex]?.trim();

    if (!Number.isInteger(id) || !name || !sku) {
      throw new Error('The product data source contains an invalid product record.');
    }

    return { id, name, sku };
  });
};

const products = parseProducts();

export const searchProductBySku = (sku: string): Product | undefined => {
  const normalizedSku = sku.trim().toLowerCase();
  if (!normalizedSku) {
    return undefined;
  }

  return products.find((product) => product.sku.toLowerCase() === normalizedSku);
};
