import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readCartId } from '@/lib/cookies';
import { getCartById, getCartLinesForDisplay, getHeaderCartCount } from '@/db/repositories/carts';
import { seedDatabase } from '@/db/seed';
import { createTestDatabase, type TestDatabase } from '../setup/test-db';
import {
  createCategory,
  createProduct,
  createProductImage,
  createVariant,
} from '../factories/catalogue';
import { createCart, createCartLine } from '../factories/cart';

const cookieState = vi.hoisted(() => ({ value: undefined as string | undefined }));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === 'fs_cart_id' && cookieState.value !== undefined
        ? { value: cookieState.value }
        : undefined,
    set: () => {},
  }),
}));

let testDb: TestDatabase;

beforeEach(() => {
  cookieState.value = undefined;
  testDb = createTestDatabase();
});

afterEach(() => {
  testDb.cleanup();
});

function createCatalogueProduct(
  overrides: {
    slug?: string;
    name?: string;
    priceMinor?: number;
    stock?: number;
  } = {},
) {
  const category = createCategory(testDb.connection, {
    slug: `cat-${overrides.slug ?? 'demo'}`,
    name: 'Demo Category',
  });
  const product = createProduct(testDb.connection, {
    slug: overrides.slug ?? 'demo-product',
    name: overrides.name ?? 'Demo Product',
    description: 'A product used by cart read tests.',
    priceMinor: overrides.priceMinor ?? 2400,
    categoryId: category.id,
  });
  createProductImage(testDb.connection, product.id, {
    path: `/images/products/${product.slug}.webp`,
    altText: `Main image for ${product.name}`,
    position: 0,
  });
  createProductImage(testDb.connection, product.id, {
    path: `/images/products/${product.slug}-back.webp`,
    altText: `Back image for ${product.name}`,
    position: 1,
  });
  const variant = createVariant(testDb.connection, product.id, {
    size: 'M',
    colour: 'Ecru',
    stock: overrides.stock ?? 5,
  });
  return { category, product, variant };
}

