import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProductSummary } from '@/db/repositories/catalogue';
import type { CatalogueCriteria } from '@/features/catalogue/filter';

const routerMock = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => routerMock,
}));

import { ActiveFilterChips } from '@/components/catalogue/ActiveFilterChips';
import { CatalogueControls } from '@/components/catalogue/CatalogueControls';
import { ProductCard } from '@/components/catalogue/ProductCard';
import { ProductGrid } from '@/components/catalogue/ProductGrid';

const HEX_COLOUR = /#[0-9a-f]{3,8}\b/i;
const ARBITRARY_VALUE = /\[[^\]]+\]/;

const SHIRT: ProductSummary = {
  id: 1,
  slug: 'tailored-linen-shirt',
  name: 'Tailored Linen Shirt',
  description: 'A breathable linen shirt.',
  priceMinor: 2400,
  categoryId: 1,
  categoryName: 'Women',
  categorySlug: 'women',
  isFeatured: true,
  displayOrder: 1,
  image: {
    path: '/images/products/tailored-linen-shirt.webp',
    altText: 'Ecru tailored linen shirt shown from the front',
    width: 800,
    height: 1000,
  },
  inStock: true,
  totalStock: 12,
};

const OUT_OF_STOCK: ProductSummary = {
  ...SHIRT,
  id: 2,
  slug: 'heritage-knit-scarf',
  name: 'Heritage Knit Scarf',
  priceMinor: 1200,
  categoryId: 3,
  categoryName: 'Accessories',
  categorySlug: 'accessories',
  displayOrder: 5,
  image: {
    path: '/images/products/heritage-knit-scarf.webp',
    altText: 'Charcoal knitted scarf folded on a neutral surface',
    width: 800,
    height: 1000,
  },
  isFeatured: false,
  inStock: false,
  totalStock: 0,
};

const LONG_NAME_PRODUCT: ProductSummary = {
  ...SHIRT,
  id: 3,
  slug: 'relaxed-fit-organic-cotton-overshirt',
  name: 'Relaxed-Fit Organic Cotton Overshirt With A Very Long UnbrokenNameThatMustWrapGracefullyOnNarrowScreens',
  displayOrder: 6,
  image: null,
};

const CATEGORIES = [
  { slug: 'women', name: 'Women' },
  { slug: 'men', name: 'Men' },
  { slug: 'accessories', name: 'Accessories' },
];

const COLLECTIONS = [
  { slug: 'new-season-essentials', name: 'New Season Essentials' },
  { slug: 'weekend-edit', name: 'Weekend Edit' },
];

const DEFAULT_CRITERIA: CatalogueCriteria = {
  q: '',
  category: '',
  collection: '',
  sort: 'recommended',
};

beforeEach(() => {
  routerMock.push.mockClear();
});

