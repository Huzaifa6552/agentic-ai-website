import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import HomePage, { generateMetadata } from '@/app/page';
import { closeDatabase } from '@/db/client';
import { seedDatabase } from '@/db/seed';
import { createCollection, createCollectionProduct, createProduct } from '../factories/catalogue';
import { createTestDatabase, type TestDatabase } from '../setup/test-db';

const ARBITRARY_VALUE = /\[[^\]]+\]/;
const HERO_ALT =
  'An editorial arrangement of a terracotta overshirt and navy trousers in warm neutral tones';
const HERO_BODY =
  'Discover natural fibres, thoughtful cuts and timeless colour in our new-season edit of shirts, knits and everyday shoes.';

const FEATURED_PRODUCT_SLUGS = [
  'tailored-linen-shirt',
  'essential-cotton-tee',
  'relaxed-fit-organic-cotton-overshirt',
  'relaxed-oxford-shirt',
  'quilted-field-jacket',
  'leather-loafers',
];

const originalDatabasePath = process.env.DATABASE_PATH;
let testDb: TestDatabase;

beforeEach(() => {
  closeDatabase();
  testDb = createTestDatabase();
  seedDatabase(testDb.connection);
  process.env.DATABASE_PATH = testDb.databasePath;
});

afterEach(() => {
  closeDatabase();
  if (originalDatabasePath === undefined) {
    delete process.env.DATABASE_PATH;
  } else {
    process.env.DATABASE_PATH = originalDatabasePath;
  }
  testDb.cleanup();
});

async function renderHome() {
  const element = await HomePage();
  return render(element);
}

function productLinksIn(region: HTMLElement): HTMLElement[] {
  return within(region)
    .getAllByRole('link')
    .filter((link) => link.getAttribute('href')?.startsWith('/products/'));
}

