import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { CategoryNavList } from '@/components/layout/CategoryNavList';
import { MobileNav } from '@/components/layout/MobileNav';
import { PageContainer } from '@/components/layout/PageContainer';
import { SkipLink } from '@/components/layout/SkipLink';

const HEX_COLOUR = /#[0-9a-f]{3,8}\b/i;
const ARBITRARY_VALUE = /\[[^\]]+\]/;

const CATEGORIES = [
  { slug: 'women', name: 'Women' },
  { slug: 'men', name: 'Men' },
  { slug: 'accessories', name: 'Accessories' },
];

describe('SkipLink', () => {
  it('is an accessible skip link targeting #main with focus-revealed token styling', () => {
    render(<SkipLink />);
    const link = screen.getByRole('link', { name: 'Skip to main content' });
    expect(link).toHaveAttribute('href', '#main');
    expect(link.className).toContain('sr-only');
    expect(link.className).toContain('z-skip-link');
    expect(link.className).not.toMatch(HEX_COLOUR);
    expect(link.className).not.toMatch(ARBITRARY_VALUE);
  });
});

describe('PageContainer', () => {
  it('applies token max width, responsive gutters, and custom classes', () => {
    const { container } = render(
      <PageContainer className="extra-class">
        <p>Page body</p>
      </PageContainer>,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveTextContent('Page body');
    expect(root.className).toContain('mx-auto');
    expect(root.className).toContain('max-w-page');
    expect(root.className).toContain('px-md');
    expect(root.className).toContain('md:px-lg');
    expect(root.className).toContain('lg:px-xl');
    expect(root.className).toContain('extra-class');
    expect(root.className).not.toMatch(HEX_COLOUR);
    expect(root.className).not.toMatch(ARBITRARY_VALUE);
  });
});

describe('Breadcrumbs', () => {
  it('renders an ordered trail with links and a plain-text current page', () => {
    const { container } = render(
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Catalogue', href: '/catalogue' },
          { label: 'Tailored Linen Shirt' },
        ]}
      />,
    );

    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    const list = within(nav).getByRole('list');
    expect(list.tagName).toBe('OL');
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(3);

    const home = within(items[0]!).getByRole('link', { name: 'Home' });
    expect(home).toHaveAttribute('href', '/');
    expect(home.className).toContain('touch-target');
    expect(home.className).toContain('min-h-11');

    const catalogue = within(items[1]!).getByRole('link', { name: 'Catalogue' });
    expect(catalogue).toHaveAttribute('href', '/catalogue');
    expect(catalogue.className).toContain('min-h-11');

    const current = within(items[2]!).getByText('Tailored Linen Shirt');
    expect(current).toHaveAttribute('aria-current', 'page');
    expect(within(items[2]!).queryByRole('link')).toBeNull();
    expect(nav.className).not.toMatch(HEX_COLOUR);
    expect(container.innerHTML).not.toMatch(ARBITRARY_VALUE);
  });
});

describe('CategoryNavList', () => {
  it('lists active categories in order as catalogue links with touch targets', () => {
    render(<CategoryNavList categories={CATEGORIES} />);
    const list = screen.getByRole('list');
    expect(list.tagName).toBe('UL');
    const links = within(list).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['Women', 'Men', 'Accessories']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/catalogue?category=women',
      '/catalogue?category=men',
      '/catalogue?category=accessories',
    ]);
    for (const link of links) {
      expect(link.className).toContain('touch-target');
      expect(link.className).toContain('min-h-11');
      expect(link.className).not.toMatch(HEX_COLOUR);
      expect(link.className).not.toMatch(ARBITRARY_VALUE);
    }
  });

  it('optionally includes an All Products link to /catalogue', () => {
    render(<CategoryNavList categories={CATEGORIES} includeAllProducts />);
    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'Women',
      'Men',
      'Accessories',
      'All Products',
    ]);
    expect(links[3]).toHaveAttribute('href', '/catalogue');
  });
});

describe('MobileNav', () => {
  it('starts closed with a 44px Menu disclosure and hidden links', () => {
    const { container } = render(<MobileNav categories={CATEGORIES} />);

    const toggle = screen.getByRole('button', { name: 'Menu' });
    expect(toggle).toHaveAttribute('type', 'button');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'mobile-nav');
    expect(toggle.className).toContain('touch-target');
    expect(toggle.className).toContain('min-h-11');
    expect(toggle.className).toContain('min-w-11');
    expect(toggle.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');

    const panel = container.querySelector('#mobile-nav');
    expect(panel).not.toBeNull();
    expect(panel).toHaveAttribute('hidden');
    expect(screen.queryByRole('link', { name: 'Women' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'All Products' })).toBeNull();
  });

  it('opens to reveal category links and closes on Escape returning focus to the toggle', async () => {
    const user = userEvent.setup();
    const { container } = render(<MobileNav categories={CATEGORIES} />);
    const toggle = screen.getByRole('button', { name: 'Menu' });
    const panel = container.querySelector('#mobile-nav') as HTMLElement;

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(panel).not.toHaveAttribute('hidden');

    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'Women',
      'Men',
      'Accessories',
      'All Products',
    ]);
    expect(links[0]).toHaveAttribute('href', '/catalogue?category=women');
    for (const link of links) {
      expect(link.className).toContain('touch-target');
      expect(link.className).toContain('min-h-11');
    }

    await user.tab();
    expect(links[0]).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(panel).toHaveAttribute('hidden');
    expect(toggle).toHaveFocus();
    expect(screen.queryByRole('link', { name: 'Women' })).toBeNull();

    expect(container.innerHTML).not.toMatch(ARBITRARY_VALUE);
    expect(toggle.className).not.toMatch(HEX_COLOUR);
  });
});
