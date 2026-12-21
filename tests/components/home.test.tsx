import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CategoryCards } from '@/components/home/CategoryCards';
import { Hero } from '@/components/home/Hero';

const HEX_COLOUR = /#[0-9a-f]{3,8}\b/i;
const ARBITRARY_VALUE = /\[[^\]]+\]/;

const HERO = {
  eyebrow: 'New season edit',
  headline: 'Quiet pieces, made for every day.',
  body: 'Discover natural fibres, thoughtful cuts and timeless colour in our new-season edit of shirts, knits and everyday shoes.',
  imagePath: '/images/hero/hero.webp',
  imageAlt:
    'An editorial arrangement of a terracotta overshirt and navy trousers in warm neutral tones',
  ctaLabel: 'Shop the collection',
  ctaHref: '/catalogue?collection=new-season-essentials',
};

const CATEGORIES = [
  { slug: 'women', name: 'Women' },
  { slug: 'men', name: 'Men' },
  { slug: 'accessories', name: 'Accessories' },
  { slug: 'footwear', name: 'Footwear' },
];

describe('Hero', () => {
  it('renders the eyebrow, single h1, body, priority image, primary CTA, and secondary catalogue link', () => {
    const { container } = render(<Hero {...HERO} />);

    const region = screen.getByRole('region', { name: HERO.headline });
    expect(region.tagName).toBe('SECTION');
    expect(region).toHaveAttribute('aria-labelledby', 'hero-heading');
    expect(region.className).toContain('grid');
    expect(region.className).toContain('grid-cols-1');
    expect(region.className).toContain('lg:grid-cols-2');
    expect(region.className).not.toMatch(HEX_COLOUR);
    expect(region.className).not.toMatch(ARBITRARY_VALUE);

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    const heading = headings[0]!;
    expect(heading).toHaveAttribute('id', 'hero-heading');
    expect(heading).toHaveTextContent(HERO.headline);
    expect(heading.className).toContain('font-display');
    expect(heading.className).toContain('text-4xl');

    expect(within(region).getByText(HERO.eyebrow)).toBeInTheDocument();
    expect(within(region).getByText(HERO.body)).toBeInTheDocument();

    const image = within(region).getByRole('img', { name: HERO.imageAlt });
    expect(image).toHaveAttribute('fetchpriority', 'high');
    expect(image.getAttribute('sizes')).toMatch(/min-width/);
    expect(image.parentElement?.className).toContain('aspect-4/5');
    expect(image.parentElement?.className).toContain('bg-surface-muted');
    expect(image.className).toContain('object-cover');

    const primary = within(region).getByRole('link', { name: HERO.ctaLabel });
    expect(primary).toHaveAttribute('href', HERO.ctaHref);
    expect(primary.className).toContain('touch-target');
    expect(primary.className).toContain('bg-brand');
    expect(primary.className).not.toMatch(HEX_COLOUR);
    expect(primary.className).not.toMatch(ARBITRARY_VALUE);

    const secondary = within(region).getByRole('link', { name: 'Browse All Products' });
    expect(secondary).toHaveAttribute('href', '/catalogue');
    expect(secondary.className).toContain('touch-target');
    expect(secondary.className).not.toMatch(HEX_COLOUR);
    expect(secondary.className).not.toMatch(ARBITRARY_VALUE);

    expect(container.innerHTML).not.toMatch(ARBITRARY_VALUE);
  });

  it('omits the eyebrow when absent and defaults the primary CTA to the catalogue', () => {
    const { rerender } = render(<Hero {...HERO} eyebrow={null} ctaHref={undefined} />);

    expect(screen.queryByText(HERO.eyebrow)).toBeNull();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('link', { name: HERO.ctaLabel })).toHaveAttribute('href', '/catalogue');
    expect(screen.getByRole('link', { name: 'Browse All Products' })).toHaveAttribute(
      'href',
      '/catalogue',
    );

    rerender(<Hero {...HERO} eyebrow="   " />);
    expect(screen.queryByText(HERO.eyebrow)).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: HERO.headline })).toBeInTheDocument();
  });
});

describe('CategoryCards', () => {
  it('renders an ordered token grid of active-category link cards with 44 px targets', () => {
    const { container } = render(<CategoryCards categories={CATEGORIES} />);

    const region = screen.getByRole('region', { name: 'Shop by Category' });
    expect(region).toHaveAttribute('aria-labelledby', 'categories-heading');

    const heading = within(region).getByRole('heading', {
      level: 2,
      name: 'Shop by Category',
    });
    expect(heading).toHaveAttribute('id', 'categories-heading');

    const list = within(region).getByRole('list');
    expect(list.tagName).toBe('UL');
    expect(list.className).toContain('grid');
    expect(list.className).toContain('grid-cols-1');
    expect(list.className).toContain('xs:grid-cols-2');
    expect(list.className).toContain('lg:grid-cols-4');
    expect(list.className).not.toMatch(HEX_COLOUR);
    expect(list.className).not.toMatch(ARBITRARY_VALUE);

    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(CATEGORIES.length);

    const links = within(list).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'Women',
      'Men',
      'Accessories',
      'Footwear',
    ]);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/catalogue?category=women',
      '/catalogue?category=men',
      '/catalogue?category=accessories',
      '/catalogue?category=footwear',
    ]);

    for (const link of links) {
      expect(link.className).toContain('touch-target');
      expect(link.className).toContain('min-h-11');
      expect(link.className).not.toMatch(HEX_COLOUR);
      expect(link.className).not.toMatch(ARBITRARY_VALUE);
      expect(within(link).getByRole('heading', { level: 3 })).toBeInTheDocument();
    }

    expect(within(region).getAllByRole('heading', { level: 3 })).toHaveLength(4);
    expect(container.innerHTML).not.toMatch(ARBITRARY_VALUE);
  });

  it('encodes category slugs and renders nothing when there are no active categories', () => {
    const { container, rerender } = render(
      <CategoryCards categories={[{ slug: 'home & living', name: 'Home & Living' }]} />,
    );

    expect(screen.getByRole('link', { name: 'Home & Living' })).toHaveAttribute(
      'href',
      '/catalogue?category=home%20%26%20living',
    );

    rerender(<CategoryCards categories={[]} />);
    expect(container.firstChild).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Shop by Category' })).toBeNull();
  });
});
