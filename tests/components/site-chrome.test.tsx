import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';

const HEX_COLOUR = /#[0-9a-f]{3,8}\b/i;
const ARBITRARY_VALUE = /\[[^\]]+\]/;

const CATEGORIES = [
  { slug: 'women', name: 'Women' },
  { slug: 'men', name: 'Men' },
  { slug: 'accessories', name: 'Accessories' },
];

describe('SiteHeader', () => {
  it('renders the brand, desktop category navigation, search, cart link, and mobile menu', () => {
    const { container } = render(
      <SiteHeader storeName="Atelier North" categories={CATEGORIES} cartCount={2} />,
    );

    const header = screen.getByRole('banner');
    expect(header.className).toContain('bg-surface');
    expect(header.className).toContain('border-b');
    expect(header.className).not.toMatch(HEX_COLOUR);
    expect(header.className).not.toMatch(ARBITRARY_VALUE);

    const brand = within(header).getByRole('link', { name: 'Atelier North' });
    expect(brand).toHaveAttribute('href', '/');
    expect(brand.className).toContain('touch-target');
    expect(brand.className).toContain('min-h-11');

    const primaryNav = within(header).getByRole('navigation', { name: 'Primary' });
    const primaryLinks = within(primaryNav).getAllByRole('link');
    expect(primaryLinks.map((link) => link.textContent)).toEqual([
      'Women',
      'Men',
      'Accessories',
      'All Products',
    ]);
    expect(primaryLinks.map((link) => link.getAttribute('href'))).toEqual([
      '/catalogue?category=women',
      '/catalogue?category=men',
      '/catalogue?category=accessories',
      '/catalogue',
    ]);
    expect(primaryNav.className).toContain('hidden');
    expect(primaryNav.className).toContain('lg:block');
    for (const link of primaryLinks) {
      expect(link.className).toContain('touch-target');
      expect(link.className).toContain('min-h-11');
    }

    const search = within(header).getByRole('search');
    expect(search).toHaveAttribute('action', '/catalogue');
    expect(within(search).getByRole('searchbox', { name: 'Search products' })).toBeInTheDocument();
    expect(within(search).getByRole('button', { name: 'Search' })).toBeInTheDocument();

    const cart = within(header).getByRole('link', { name: 'Cart, 2 items' });
    expect(cart).toHaveAttribute('href', '/cart');
    expect(cart).toHaveTextContent('2');
    expect(cart.className).toContain('touch-target');
    expect(within(header).getAllByRole('link', { name: /^Cart, / })).toHaveLength(1);

    const menu = within(header).getByRole('button', { name: 'Menu' });
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(menu).toHaveAttribute('aria-controls', 'mobile-nav');
    expect(menu.className).toContain('touch-target');

    expect(container.querySelector('#mobile-nav')).toHaveAttribute('hidden');
    expect(container.innerHTML).not.toMatch(ARBITRARY_VALUE);
  });
});

describe('SiteFooter', () => {
  it('renders the store identity, footer navigation, and Cash on Delivery note', () => {
    const { container } = render(
      <SiteFooter storeName="Atelier North" tagline="Modern fashion, delivered." />,
    );

    const footer = screen.getByRole('contentinfo');
    expect(footer.className).toContain('border-t');
    expect(footer.className).toContain('bg-surface');
    expect(footer.textContent).toContain('Atelier North');
    expect(footer.textContent).toContain('Modern fashion, delivered.');

    const nav = within(footer).getByRole('navigation', { name: 'Footer' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['Home', 'Catalogue', 'Help & Policies']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/', '/catalogue', '/help']);
    for (const link of links) {
      expect(link.className).toContain('touch-target');
      expect(link.className).toContain('min-h-11');
      expect(link.className).not.toMatch(HEX_COLOUR);
      expect(link.className).not.toMatch(ARBITRARY_VALUE);
    }

    expect(within(footer).getByText(/Cash on Delivery/i)).toBeInTheDocument();
    expect(footer.className).not.toMatch(HEX_COLOUR);
    expect(footer.className).not.toMatch(ARBITRARY_VALUE);
    expect(container.innerHTML).not.toMatch(ARBITRARY_VALUE);
  });
});
