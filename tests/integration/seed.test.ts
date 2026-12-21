import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedDatabase } from '@/db/seed';
import { createTestDatabase, type TestDatabase } from '../setup/test-db';

interface ManifestImage {
  path: string;
  width: number;
  height: number;
  source: string;
  license: string;
}

interface ManifestFont {
  family: string;
  file: string;
  source: string;
  license: string;
  licenseFile: string;
}

interface AssetManifest {
  images: ManifestImage[];
  fonts: ManifestFont[];
}

interface ProductRow {
  id: number;
  slug: string;
  name: string;
  description: string;
  price_minor: number;
  category_id: number;
  is_featured: number;
  display_order: number;
}

interface ProductImageRow {
  id: number;
  product_id: number;
  path: string;
  alt_text: string;
  width: number;
  height: number;
  position: number;
}

interface VariantRow {
  id: number;
  product_id: number;
  size: string;
  colour: string;
  stock: number;
}

const TABLE_NAMES = [
  'store_settings',
  'categories',
  'collections',
  'collection_products',
  'products',
  'product_images',
  'product_variants',
  'carts',
  'cart_lines',
  'orders',
  'order_items',
  'rate_limit_counters',
];

let testDb: TestDatabase;
let firstSeedCounts: Record<string, number>;
let secondSeedCounts: Record<string, number>;
let manifest: AssetManifest;

function countRows(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const table of TABLE_NAMES) {
    const row = testDb.connection.sqlite
      .prepare(`SELECT COUNT(*) AS count FROM "${table}"`)
      .get() as { count: number };
    counts[table] = row.count;
  }
  return counts;
}

function allProducts(): ProductRow[] {
  return testDb.connection.sqlite
    .prepare('SELECT * FROM products ORDER BY display_order, name')
    .all() as ProductRow[];
}

function productBySlug(slug: string): ProductRow {
  const row = testDb.connection.sqlite
    .prepare('SELECT * FROM products WHERE slug = ?')
    .get(slug) as ProductRow | undefined;
  if (!row) throw new Error(`Missing seeded product: ${slug}`);
  return row;
}

function productImages(productId: number): ProductImageRow[] {
  return testDb.connection.sqlite
    .prepare('SELECT * FROM product_images WHERE product_id = ? ORDER BY position')
    .all(productId) as ProductImageRow[];
}

function variantsFor(productId: number): VariantRow[] {
  return testDb.connection.sqlite
    .prepare('SELECT * FROM product_variants WHERE product_id = ? ORDER BY id')
    .all(productId) as VariantRow[];
}

async function fileDimensions(publicPath: string): Promise<{ width: number; height: number }> {
  const metadata = await sharp(
    path.resolve(process.cwd(), 'public', publicPath.slice(1)),
  ).metadata();
  if (!metadata.width || !metadata.height) {
    throw new Error(`Image has no dimensions: ${publicPath}`);
  }
  return { width: metadata.width, height: metadata.height };
}

beforeAll(async () => {
  testDb = createTestDatabase();
  seedDatabase(testDb.connection);
  firstSeedCounts = countRows();
  seedDatabase(testDb.connection);
  secondSeedCounts = countRows();
  manifest = JSON.parse(
    readFileSync(path.resolve(process.cwd(), 'public/images/asset-manifest.json'), 'utf8'),
  ) as AssetManifest;
});

afterAll(() => {
  testDb.cleanup();
});

