import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CartLink } from '@/components/layout/CartLink';
import { SearchForm } from '@/components/layout/SearchForm';

const HEX_COLOUR = /#[0-9a-f]{3,8}\b/i;
const ARBITRARY_VALUE = /\[[^\]]+\]/;

describe('SearchForm', () => {
  it('renders a labelled GET search form to /catalogue', () => {
    const { container } = render(<SearchForm />);

    const form = screen.getByRole('search');
    expect(form).toHaveAttribute('method', 'get');
    expect(form).toHaveAttribute('action', '/catalogue');

    const input = screen.getByRole('searchbox', { name: 'Search products' });
    expect(input).toHaveAttribute('type', 'search');
    expect(input).toHaveAttribute('name', 'q');
    expect(input).toHaveAttribute('enterkeyhint', 'search');
    expect(input).toHaveAttribute('placeholder');

    const label = container.querySelector('label');
    expect(label).toHaveAttribute('for', input.getAttribute('id'));
    expect(label).toHaveTextContent('Search products');

    const submit = screen.getByRole('button', { name: 'Search' });
    expect(submit).toHaveAttribute('type', 'submit');
    expect(submit.className).toContain('touch-target');
    expect(submit.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');

    expect(input.className).toContain('text-base');
    expect(input.className).toContain('min-h-11');
    expect(input.className).not.toMatch(HEX_COLOUR);
    expect(input.className).not.toMatch(ARBITRARY_VALUE);
    expect(form.className).not.toMatch(HEX_COLOUR);
    expect(form.className).not.toMatch(ARBITRARY_VALUE);
    expect(submit.className).not.toMatch(HEX_COLOUR);
    expect(submit.className).not.toMatch(ARBITRARY_VALUE);
  });

  it('pre-fills the query and carries preserved parameters as hidden inputs', () => {
    const { container } = render(
      <SearchForm
        id="catalogue-search"
        query="  linen shirt  "
        preservedParams={{
          category: 'women',
          collection: 'weekend-edit',
          sort: 'price-asc',
          q: 'should-not-duplicate',
          empty: '',
        }}
      />,
    );

    const input = screen.getByRole('searchbox', { name: 'Search products' });
    expect(input).toHaveValue('  linen shirt  ');

    const hidden = Array.from(container.querySelectorAll<HTMLInputElement>('input[type="hidden"]'));
    expect(hidden.map((field) => [field.name, field.value])).toEqual([
      ['category', 'women'],
      ['collection', 'weekend-edit'],
      ['sort', 'price-asc'],
    ]);
    for (const field of hidden) {
      expect(field.closest('form')).toBe(screen.getByRole('search'));
    }
  });
});

describe('CartLink', () => {
  it.each([
    [0, 'Cart, 0 items'],
    [1, 'Cart, 1 item'],
    [3, 'Cart, 3 items'],
  ])('links to /cart with a unit-aware accessible name for count %i', (count, name) => {
    const { container } = render(<CartLink count={count} />);

    const link = screen.getByRole('link', { name });
    expect(link).toHaveAttribute('href', '/cart');
    expect(link).toHaveTextContent(String(count));
    expect(link).toHaveTextContent('Cart');
    expect(link.className).toContain('touch-target');
    expect(link.className).toContain('min-h-11');
    expect(link.className).not.toMatch(HEX_COLOUR);
    expect(link.className).not.toMatch(ARBITRARY_VALUE);

    const icon = container.querySelector('svg');
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon).toHaveAttribute('focusable', 'false');

    const pill = screen.getByText(String(count));
    expect(pill.className).toContain('bg-brand');
    expect(pill.className).toContain('text-on-brand');
    expect(pill.className).not.toMatch(HEX_COLOUR);
    expect(pill.className).not.toMatch(ARBITRARY_VALUE);
  });
});