describe('cart read helpers', () => {
  it('returns a cart by id and null for missing or invalid ids', () => {
    const cart = createCart(testDb.connection);

    expect(getCartById(testDb.connection, cart.id)).toMatchObject({
      id: cart.id,
      checkoutToken: cart.checkoutToken,
    });
    expect(getCartById(testDb.connection, null)).toBeNull();
    expect(getCartById(testDb.connection, undefined)).toBeNull();
    expect(getCartById(testDb.connection, '')).toBeNull();
    expect(getCartById(testDb.connection, 'not-a-uuid')).toBeNull();
    expect(getCartById(testDb.connection, "x' OR 1=1 --")).toBeNull();
    expect(getCartById(testDb.connection, '00000000-0000-4000-8000-ffffffffffff')).toBeNull();
  });

  it('returns zero header count for missing, invalid, or stale cart cookies', async () => {
    const cart = createCart(testDb.connection);
    const { variant } = createCatalogueProduct();
    createCartLine(testDb.connection, cart.id, variant.id, { quantity: 2 });

    cookieState.value = undefined;
    expect(getHeaderCartCount(testDb.connection, await readCartId())).toBe(0);

    cookieState.value = 'not-a-cookie';
    expect(getHeaderCartCount(testDb.connection, await readCartId())).toBe(0);

    cookieState.value = '00000000-0000-4000-8000-aaaaaaaaaaaa';
    expect(getHeaderCartCount(testDb.connection, await readCartId())).toBe(0);
    expect(getHeaderCartCount(testDb.connection, null)).toBe(0);

    cookieState.value = cart.id;
    expect(getHeaderCartCount(testDb.connection, await readCartId())).toBe(2);
  });

  it('sums all stored quantities including invalid lines in the header count', () => {
    const { product, variant } = createCatalogueProduct({ stock: 2 });
    const outOfStockVariant = createVariant(testDb.connection, product.id, {
      size: 'L',
      colour: 'Ecru',
      stock: 0,
    });
    const cart = createCart(testDb.connection);
    createCartLine(testDb.connection, cart.id, variant.id, { quantity: 4 });
    createCartLine(testDb.connection, cart.id, outOfStockVariant.id, { quantity: 3 });

    expect(getHeaderCartCount(testDb.connection, cart.id)).toBe(7);
  });

  it('projects live product price, stock, main image, and validity for display lines', () => {
    const { product, variant } = createCatalogueProduct({
      priceMinor: 2400,
      stock: 5,
    });
    const cart = createCart(testDb.connection);
    createCartLine(testDb.connection, cart.id, variant.id, {
      quantity: 2,
      createdAt: '2026-12-20T10:00:00.000Z',
      updatedAt: '2026-12-20T10:00:00.000Z',
    });

    let lines = getCartLinesForDisplay(testDb.connection, cart.id);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      cartId: cart.id,
      variantId: variant.id,
      quantity: 2,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      size: 'M',
      colour: 'Ecru',
      unitPriceMinor: 2400,
      lineTotalMinor: 4800,
      stock: 5,
      variantExists: true,
      productExists: true,
      inStock: true,
      isValid: true,
      invalidReason: null,
      image: {
        path: `/images/products/${product.slug}.webp`,
        altText: `Main image for ${product.name}`,
      },
    });

    testDb.connection.sqlite
      .prepare('UPDATE products SET price_minor = 2900 WHERE id = ?')
      .run(product.id);
    lines = getCartLinesForDisplay(testDb.connection, cart.id);
    expect(lines[0]).toMatchObject({
      unitPriceMinor: 2900,
      lineTotalMinor: 5800,
      isValid: true,
    });

    testDb.connection.sqlite
      .prepare('UPDATE product_variants SET stock = 1 WHERE id = ?')
      .run(variant.id);
    lines = getCartLinesForDisplay(testDb.connection, cart.id);
    expect(lines[0]).toMatchObject({
      stock: 1,
      inStock: true,
      isValid: false,
      invalidReason: 'insufficient_stock',
    });

    testDb.connection.sqlite
      .prepare('UPDATE product_variants SET stock = 0 WHERE id = ?')
      .run(variant.id);
    lines = getCartLinesForDisplay(testDb.connection, cart.id);
    expect(lines[0]).toMatchObject({
      stock: 0,
      inStock: false,
      isValid: false,
      invalidReason: 'unavailable',
    });
  });

  it('preserves insertion order across multiple cart lines', () => {
    const { product, variant } = createCatalogueProduct({ stock: 5 });
    const secondVariant = createVariant(testDb.connection, product.id, {
      size: 'L',
      colour: 'Navy',
      stock: 4,
    });
    const cart = createCart(testDb.connection);
    createCartLine(testDb.connection, cart.id, variant.id, {
      quantity: 1,
      createdAt: '2026-12-20T10:00:00.000Z',
    });
    createCartLine(testDb.connection, cart.id, secondVariant.id, {
      quantity: 2,
      createdAt: '2026-12-20T09:00:00.000Z',
    });

    const lines = getCartLinesForDisplay(testDb.connection, cart.id);
    expect(lines.map((line) => line.variantId)).toEqual([variant.id, secondVariant.id]);
    expect(lines.map((line) => line.quantity)).toEqual([1, 2]);
  });

  it('flags seeded all-out-of-stock variants as unavailable and ignores bad cart ids', () => {
    seedDatabase(testDb.connection);
    const scarf = testDb.connection.sqlite
      .prepare("SELECT id FROM products WHERE slug = 'heritage-knit-scarf'")
      .get() as { id: number };
    const scarfVariant = testDb.connection.sqlite
      .prepare('SELECT id FROM product_variants WHERE product_id = ? LIMIT 1')
      .get(scarf.id) as { id: number };
    const cart = createCart(testDb.connection);
    createCartLine(testDb.connection, cart.id, scarfVariant.id, { quantity: 1 });

    const lines = getCartLinesForDisplay(testDb.connection, cart.id);
    expect(lines[0]).toMatchObject({
      productSlug: 'heritage-knit-scarf',
      stock: 0,
      isValid: false,
      invalidReason: 'unavailable',
    });

    expect(getCartLinesForDisplay(testDb.connection, 'invalid')).toEqual([]);
    expect(getCartLinesForDisplay(testDb.connection, null)).toEqual([]);
    expect(getCartLinesForDisplay(testDb.connection, cart.id + '-missing')).toEqual([]);
    expect(getHeaderCartCount(testDb.connection, 'invalid')).toBe(0);
    expect(
      getCartLinesForDisplay(testDb.connection, '00000000-0000-4000-8000-aaaaaaaaaaaa'),
    ).toEqual([]);
  });

  it('handles orphaned line rows defensively when a variant is missing', () => {
    const { product, variant } = createCatalogueProduct({ stock: 3 });
    const cart = createCart(testDb.connection);
    createCartLine(testDb.connection, cart.id, variant.id, { quantity: 1 });

    testDb.connection.sqlite.pragma('foreign_keys = OFF');
    testDb.connection.sqlite.prepare('DELETE FROM product_variants WHERE id = ?').run(variant.id);
    testDb.connection.sqlite.pragma('foreign_keys = ON');

    const lines = getCartLinesForDisplay(testDb.connection, cart.id);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      variantId: variant.id,
      productId: null,
      productSlug: null,
      productName: null,
      size: null,
      colour: null,
      unitPriceMinor: 0,
      lineTotalMinor: 0,
      stock: 0,
      variantExists: false,
      productExists: false,
      inStock: false,
      isValid: false,
      invalidReason: 'unavailable',
      image: null,
    });
    expect(getHeaderCartCount(testDb.connection, cart.id)).toBe(1);
    expect(product.id).toBeGreaterThan(0);
  });
});
