import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CataloguePage, { generateMetadata } from '@/app/catalogue/page';
import { closeDatabase } from '@/db/client';
import { seedDatabase } from '@/db/seed';
import { createTestDatabase, type TestDatabase } from '../setup/test-db';

const routerMock = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  prefetch: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => routerMock,
}));

const ARBITRARY_VALUE = /\[[^\]]+\]/;
const GENERIC_DESCRIPTION =
  'Browse every piece in the collection and filter by category, search by name, or sort by price.';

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

async function renderCatalogue(params: Record<string, string | string[] | undefined> = {}) {
  const element = await CataloguePage({ searchParams: Promise.resolve(params) });
  return render(element);
}

function productNames(): string[] {
  return screen
    .getAllByRole('link')
    .filter((link) => link.getAttribute('href')?.startsWith('/products/'))
    .map((link) => within(link).getByRole('heading', { level: 2 }).textContent ?? '');
}

function productLinks(): HTMLElement[] {
  return screen
    .getAllByRole('link')
    .filter((link) => link.getAttribute('href')?.startsWith('/products/'));
}

describe('catalogue page integration', () => {
  it('renders the default full catalogue with a single h1, live count, controls, and cards', async () => {
    const { container } = await renderCatalogue();

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Shop All Products');

    const summary = screen.getByText('16 products', { exact: true });
    expect(summary.closest('[aria-live="polite"]')).not.toBeNull();

    const form = screen.getByRole('form', { name: 'Filter and sort products' });
    expect(within(form).getByRole('searchbox', { name: 'Search products by name' })).toHaveValue(
      '',
    );
    expect(within(form).getByRole('combobox', { name: 'Category' })).toHaveValue('');
    expect(within(form).queryByRole('combobox', { name: 'Collection' })).toBeNull();
    expect(within(form).getByRole('combobox', { name: 'Sort by' })).toHaveValue('recommended');
    expect(within(form).getByRole('button', { name: 'Search' })).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Apply' })).toBeInTheDocument();

    const grid = screen.getByRole('list');
    expect(within(grid).getAllByRole('listitem')).toHaveLength(16);
    expect(screen.queryByRole('list', { name: 'Active filters' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Clear all' })).toBeNull();

    const links = productLinks();
    expect(links).toHaveLength(16);
    expect(links[0]).toHaveAttribute('href', '/products/tailored-linen-shirt');
    expect(within(links[0]!).getByRole('heading', { level: 2 })).toHaveTextContent(
      'Tailored Linen Shirt',
    );
    expect(within(links[0]!).getByText('Women')).toBeInTheDocument();
    expect(within(links[0]!).getByText('£24.00')).toBeInTheDocument();
    expect(links[0]!.querySelector('img')).not.toBeNull();

    const scarfLink = links.find(
      (link) => link.getAttribute('href') === '/products/heritage-knit-scarf',
    );
    expect(scarfLink).toBeDefined();
    expect(within(scarfLink!).getByText('Out of Stock')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: 'No products found' })).toBeNull();
    expect(container.innerHTML).not.toMatch(ARBITRARY_VALUE);
  });

  it('filters by category, shows its description and removable chip, and clears back to the full catalogue', async () => {
    const { container } = await renderCatalogue({ category: 'women' });

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shop All Products');
    expect(screen.getByText('5 products', { exact: true })).toBeInTheDocument();
    expect(
      screen.getByText(/Thoughtful layers, easy essentials and everyday pieces for women\./),
    ).toBeInTheDocument();
    expect(productNames()).toEqual([
      'Tailored Linen Shirt',
      'Essential Cotton Tee',
      'Relaxed-Fit Organic Cotton Overshirt with Contrast Stitching',
      'Pleated Midi Skirt',
      'Merino Wool Cardigan',
    ]);
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveValue('women');

    const chip = screen.getByRole('link', { name: 'Remove category filter: Women' });
    expect(chip).toHaveAttribute('href', '/catalogue');
    expect(chip).toHaveTextContent('Category: Women');
    expect(screen.getByRole('link', { name: 'Clear all' })).toHaveAttribute('href', '/catalogue');
    expect(container.innerHTML).not.toMatch(ARBITRARY_VALUE);
  });

  it('trims and applies literal case-insensitive search, and treats whitespace-only search as absent', async () => {
    const view = await renderCatalogue({ q: '  SHIRT  ' });

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shop All Products');
    expect(screen.getByText('3 products', { exact: true })).toBeInTheDocument();
    expect(productNames()).toEqual([
      'Tailored Linen Shirt',
      'Relaxed-Fit Organic Cotton Overshirt with Contrast Stitching',
      'Relaxed Oxford Shirt',
    ]);
    expect(screen.getByRole('searchbox', { name: 'Search products by name' })).toHaveValue('SHIRT');
    const searchChip = screen.getByRole('link', { name: 'Remove search filter: "SHIRT"' });
    expect(searchChip).toHaveAttribute('href', '/catalogue');
    expect(searchChip).toHaveTextContent('Search: "SHIRT"');

    view.unmount();
    await renderCatalogue({ q: '   ' });
    expect(screen.getByText('16 products', { exact: true })).toBeInTheDocument();
    expect(productLinks()).toHaveLength(16);
    expect(screen.getByRole('searchbox', { name: 'Search products by name' })).toHaveValue('');
    expect(screen.queryByRole('link', { name: /Remove search filter/ })).toBeNull();
  });

  it('shows a plain-language no-results state for literal special characters with a clear action', async () => {
    const { container } = await renderCatalogue({ q: '.*' });

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByText('0 products', { exact: true })).toBeInTheDocument();
    expect(productLinks()).toHaveLength(0);

    const emptyHeading = screen.getByRole('heading', { level: 2, name: 'No products found' });
    expect(emptyHeading.tagName).toBe('H2');
    expect(screen.getByText('No products match your search and filters.')).toBeInTheDocument();
    const clear = screen.getByRole('link', { name: 'Clear search and filters' });
    expect(clear).toHaveAttribute('href', '/catalogue');
    expect(clear.className).toContain('touch-target');
    expect(screen.getByRole('link', { name: 'Remove search filter: ".*"' })).toBeInTheDocument();
    expect(container.innerHTML).not.toMatch(ARBITRARY_VALUE);
  });

  it('sorts by price in both directions with an A-Z tie-break and falls back for invalid sort values', async () => {
    const view = await renderCatalogue({ sort: 'price-asc' });
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('price-asc');
    const ascending = productNames();
    expect(ascending[0]).toBe('Ribbed Wool Beanie');
    expect(ascending[ascending.length - 1]).toBe('Suede Chelsea Boots');
    expect(ascending.indexOf('Classic Crew Tee')).toBe(
      ascending.indexOf('Essential Cotton Tee') - 1,
    );
    expect(ascending.indexOf('Canvas Tote Bag')).toBeLessThan(
      ascending.indexOf('Classic Crew Tee'),
    );
    expect(screen.queryByRole('link', { name: 'Clear all' })).toBeNull();

    view.unmount();
    const descendingView = await renderCatalogue({ sort: 'price-desc' });
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('price-desc');
    const descending = productNames();
    expect(descending.slice(0, 2)).toEqual(['Suede Chelsea Boots', 'Leather Loafers']);
    expect(descending.indexOf('Tailored Linen Shirt')).toBeLessThan(
      descending.indexOf('Classic Crew Tee'),
    );
    expect(descending.indexOf('Classic Crew Tee')).toBeLessThan(
      descending.indexOf('Essential Cotton Tee'),
    );

    descendingView.unmount();
    await renderCatalogue({ sort: 'sideways' });
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('recommended');
    expect(productNames()[0]).toBe('Tailored Linen Shirt');
    expect(screen.getByText('16 products', { exact: true })).toBeInTheDocument();
  });

  it('combines category, collection, search, and sort with a collection heading and chips preserving criteria', async () => {
    await renderCatalogue({
      category: 'men',
      collection: 'weekend-edit',
      q: 'shirt',
      sort: 'price-asc',
    });

    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toHaveTextContent('Collection: Weekend Edit');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      screen.getByText(/Relaxed overshirts, soft tees and easy sneakers for slower days\./),
    ).toBeInTheDocument();

    expect(screen.getByText('1 product', { exact: true })).toBeInTheDocument();
    expect(productNames()).toEqual(['Relaxed Oxford Shirt']);
    expect(screen.getByRole('searchbox', { name: 'Search products by name' })).toHaveValue('shirt');
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveValue('men');
    expect(screen.getByRole('combobox', { name: 'Collection' })).toHaveValue('weekend-edit');
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('price-asc');

    const collectionSelect = screen.getByRole('combobox', { name: 'Collection' });
    expect(
      within(collectionSelect)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['All products', 'New Season Essentials', 'Timeless Basics', 'Weekend Edit']);

    const activeList = screen.getByRole('list', { name: 'Active filters' });
    const chips = within(activeList).getAllByRole('link');
    expect(chips.map((chip) => chip.getAttribute('aria-label'))).toEqual([
      'Remove search filter: "shirt"',
      'Remove category filter: Men',
      'Remove collection filter: Weekend Edit',
    ]);

    const afterRemovingCategory = new URLSearchParams(
      screen
        .getByRole('link', { name: 'Remove category filter: Men' })
        .getAttribute('href')!
        .split('?')[1],
    );
    expect(afterRemovingCategory.has('category')).toBe(false);
    expect(afterRemovingCategory.get('q')).toBe('shirt');
    expect(afterRemovingCategory.get('collection')).toBe('weekend-edit');
    expect(afterRemovingCategory.get('sort')).toBe('price-asc');

    const afterRemovingCollection = new URLSearchParams(
      screen
        .getByRole('link', { name: 'Remove collection filter: Weekend Edit' })
        .getAttribute('href')!
        .split('?')[1],
    );
    expect(afterRemovingCollection.has('collection')).toBe(false);
    expect(afterRemovingCollection.get('q')).toBe('shirt');
    expect(afterRemovingCollection.get('category')).toBe('men');
    expect(afterRemovingCollection.get('sort')).toBe('price-asc');

    expect(screen.getByRole('link', { name: 'Clear all' })).toHaveAttribute('href', '/catalogue');
  });

  it('keeps unknown filter values visible as removable chips with disabled selected options and zero results', async () => {
    await renderCatalogue({
      category: 'ghost-category',
      collection: 'ghost-collection',
      q: 'nothing',
      sort: 'sideways',
    });

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shop All Products');
    expect(screen.getByText('0 products', { exact: true })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'No products found' }),
    ).toBeInTheDocument();
    expect(productLinks()).toHaveLength(0);

    const categorySelect = screen.getByRole('combobox', { name: 'Category' });
    expect(categorySelect).toHaveValue('ghost-category');
    const unknownCategory = within(categorySelect).getByRole('option', {
      name: 'Unknown category',
    }) as HTMLOptionElement;
    expect(unknownCategory.disabled).toBe(true);
    expect(unknownCategory.selected).toBe(true);

    const collectionSelect = screen.getByRole('combobox', { name: 'Collection' });
    expect(collectionSelect).toHaveValue('ghost-collection');
    const unknownCollection = within(collectionSelect).getByRole('option', {
      name: 'Unknown collection',
    }) as HTMLOptionElement;
    expect(unknownCollection.disabled).toBe(true);
    expect(unknownCollection.selected).toBe(true);

    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('recommended');

    expect(
      screen.getByRole('link', { name: 'Remove category filter: Unknown category' }),
    ).toHaveTextContent('Category: Unknown category');
    expect(
      screen.getByRole('link', { name: 'Remove collection filter: Unknown collection' }),
    ).toHaveTextContent('Collection: Unknown collection');
    expect(screen.getByRole('link', { name: 'Remove search filter: "nothing"' })).toHaveTextContent(
      'Search: "nothing"',
    );
    expect(screen.getByRole('link', { name: 'Clear all' })).toHaveAttribute('href', '/catalogue');
    expect(screen.getByRole('link', { name: 'Clear search and filters' })).toHaveAttribute(
      'href',
      '/catalogue',
    );
  });

  it('shows a friendly empty-catalogue state with home link when no products exist at all', async () => {
    const emptyDb = createTestDatabase();
    closeDatabase();
    process.env.DATABASE_PATH = emptyDb.databasePath;
    try {
      const { container } = await renderCatalogue();

      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Shop All Products');
      expect(screen.getByText('0 products', { exact: true })).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { level: 2, name: 'Products coming soon' }),
      ).toBeInTheDocument();
      expect(
        screen.getByText('New pieces are on their way. Please check back soon.'),
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/');
      expect(productLinks()).toHaveLength(0);
      expect(screen.queryByRole('form', { name: 'Filter and sort products' })).toBeNull();
      expect(container.innerHTML).not.toMatch(ARBITRARY_VALUE);
    } finally {
      closeDatabase();
      emptyDb.cleanup();
      process.env.DATABASE_PATH = testDb.databasePath;
    }
  });
});

