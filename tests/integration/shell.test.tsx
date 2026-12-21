import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RootLayout, { generateMetadata } from '@/app/layout';
import NotFound from '@/app/not-found';
import ErrorBoundary from '@/app/error';
import { closeDatabase } from '@/db/client';
import { getStoreSettings } from '@/db/repositories/settings';
import { seedDatabase } from '@/db/seed';
import { createTestDatabase, type TestDatabase } from '../setup/test-db';
import { createCart, createCartLine } from '../factories/cart';

const cookieState = vi.hoisted(() => ({ value: undefined as string | undefined }));
const fontMock = vi.hoisted(() => ({
  calls: [] as Array<{
    src?: unknown;
    variable?: string;
    display?: string;
  }>,
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === 'fs_cart_id' && cookieState.value !== undefined
        ? { value: cookieState.value }
        : undefined,
    set: () => {},
  }),
}));

vi.mock('next/font/local', () => ({
  default: (options: { src?: unknown; variable?: string; display?: string }) => {
    fontMock.calls.push(options);
    return { variable: options.variable ?? '', className: 'mock-font' };
  },
}));

const originalDatabasePath = process.env.DATABASE_PATH;
let testDb: TestDatabase;

beforeEach(() => {
  closeDatabase();
  cookieState.value = undefined;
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

describe('root storefront shell', () => {
  it('renders the skip link first, announcer, dynamic header cart count, main, footer, fonts, lang, and metadata', async () => {
    const variant = testDb.connection.sqlite
      .prepare(
        "SELECT v.id FROM product_variants v JOIN products p ON p.id = v.product_id WHERE p.slug = 'tailored-linen-shirt' LIMIT 1",
      )
      .get() as { id: number };
    const cart = createCart(testDb.connection);
    createCartLine(testDb.connection, cart.id, variant.id, { quantity: 2 });
    cookieState.value = cart.id;

    const element = (await RootLayout({
      children: <p>Page content</p>,
    })) as ReactElement<{ lang?: string; className?: string }>;
    expect(element.type).toBe('html');
    expect(element.props.lang).toBe('en');
    expect(element.props.className).toContain('--font-display');
    expect(element.props.className).toContain('--font-sans');

    const { container } = render(element);

    const focusables = Array.from(
      container.querySelectorAll<HTMLElement>(
        'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
      ),
    );
    expect(focusables[0]).toHaveTextContent('Skip to main content');
    expect(focusables[0]).toHaveAttribute('href', '#main');

    const liveRegion = container.querySelector(
      '[role="status"][aria-live="polite"][aria-atomic="true"]',
    );
    expect(liveRegion).not.toBeNull();
    expect(liveRegion?.className).toContain('sr-only');

    const header = screen.getByRole('banner');
    expect(within(header).getByRole('link', { name: 'Atelier North' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(within(header).getByRole('link', { name: 'Cart, 2 items' })).toHaveAttribute(
      'href',
      '/cart',
    );
    expect(within(header).getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();

    const main = screen.getByRole('main');
    expect(main).toHaveAttribute('id', 'main');
    expect(main).toHaveAttribute('tabindex', '-1');
    expect(main).toHaveTextContent('Page content');

    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent('Atelier North');
    expect(footer).toHaveTextContent(/Cash on Delivery/i);
    expect(within(footer).getByRole('link', { name: 'Help & Policies' })).toHaveAttribute(
      'href',
      '/help',
    );

    expect(fontMock.calls).toHaveLength(2);
    const serializedSources = JSON.stringify(fontMock.calls.map((call) => call.src));
    expect(serializedSources).toContain('dm-serif-display-regular.woff2');
    expect(serializedSources).toContain('inter-regular.woff2');
    expect(serializedSources).toContain('inter-semibold.woff2');
    for (const call of fontMock.calls) {
      expect(call.display).toBe('swap');
      expect(call.variable).toMatch(/^--font-/);
    }

    const settings = getStoreSettings(testDb.connection);
    const metadata = await generateMetadata();
    expect(metadata.title).toEqual({
      default: `${settings.storeName} | Modern fashion, delivered`,
      template: `%s | ${settings.storeName}`,
    });
    expect(metadata.description).toBe(settings.heroBody);
  });

  it('treats a missing or stale cart cookie as zero items in the header', async () => {
    cookieState.value = '00000000-0000-4000-8000-aaaaaaaaaaaa';
    const element = await RootLayout({ children: <p>Home</p> });
    render(element);

    const header = screen.getByRole('banner');
    expect(within(header).getByRole('link', { name: 'Cart, 0 items' })).toBeInTheDocument();
  });
});

describe('global error states', () => {
  it('renders the friendly not-found page with home and catalogue links', () => {
    const { container } = render(<NotFound />);

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Page not found');
    expect(container.textContent).toMatch(/couldn.t find that page|page you requested/i);
    expect(screen.getByRole('link', { name: /home/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /catalogue/i })).toHaveAttribute('href', '/catalogue');
    expect(container.textContent).not.toMatch(/404|error code|exception|stack/i);
  });

  it('renders a client error boundary with retry, recovery links, and no leaked internals', async () => {
    const user = userEvent.setup();
    const reset = vi.fn();
    const error = Object.assign(
      new Error('SQLITE_BUSY: database is locked at /srv/secret/store.db'),
      { digest: 'internal-digest-123' },
    );
    const { container } = render(<ErrorBoundary error={error} reset={reset} />);

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Something went wrong');
    expect(container.textContent).toContain(
      'Your cart is safe. Please try again or go back to the catalogue.',
    );

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(reset).toHaveBeenCalledTimes(1);

    expect(screen.getByRole('link', { name: /catalogue/i })).toHaveAttribute('href', '/catalogue');
    expect(screen.getByRole('link', { name: /home/i })).toHaveAttribute('href', '/');

    expect(container.innerHTML).not.toMatch(/SQLITE|database is locked|secret|digest|stack/i);
  });
});