describe('seed data and local assets contract', () => {
  it('seeds idempotently with the full sample catalogue and preserves placed orders', () => {
    expect(secondSeedCounts).toEqual(firstSeedCounts);
    expect(secondSeedCounts).toMatchObject({
      store_settings: 1,
      categories: 4,
      collections: 3,
      products: 16,
      orders: 0,
    });
    expect(secondSeedCounts.product_images).toBeGreaterThanOrEqual(16);
    expect(secondSeedCounts.product_variants).toBeGreaterThanOrEqual(16);
    expect(secondSeedCounts.collection_products).toBeGreaterThanOrEqual(3);

    testDb.connection.sqlite
      .prepare(
        `INSERT INTO orders (
          reference, checkout_token, source_cart_id, status, customer_name, email, phone,
          delivery_address, subtotal_minor, delivery_fee_minor, total_minor, payment_method,
          currency_code, created_at
        ) VALUES (?, ?, ?, 'Placed', ?, ?, ?, ?, ?, ?, ?, 'Cash on Delivery', 'GBP', ?)`,
      )
      .run(
        'FS-7K2M9QX4TA',
        '123e4567-e89b-42d3-a456-426614174000',
        '123e4567-e89b-42d3-a456-426614174001',
        'Alex Morgan',
        'alex@example.com',
        '+44 7700 900123',
        '12 Market Street\nBristol\nBS1 4QA',
        4800,
        499,
        5299,
        '2026-12-20T10:00:00.000Z',
      );

    seedDatabase(testDb.connection);

    const countsAfterOrderSeed = countRows();
    expect(countsAfterOrderSeed).toEqual({ ...secondSeedCounts, orders: 1 });
    expect(
      testDb.connection.sqlite
        .prepare("SELECT reference FROM orders WHERE reference = 'FS-7K2M9QX4TA'")
        .get(),
    ).toEqual({ reference: 'FS-7K2M9QX4TA' });
  });

  it('seeds consistent store settings, flat fee, COD wording, and internal paths', () => {
    const settings = testDb.connection.sqlite
      .prepare('SELECT * FROM store_settings')
      .all() as Array<Record<string, string | number | null>>;
    expect(settings).toHaveLength(1);
    const row = settings[0]!;
    expect(row.id).toBe(1);
    expect(String(row.store_name).trim().length).toBeGreaterThan(0);
    expect(row.currency_code).toBe('GBP');
    expect(row.currency_locale).toBe('en-GB');
    expect(row.delivery_fee_minor).toBe(499);
    expect(String(row.hero_headline).trim().length).toBeGreaterThan(0);
    expect(String(row.hero_body).trim().length).toBeGreaterThan(0);
    if (row.hero_eyebrow !== null) {
      expect(String(row.hero_eyebrow).trim().length).toBeGreaterThan(0);
    }
    expect(row.hero_image_path).toMatch(/^\/images\/hero\/[a-z0-9-]+\.webp$/);
    expect(String(row.hero_image_alt).trim().length).toBeGreaterThan(10);
    expect(String(row.hero_cta_label).trim().length).toBeGreaterThan(0);
    const ctaHref = String(row.hero_cta_href);
    expect(ctaHref).toBe('/catalogue');
    expect(ctaHref.startsWith('/')).toBe(true);
    expect(ctaHref.startsWith('//')).toBe(false);

    for (const key of [
      'delivery_summary',
      'returns_summary',
      'help_delivery',
      'help_returns',
      'help_privacy',
      'help_contact',
    ]) {
      expect(String(row[key]).trim().length, key).toBeGreaterThan(20);
    }
    for (const key of ['delivery_summary', 'help_delivery']) {
      expect(String(row[key]), key).toContain('4.99');
      expect(String(row[key]), key).toContain('Cash on Delivery');
    }
    expect(Number.isNaN(Date.parse(String(row.updated_at)))).toBe(false);
  });

  it('seeds four active categories and three newest-first collections with ordered memberships', () => {
    const categories = testDb.connection.sqlite
      .prepare('SELECT * FROM categories ORDER BY display_order, name')
      .all() as Array<{
      id: number;
      slug: string;
      name: string;
      display_order: number;
    }>;
    expect(categories.map((category) => category.slug)).toEqual([
      'women',
      'men',
      'accessories',
      'footwear',
    ]);
    expect(categories.map((category) => category.name)).toEqual([
      'Women',
      'Men',
      'Accessories',
      'Footwear',
    ]);
    expect(new Set(categories.map((category) => category.display_order)).size).toBe(4);
    for (const category of categories) {
      expect(category.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      const productCount = testDb.connection.sqlite
        .prepare('SELECT COUNT(*) AS count FROM products WHERE category_id = ?')
        .get(category.id) as { count: number };
      expect(productCount.count, category.slug).toBeGreaterThan(0);
    }

    const collections = testDb.connection.sqlite
      .prepare('SELECT * FROM collections ORDER BY created_at DESC, id DESC')
      .all() as Array<{
      id: number;
      slug: string;
      name: string;
      description: string | null;
      preview_image_path: string;
      preview_image_alt: string;
      created_at: string;
    }>;
    expect(collections.map((collection) => collection.slug)).toEqual([
      'new-season-essentials',
      'weekend-edit',
      'timeless-basics',
    ]);
    for (let index = 0; index < collections.length; index += 1) {
      const collection = collections[index]!;
      expect(collection.preview_image_path).toMatch(/^\/images\/collections\/[a-z0-9-]+\.webp$/);
      expect(collection.preview_image_alt.trim().length).toBeGreaterThan(10);
      expect(Number.isNaN(Date.parse(collection.created_at))).toBe(false);
      if (index > 0) {
        expect(Date.parse(collections[index - 1]!.created_at)).toBeGreaterThan(
          Date.parse(collection.created_at),
        );
      }
      const memberships = testDb.connection.sqlite
        .prepare(
          'SELECT position FROM collection_products WHERE collection_id = ? ORDER BY position',
        )
        .all(collection.id) as Array<{ position: number }>;
      expect(memberships.length, collection.slug).toBeGreaterThan(0);
      expect(memberships[0]?.position).toBe(0);
      expect(new Set(memberships.map((item) => item.position)).size).toBe(memberships.length);
    }

    const tailoredCollections = testDb.connection.sqlite
      .prepare(
        `SELECT c.slug FROM collection_products cp
         JOIN collections c ON c.id = cp.collection_id
         JOIN products p ON p.id = cp.product_id
         WHERE p.slug = 'tailored-linen-shirt'
         ORDER BY c.slug`,
      )
      .all() as Array<{ slug: string }>;
    expect(tailoredCollections.map((item) => item.slug)).toEqual([
      'new-season-essentials',
      'weekend-edit',
    ]);
  });

  it('seeds sixteen products covering every category with images, variants, and all edge fixtures', () => {
    const products = allProducts();
    expect(products).toHaveLength(16);
    expect(new Set(products.map((product) => product.slug)).size).toBe(16);
    const categoryIds = new Set(
      (
        testDb.connection.sqlite.prepare('SELECT id FROM categories').all() as Array<{
          id: number;
        }>
      ).map((row) => row.id),
    );

    let multiImageProducts = 0;
    for (const product of products) {
      expect(product.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(product.name.trim().length).toBeGreaterThan(0);
      expect(product.description.trim().length).toBeGreaterThan(20);
      expect(Number.isInteger(product.price_minor) && product.price_minor >= 0).toBe(true);
      expect(categoryIds.has(product.category_id), product.slug).toBe(true);
      expect([0, 1]).toContain(product.is_featured);
      expect(Number.isInteger(product.display_order)).toBe(true);

      const images = productImages(product.id);
      expect(images.length, product.slug).toBeGreaterThanOrEqual(1);
      expect(images[0]?.position, product.slug).toBe(0);
      expect(new Set(images.map((image) => image.position)).size).toBe(images.length);
      if (images.length > 1) multiImageProducts += 1;

      const variants = variantsFor(product.id);
      expect(variants.length, product.slug).toBeGreaterThanOrEqual(1);
      for (const variant of variants) {
        expect(variant.size.trim().length).toBeGreaterThan(0);
        expect(variant.colour.trim().length).toBeGreaterThan(0);
        expect(Number.isInteger(variant.stock) && variant.stock >= 0).toBe(true);
      }
    }
    expect(multiImageProducts).toBeGreaterThanOrEqual(1);

    const featuredCount = products.filter((product) => product.is_featured === 1).length;
    expect(featuredCount).toBeGreaterThan(0);
    expect(featuredCount).toBeLessThanOrEqual(8);
    expect(featuredCount).toBeLessThan(products.length);

    const categoryName = (product: ProductRow): string =>
      (
        testDb.connection.sqlite
          .prepare('SELECT name FROM categories WHERE id = ?')
          .get(product.category_id) as { name: string }
      ).name;

    const scarf = productBySlug('heritage-knit-scarf');
    expect(categoryName(scarf)).toBe('Accessories');
    const scarfVariants = variantsFor(scarf.id);
    expect(scarfVariants.length).toBeGreaterThan(0);
    expect(scarfVariants.every((variant) => variant.stock === 0)).toBe(true);

    const belt = productBySlug('everyday-leather-belt');
    expect(categoryName(belt)).toBe('Accessories');
    const beltVariants = variantsFor(belt.id);
    expect([...new Set(beltVariants.map((variant) => variant.size))]).toEqual(['One Size']);
    expect([...new Set(beltVariants.map((variant) => variant.colour))]).toEqual(['Black']);

    const linenShirt = productBySlug('tailored-linen-shirt');
    expect(categoryName(linenShirt)).toBe('Women');
    const linenVariants = variantsFor(linenShirt.id);
    expect([...new Set(linenVariants.map((variant) => variant.size))]).toHaveLength(4);
    expect([...new Set(linenVariants.map((variant) => variant.colour))]).toHaveLength(2);
    expect(linenVariants.some((variant) => variant.stock > 0)).toBe(true);
    expect(linenVariants.some((variant) => variant.stock === 0)).toBe(true);
    expect(productImages(linenShirt.id).length).toBeGreaterThan(1);

    const classicTee = productBySlug('classic-crew-tee');
    const essentialTee = productBySlug('essential-cotton-tee');
    expect(classicTee.name).toBe('Classic Crew Tee');
    expect(essentialTee.name).toBe('Essential Cotton Tee');
    expect(categoryName(classicTee)).toBe('Men');
    expect(categoryName(essentialTee)).toBe('Women');
    expect(classicTee.price_minor).toBe(1800);
    expect(essentialTee.price_minor).toBe(classicTee.price_minor);

    const longNameProduct = productBySlug('relaxed-fit-organic-cotton-overshirt');
    expect(longNameProduct.name).toBe(
      'Relaxed-Fit Organic Cotton Overshirt with Contrast Stitching',
    );
    expect(longNameProduct.name.length).toBeGreaterThan(40);
    expect(longNameProduct.description.length).toBeGreaterThan(200);
  });

  it('serves real local WebP images whose files, database dimensions, alts, and manifest agree', async () => {
    expect(manifest).toBeDefined();
    expect(Array.isArray(manifest.images)).toBe(true);
    expect(Array.isArray(manifest.fonts)).toBe(true);
    const manifestByPath = new Map(manifest.images.map((image) => [image.path, image]));

    const usedPaths = new Map<string, { width?: number; height?: number; alt: string }>();

    const settings = testDb.connection.sqlite
      .prepare('SELECT hero_image_path, hero_image_alt FROM store_settings WHERE id = 1')
      .get() as { hero_image_path: string; hero_image_alt: string };
    usedPaths.set(settings.hero_image_path, { alt: settings.hero_image_alt });

    const collections = testDb.connection.sqlite
      .prepare('SELECT preview_image_path, preview_image_alt FROM collections')
      .all() as Array<{ preview_image_path: string; preview_image_alt: string }>;
    for (const collection of collections) {
      usedPaths.set(collection.preview_image_path, { alt: collection.preview_image_alt });
    }

    const productImageRows = testDb.connection.sqlite
      .prepare('SELECT * FROM product_images')
      .all() as ProductImageRow[];
    for (const image of productImageRows) {
      usedPaths.set(image.path, {
        width: image.width,
        height: image.height,
        alt: image.alt_text,
      });
    }

    for (const [publicPath, expected] of usedPaths) {
      expect(publicPath, publicPath).toMatch(
        /^\/images\/(hero|collections|products)\/[a-z0-9-]+\.webp$/,
      );
      const absolutePath = path.resolve(process.cwd(), 'public', publicPath.slice(1));
      expect(existsSync(absolutePath), absolutePath).toBe(true);
      const metadata = await sharp(absolutePath).metadata();
      expect(metadata.format, publicPath).toBe('webp');
      expect(metadata.width, publicPath).toBeGreaterThan(0);
      expect(metadata.height, publicPath).toBeGreaterThan(0);
      expect(expected.alt.trim().length, publicPath).toBeGreaterThan(10);
      if (expected.width !== undefined) {
        expect(metadata.width, publicPath).toBe(expected.width);
      }
      if (expected.height !== undefined) {
        expect(metadata.height, publicPath).toBe(expected.height);
      }

      const entry = manifestByPath.get(publicPath);
      expect(entry, `${publicPath} manifest entry`).toBeDefined();
      expect(entry?.width, publicPath).toBe(metadata.width);
      expect(entry?.height, publicPath).toBe(metadata.height);
      expect(entry?.source.trim().length, publicPath).toBeGreaterThan(0);
      expect(entry?.license.trim().length, publicPath).toBeGreaterThan(0);
    }

    expect(productImageRows.length).toBeGreaterThanOrEqual(16);
    const tailored = productBySlug('tailored-linen-shirt');
    expect(productImages(tailored.id).length).toBeGreaterThan(1);
    const heroDimensions = await fileDimensions(settings.hero_image_path);
    expect(heroDimensions.width).toBeGreaterThanOrEqual(1200);
  });

  it('includes three self-hosted WOFF2 font files, licence files, and manifest metadata', () => {
    const requiredFontFiles = [
      'src/fonts/dm-serif-display-regular.woff2',
      'src/fonts/inter-regular.woff2',
      'src/fonts/inter-semibold.woff2',
    ];
    for (const relativePath of requiredFontFiles) {
      const absolutePath = path.resolve(process.cwd(), relativePath);
      expect(existsSync(absolutePath), relativePath).toBe(true);
      const buffer = readFileSync(absolutePath);
      expect(buffer.subarray(0, 4).toString('ascii'), relativePath).toBe('wOF2');
      expect(buffer.length, relativePath).toBeGreaterThan(1000);
    }

    const fontLicenseFiles = readFileSync(
      path.resolve(process.cwd(), 'src/fonts/OFL-Inter.txt'),
      'utf8',
    );
    const displayLicenseFile = readFileSync(
      path.resolve(process.cwd(), 'src/fonts/OFL-DMSerifDisplay.txt'),
      'utf8',
    );
    expect(fontLicenseFiles).toMatch(/SIL OPEN FONT LICENSE|Open Font License/i);
    expect(displayLicenseFile).toMatch(/SIL OPEN FONT LICENSE|Open Font License/i);

    const manifestFiles = new Set(manifest.fonts.map((font) => font.file));
    for (const relativePath of requiredFontFiles) {
      expect(manifestFiles.has(relativePath), relativePath).toBe(true);
    }
    for (const font of manifest.fonts) {
      expect(font.family.trim().length, font.file).toBeGreaterThan(0);
      expect(font.source.trim().length, font.file).toBeGreaterThan(0);
      expect(font.license.trim().length, font.file).toBeGreaterThan(0);
      expect(existsSync(path.resolve(process.cwd(), font.file)), font.file).toBe(true);
      expect(existsSync(path.resolve(process.cwd(), font.licenseFile)), font.licenseFile).toBe(
        true,
      );
    }
    const families = new Set(manifest.fonts.map((font) => font.family));
    expect(families.has('DM Serif Display')).toBe(true);
    expect(families.has('Inter')).toBe(true);
  });
});