describe('homepage integration', () => {
  it('composes the seeded hero, category cards, featured products, and latest collections in order', async () => {
    const { container } = await renderHome();

    const h1s = screen.getAllByRole('heading', { level: 1 });
    expect(h1s).toHaveLength(1);
    const h1 = h1s[0]!;
    expect(h1).toHaveAttribute('id', 'hero-heading');
    expect(h1).toHaveTextContent('Quiet pieces, made for every day.');

    const hero = screen.getByRole('region', { name: 'Quiet pieces, made for every day.' });
    expect(within(hero).getByText('New season edit')).toBeInTheDocument();
    expect(within(hero).getByText(HERO_BODY)).toBeInTheDocument();
    const heroImage = within(hero).getByRole('img', { name: HERO_ALT });
    expect(heroImage).toHaveAttribute('fetchpriority', 'high');
    expect(within(hero).getByRole('link', { name: 'Shop the collection' })).toHaveAttribute(
      'href',
      '/catalogue',
    );
    expect(within(hero).getByRole('link', { name: 'Browse All Products' })).toHaveAttribute(
      'href',
      '/catalogue',
    );

    const categories = screen.getByRole('region', { name: 'Shop by Category' });
    const categoryLinks = within(categories).getAllByRole('link');
    expect(categoryLinks.map((link) => link.textContent)).toEqual([
      'Women',
      'Men',
      'Accessories',
      'Footwear',
    ]);
    expect(categoryLinks.map((link) => link.getAttribute('href'))).toEqual([
      '/catalogue?category=women',
      '/catalogue?category=men',
      '/catalogue?category=accessories',
      '/catalogue?category=footwear',
    ]);

    const featured = screen.getByRole('region', { name: 'Featured Products' });
    const featuredLinks = productLinksIn(featured);
    expect(featuredLinks.map((link) => link.getAttribute('href'))).toEqual(
      FEATURED_PRODUCT_SLUGS.map((slug) => `/products/${slug}`),
    );
    expect(
      featuredLinks.map(
        (link) => within(link).getByRole('heading', { level: 3 }).textContent ?? '',
      ),
    ).toEqual([
      'Tailored Linen Shirt',
      'Essential Cotton Tee',
      'Relaxed-Fit Organic Cotton Overshirt with Contrast Stitching',
      'Relaxed Oxford Shirt',
      'Quilted Field Jacket',
      'Leather Loafers',
    ]);
    const firstFeatured = featuredLinks[0]!;
    expect(within(firstFeatured).getByText('Women')).toBeInTheDocument();
    expect(within(firstFeatured).getByText('£24.00')).toBeInTheDocument();
    expect(firstFeatured.querySelector('img')).not.toBeNull();

    const featuredGrid = within(featured).getByRole('list');
    const viewAll = within(featured).getByRole('link', { name: 'View All Products' });
    expect(viewAll).toHaveAttribute('href', '/catalogue');
    expect(viewAll.className).toContain('touch-target');
    expect(
      featuredGrid.compareDocumentPosition(viewAll) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    const latest = screen.getByRole('region', { name: 'Latest Collections' });
    const collectionLinks = within(latest).getAllByRole('link');
    expect(collectionLinks.map((link) => link.getAttribute('href'))).toEqual([
      '/catalogue?collection=new-season-essentials',
      '/catalogue?collection=weekend-edit',
      '/catalogue?collection=timeless-basics',
    ]);
    expect(
      collectionLinks.map(
        (link) => within(link).getByRole('heading', { level: 3 }).textContent ?? '',
      ),
    ).toEqual(['New Season Essentials', 'Weekend Edit', 'Timeless Basics']);
    const firstCollection = collectionLinks[0]!;
    expect(
      within(firstCollection).getByRole('img', {
        name: 'A linen shirt, navy trousers and a camel cardigan arranged together.',
      }),
    ).toBeInTheDocument();
    expect(firstCollection.querySelector('img')).not.toBeNull();

    expect(
      screen.getAllByRole('heading').map((heading) => `${heading.tagName}:${heading.textContent}`),
    ).toEqual([
      'H1:Quiet pieces, made for every day.',
      'H2:Shop by Category',
      'H3:Women',
      'H3:Men',
      'H3:Accessories',
      'H3:Footwear',
      'H2:Featured Products',
      'H3:Tailored Linen Shirt',
      'H3:Essential Cotton Tee',
      'H3:Relaxed-Fit Organic Cotton Overshirt with Contrast Stitching',
      'H3:Relaxed Oxford Shirt',
      'H3:Quilted Field Jacket',
      'H3:Leather Loafers',
      'H2:Latest Collections',
      'H3:New Season Essentials',
      'H3:Weekend Edit',
      'H3:Timeless Basics',
    ]);

    const sections = container.querySelectorAll('section');
    expect(Array.from(sections).map((section) => section.getAttribute('aria-labelledby'))).toEqual([
      'hero-heading',
      'categories-heading',
      'featured-heading',
      'collections-heading',
    ]);
    expect(container.innerHTML).not.toMatch(ARBITRARY_VALUE);
  });

  it('hides the featured section when no products are featured', async () => {
    testDb.connection.sqlite.prepare('UPDATE products SET is_featured = 0').run();

    const { container } = await renderHome();

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.queryByRole('region', { name: 'Featured Products' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Featured Products' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'View All Products' })).toBeNull();
    expect(container.querySelector('a[href^="/products/"]')).toBeNull();

    expect(screen.getByRole('heading', { level: 2, name: 'Shop by Category' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Latest Collections' }),
    ).toBeInTheDocument();
  });

  it('hides the latest collections section when no active collections exist', async () => {
    testDb.connection.sqlite.prepare('DELETE FROM collection_products').run();

    const first = await renderHome();
    expect(screen.queryByRole('region', { name: 'Latest Collections' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Latest Collections' })).toBeNull();
    expect(screen.queryByRole('link', { name: /New Season Essentials/ })).toBeNull();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Featured Products' }),
    ).toBeInTheDocument();
    first.unmount();

    testDb.connection.sqlite.prepare('DELETE FROM collections').run();
    await renderHome();
    expect(screen.queryByRole('region', { name: 'Latest Collections' })).toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('hides every product-dependent section while keeping the hero and catalogue links usable in an empty catalogue', async () => {
    testDb.connection.sqlite.exec(`
      DELETE FROM collection_products;
      DELETE FROM product_variants;
      DELETE FROM product_images;
      DELETE FROM products;
    `);

    const { container } = await renderHome();

    const hero = screen.getByRole('region', { name: 'Quiet pieces, made for every day.' });
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(within(hero).getByText(HERO_BODY)).toBeInTheDocument();
    expect(within(hero).getByRole('img', { name: HERO_ALT })).toBeInTheDocument();
    expect(within(hero).getByRole('link', { name: 'Shop the collection' })).toHaveAttribute(
      'href',
      '/catalogue',
    );
    expect(within(hero).getByRole('link', { name: 'Browse All Products' })).toHaveAttribute(
      'href',
      '/catalogue',
    );

    expect(screen.queryByRole('heading', { level: 2, name: 'Shop by Category' })).toBeNull();
    expect(screen.queryByRole('heading', { level: 2, name: 'Featured Products' })).toBeNull();
    expect(screen.queryByRole('heading', { level: 2, name: 'Latest Collections' })).toBeNull();
    expect(container.querySelector('a[href^="/products/"]')).toBeNull();
    expect(screen.queryAllByRole('heading', { level: 2 })).toHaveLength(0);
  });

  it('caps featured products at eight and latest collections at the three newest active records', async () => {
    const category = testDb.connection.sqlite
      .prepare("SELECT id FROM categories WHERE slug = 'women'")
      .get() as { id: number };
    const product = testDb.connection.sqlite
      .prepare("SELECT id FROM products WHERE slug = 'tailored-linen-shirt'")
      .get() as { id: number };

    for (let index = 0; index < 4; index += 1) {
      createProduct(testDb.connection, {
        slug: `extra-featured-${index}`,
        name: `Extra Featured ${index}`,
        categoryId: category.id,
        isFeatured: true,
        displayOrder: 100 + index,
      });
    }

    const earlierNewCollection = createCollection(testDb.connection, {
      slug: 'early-december-edit',
      name: 'Early December Edit',
      createdAt: '2026-12-10T09:00:00.000Z',
    });
    const newestCollection = createCollection(testDb.connection, {
      slug: 'mid-december-edit',
      name: 'Mid December Edit',
      createdAt: '2026-12-11T09:00:00.000Z',
    });
    createCollectionProduct(testDb.connection, earlierNewCollection.id, product.id, 0);
    createCollectionProduct(testDb.connection, newestCollection.id, product.id, 0);

    await renderHome();

    const featured = screen.getByRole('region', { name: 'Featured Products' });
    const featuredLinks = productLinksIn(featured);
    expect(featuredLinks).toHaveLength(8);
    expect(featuredLinks.map((link) => link.getAttribute('href'))).toEqual([
      ...FEATURED_PRODUCT_SLUGS.map((slug) => `/products/${slug}`),
      '/products/extra-featured-0',
      '/products/extra-featured-1',
    ]);

    const latest = screen.getByRole('region', { name: 'Latest Collections' });
    expect(
      within(latest)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual([
      '/catalogue?collection=mid-december-edit',
      '/catalogue?collection=early-december-edit',
      '/catalogue?collection=new-season-essentials',
    ]);
  });
});

describe('homepage metadata', () => {
  it('builds the homepage title and description from store settings', async () => {
    const metadata = await generateMetadata();

    expect(metadata.title).toEqual({
      absolute: 'Atelier North | Modern fashion, delivered',
    });
    expect(metadata.description).toBe(HERO_BODY);
  });

  it('reflects edited store settings on the next render, including an absent eyebrow', async () => {
    testDb.connection.sqlite
      .prepare(
        `UPDATE store_settings
         SET store_name = ?, hero_eyebrow = NULL, hero_headline = ?, hero_body = ?
         WHERE id = 1`,
      )
      .run('North Atelier', 'New headline from settings', 'New supporting copy from settings.');

    const metadata = await generateMetadata();
    expect(metadata.title).toEqual({
      absolute: 'North Atelier | Modern fashion, delivered',
    });
    expect(metadata.description).toBe('New supporting copy from settings.');

    await renderHome();
    expect(screen.queryByText('New season edit')).toBeNull();
    expect(
      screen.getByRole('heading', { level: 1, name: 'New headline from settings' }),
    ).toBeInTheDocument();
    expect(screen.getByText('New supporting copy from settings.')).toBeInTheDocument();
  });
});