describe('catalogue metadata', () => {
  it('uses catalogue defaults, category descriptions, and collection names/descriptions', async () => {
    const defaultMetadata = await generateMetadata({
      searchParams: Promise.resolve({}),
    });
    expect(defaultMetadata).toMatchObject({
      title: 'Shop All Products',
      description: GENERIC_DESCRIPTION,
    });

    const categoryMetadata = await generateMetadata({
      searchParams: Promise.resolve({ category: 'women' }),
    });
    expect(categoryMetadata).toMatchObject({
      title: 'Shop All Products',
      description: 'Thoughtful layers, easy essentials and everyday pieces for women.',
    });

    const collectionMetadata = await generateMetadata({
      searchParams: Promise.resolve({
        collection: 'weekend-edit',
        sort: 'invalid',
        q: 'ignored-for-metadata',
      }),
    });
    expect(collectionMetadata).toMatchObject({
      title: 'Weekend Edit',
      description: 'Relaxed overshirts, soft tees and easy sneakers for slower days.',
    });

    const unknownMetadata = await generateMetadata({
      searchParams: Promise.resolve({
        category: 'ghost-category',
        collection: 'ghost-collection',
      }),
    });
    expect(unknownMetadata).toMatchObject({
      title: 'Shop All Products',
      description: GENERIC_DESCRIPTION,
    });
  });
});