describe('ProductCard', () => {
  it('renders a whole-card link with a fixed 4:5 image, alt text, category, price, and heading', () => {
    const { container } = render(<ProductCard product={SHIRT} headingLevel="h2" />);

    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/products/tailored-linen-shirt');
    expect(link.className).toContain('focus-visible:outline-focus');
    expect(link.className).toContain('rounded-md');
    expect(link.className).not.toMatch(HEX_COLOUR);
    expect(link.className).not.toMatch(ARBITRARY_VALUE);

    const image = container.querySelector('img');
    expect(image).not.toBeNull();
    expect(image).toHaveAttribute('alt', SHIRT.image!.altText);
    const imageFrame = image?.parentElement;
    expect(imageFrame?.className).toContain('aspect-4/5');
    expect(imageFrame?.className).toContain('bg-surface-muted');

    const heading = screen.getByRole('heading', {
      level: 2,
      name: 'Tailored Linen Shirt',
    });
    expect(heading.tagName).toBe('H2');
    expect(link.contains(heading)).toBe(true);
    expect(heading.className).toContain('font-display');

    expect(within(link).getByText('Women')).toBeInTheDocument();
    expect(within(link).getByText('£24.00')).toBeInTheDocument();
    expect(within(link).queryByText('Out of Stock')).toBeNull();
    expect(within(link).queryAllByRole('button')).toHaveLength(0);
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(link.querySelectorAll('a')).toHaveLength(0);

    expect(container.innerHTML).not.toMatch(ARBITRARY_VALUE);
  });

  it('marks out-of-stock products with a text and icon badge while keeping them linked', () => {
    render(<ProductCard product={OUT_OF_STOCK} />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/products/heritage-knit-scarf');
    expect(within(link).getByText('Out of Stock')).toBeInTheDocument();
    expect(link.querySelector('svg')).not.toBeNull();
  });

  it('renders an alt-friendly neutral fallback panel when a product has no image', () => {
    const { container } = render(<ProductCard product={LONG_NAME_PRODUCT} headingLevel="h3" />);
    expect(container.querySelector('img')).toBeNull();
    const fallback = screen.getByText(/image unavailable/i);
    expect(fallback.parentElement?.className).toContain('aspect-4/5');
    expect(fallback.parentElement?.className).toContain('bg-surface-muted');

    const heading = screen.getByRole('heading', { level: 3 });
    expect(heading).toHaveTextContent(LONG_NAME_PRODUCT.name);
    expect(heading.className).toContain('wrap-anywhere');
  });
});

describe('ProductGrid', () => {
  it('renders a responsive token-only list of cards with forwarded heading levels', () => {
    const { container } = render(
      <ProductGrid products={[SHIRT, OUT_OF_STOCK, LONG_NAME_PRODUCT]} headingLevel="h2" />,
    );

    const list = screen.getByRole('list');
    expect(list.tagName).toBe('UL');
    expect(list.className).toContain('grid-cols-1');
    expect(list.className).toContain('xs:grid-cols-2');
    expect(list.className).toContain('md:grid-cols-3');
    expect(list.className).toContain('lg:grid-cols-4');
    expect(list.className).toContain('gap-md');
    expect(list.className).toContain('md:gap-lg');
    expect(list.className).not.toMatch(HEX_COLOUR);
    expect(list.className).not.toMatch(ARBITRARY_VALUE);

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(3);
    for (const item of items) {
      expect(item.className).toContain('min-w-0');
    }
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(3);
    expect(screen.getAllByRole('link')).toHaveLength(3);
    expect(screen.getByRole('link', { name: /Heritage Knit Scarf/ })).toHaveAttribute(
      'href',
      '/products/heritage-knit-scarf',
    );
    expect(container.innerHTML).not.toMatch(ARBITRARY_VALUE);
  });
});

describe('ActiveFilterChips', () => {
  it('renders removable search, category, and collection chips plus Clear all', () => {
    const { container } = render(
      <ActiveFilterChips
        criteria={{
          q: 'linen shirt',
          category: 'women',
          collection: 'weekend-edit',
          sort: 'price-asc',
        }}
        categories={CATEGORIES}
        collections={COLLECTIONS}
      />,
    );

    const searchChip = screen.getByRole('link', {
      name: 'Remove search filter: "linen shirt"',
    });
    expect(searchChip).toHaveTextContent('Search: "linen shirt"');
    const searchParams = new URLSearchParams(searchChip.getAttribute('href')!.split('?')[1]);
    expect(searchParams.has('q')).toBe(false);
    expect(searchParams.get('category')).toBe('women');
    expect(searchParams.get('collection')).toBe('weekend-edit');
    expect(searchParams.get('sort')).toBe('price-asc');

    const categoryChip = screen.getByRole('link', {
      name: 'Remove category filter: Women',
    });
    expect(categoryChip).toHaveTextContent('Category: Women');
    const categoryParams = new URLSearchParams(categoryChip.getAttribute('href')!.split('?')[1]);
    expect(categoryParams.has('category')).toBe(false);
    expect(categoryParams.get('q')).toBe('linen shirt');
    expect(categoryParams.get('collection')).toBe('weekend-edit');
    expect(categoryParams.get('sort')).toBe('price-asc');

    const collectionChip = screen.getByRole('link', {
      name: 'Remove collection filter: Weekend Edit',
    });
    expect(collectionChip).toHaveTextContent('Collection: Weekend Edit');
    const collectionParams = new URLSearchParams(
      collectionChip.getAttribute('href')!.split('?')[1],
    );
    expect(collectionParams.has('collection')).toBe(false);
    expect(collectionParams.get('q')).toBe('linen shirt');
    expect(collectionParams.get('category')).toBe('women');
    expect(collectionParams.get('sort')).toBe('price-asc');

    const clearAll = screen.getByRole('link', { name: 'Clear all' });
    expect(clearAll).toHaveAttribute('href', '/catalogue');

    for (const link of [searchChip, categoryChip, collectionChip, clearAll]) {
      expect(link.className).toContain('touch-target');
      expect(link.className).toContain('min-h-11');
      expect(link.className).not.toMatch(HEX_COLOUR);
      expect(link.className).not.toMatch(ARBITRARY_VALUE);
    }
    expect(container.querySelectorAll('svg').length).toBeGreaterThanOrEqual(3);
  });

  it('shows unknown criteria plainly and renders nothing without active filters', () => {
    const { container, rerender } = render(
      <ActiveFilterChips
        criteria={{
          q: '',
          category: 'ghost-category',
          collection: 'ghost-collection',
          sort: 'recommended',
        }}
        categories={CATEGORIES}
        collections={COLLECTIONS}
      />,
    );
    expect(
      screen.getByRole('link', { name: 'Remove category filter: Unknown category' }),
    ).toHaveTextContent('Category: Unknown category');
    expect(
      screen.getByRole('link', { name: 'Remove collection filter: Unknown collection' }),
    ).toHaveTextContent('Collection: Unknown collection');

    rerender(
      <ActiveFilterChips
        criteria={{ ...DEFAULT_CRITERIA, sort: 'price-desc' }}
        categories={CATEGORIES}
        collections={COLLECTIONS}
      />,
    );
    expect(container.firstChild).toBeNull();
  });
});

describe('CatalogueControls', () => {
  it('renders a labelled GET filter/sort form with Apply fallback and all option groups', () => {
    const { container } = render(
      <CatalogueControls
        criteria={DEFAULT_CRITERIA}
        categories={CATEGORIES}
        collections={COLLECTIONS}
        showCollection={false}
      />,
    );

    const form = screen.getByRole('form', { name: 'Filter and sort products' });
    expect(form).toHaveAttribute('method', 'get');
    expect(form).toHaveAttribute('action', '/catalogue');
    expect(form.className).not.toMatch(HEX_COLOUR);
    expect(form.className).not.toMatch(ARBITRARY_VALUE);

    const search = screen.getByRole('searchbox', { name: 'Search products by name' });
    expect(search).toHaveAttribute('type', 'search');
    expect(search).toHaveAttribute('name', 'q');
    expect(search).toHaveValue('');

    const category = screen.getByRole('combobox', { name: 'Category' });
    expect(category).toHaveAttribute('name', 'category');
    expect(category).toHaveValue('');
    expect(
      within(category)
        .getAllByRole('option')
        .map((option) => [option.textContent, (option as HTMLOptionElement).value]),
    ).toEqual([
      ['All categories', ''],
      ['Women', 'women'],
      ['Men', 'men'],
      ['Accessories', 'accessories'],
    ]);

    expect(screen.queryByRole('combobox', { name: 'Collection' })).toBeNull();

    const sort = screen.getByRole('combobox', { name: 'Sort by' });
    expect(sort).toHaveAttribute('name', 'sort');
    expect(sort).toHaveValue('recommended');
    expect(
      within(sort)
        .getAllByRole('option')
        .map((option) => [option.textContent, (option as HTMLOptionElement).value]),
    ).toEqual([
      ['Recommended', 'recommended'],
      ['Price: Low to High', 'price-asc'],
      ['Price: High to Low', 'price-desc'],
    ]);

    const searchButton = screen.getByRole('button', { name: 'Search' });
    const applyButton = screen.getByRole('button', { name: 'Apply' });
    expect(searchButton).toHaveAttribute('type', 'submit');
    expect(applyButton).toHaveAttribute('type', 'submit');
    expect(searchButton.className).toContain('touch-target');
    expect(applyButton.className).toContain('touch-target');

    const pending = container.querySelector('[aria-live="polite"]');
    expect(pending).not.toBeNull();
    expect(pending?.textContent).toBe('');
    expect(container.innerHTML).not.toMatch(ARBITRARY_VALUE);
  });

  it('reflects active criteria, including unknown values, and shows the collection select when active', () => {
    const { rerender } = render(
      <CatalogueControls
        criteria={{
          q: '  linen ',
          category: 'women',
          collection: 'weekend-edit',
          sort: 'price-asc',
        }}
        categories={CATEGORIES}
        collections={COLLECTIONS}
        showCollection={false}
      />,
    );

    expect(screen.getByRole('searchbox', { name: 'Search products by name' })).toHaveValue('linen');
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveValue('women');
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('price-asc');
    const collection = screen.getByRole('combobox', { name: 'Collection' });
    expect(collection).toHaveValue('weekend-edit');
    expect(
      within(collection)
        .getAllByRole('option')
        .map((option) => [option.textContent, (option as HTMLOptionElement).value]),
    ).toEqual([
      ['All products', ''],
      ['New Season Essentials', 'new-season-essentials'],
      ['Weekend Edit', 'weekend-edit'],
    ]);

    rerender(
      <CatalogueControls
        criteria={{
          q: '',
          category: 'ghost',
          collection: 'missing-collection',
          sort: 'recommended',
        }}
        categories={CATEGORIES}
        collections={COLLECTIONS}
        showCollection={false}
      />,
    );
    const category = screen.getByRole('combobox', { name: 'Category' });
    expect(category).toHaveValue('ghost');
    const unknownCategory = within(category).getByRole('option', {
      name: 'Unknown category',
    }) as HTMLOptionElement;
    expect(unknownCategory.selected).toBe(true);
    expect(unknownCategory.disabled).toBe(true);

    const unknownCollection = screen.getByRole('combobox', { name: 'Collection' });
    expect(unknownCollection).toHaveValue('missing-collection');
    const unknownOption = within(unknownCollection).getByRole('option', {
      name: 'Unknown collection',
    }) as HTMLOptionElement;
    expect(unknownOption.selected).toBe(true);
    expect(unknownOption.disabled).toBe(true);
  });

  it('auto-submits select changes immediately, preserving the other criteria, and shows pending status', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <CatalogueControls
        criteria={{
          q: 'shirt',
          category: '',
          collection: 'weekend-edit',
          sort: 'price-asc',
        }}
        categories={CATEGORIES}
        collections={COLLECTIONS}
        showCollection
      />,
    );

    await user.selectOptions(screen.getByRole('combobox', { name: 'Category' }), 'men');
    expect(routerMock.push).toHaveBeenCalledTimes(1);
    const pushed = new URL(routerMock.push.mock.calls[0]![0] as string, 'http://localhost');
    expect(pushed.pathname).toBe('/catalogue');
    expect(pushed.searchParams.get('q')).toBe('shirt');
    expect(pushed.searchParams.get('category')).toBe('men');
    expect(pushed.searchParams.get('collection')).toBe('weekend-edit');
    expect(pushed.searchParams.get('sort')).toBe('price-asc');
    expect(screen.getByRole('status')).toHaveTextContent('Updating products…');

    rerender(
      <CatalogueControls
        criteria={{
          q: 'shirt',
          category: 'men',
          collection: 'weekend-edit',
          sort: 'price-asc',
        }}
        categories={CATEGORIES}
        collections={COLLECTIONS}
        showCollection
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('debounces search changes before navigating and submits immediately with Apply', () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(
        <CatalogueControls
          criteria={DEFAULT_CRITERIA}
          categories={CATEGORIES}
          collections={COLLECTIONS}
          showCollection={false}
        />,
      );

      const search = screen.getByRole('searchbox', { name: 'Search products by name' });
      fireEvent.change(search, { target: { value: '  red & blue ' } });
      expect(routerMock.push).not.toHaveBeenCalled();
      expect(screen.getByRole('status')).toHaveTextContent('Updating products…');

      act(() => {
        vi.advanceTimersByTime(399);
      });
      expect(routerMock.push).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(routerMock.push).toHaveBeenCalledTimes(1);
      expect(routerMock.push.mock.calls[0]![0]).toBe('/catalogue?q=red+%26+blue');

      rerender(
        <CatalogueControls
          criteria={{ ...DEFAULT_CRITERIA, q: 'red & blue' }}
          categories={CATEGORIES}
          collections={COLLECTIONS}
          showCollection={false}
        />,
      );
      expect(screen.getByRole('status')).toHaveTextContent('');

      routerMock.push.mockClear();
      fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
      expect(routerMock.push).toHaveBeenCalledTimes(1);
      expect(routerMock.push.mock.calls[0]![0]).toBe('/catalogue?q=red+%26+blue');

      fireEvent.click(screen.getByRole('button', { name: 'Search' }));
      expect(routerMock.push).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
