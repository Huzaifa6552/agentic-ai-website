import { render, screen } from '@testing-library/react';
import Link from 'next/link';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { routeHref } from '@/lib/routes';

const HEX_COLOUR = /#[0-9a-f]{3,8}\b/i;
const ARBITRARY_VALUE = /\[[^\]]+\]/;

describe('Alert', () => {
  it('renders error notices as alert regions with icon, title, body, and action', () => {
    const { container } = render(
      <Alert tone="error" title="There is a problem" action={<a href="/cart">Review your cart</a>}>
        Only 2 of this item are available.
      </Alert>,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('There is a problem');
    expect(alert).toHaveTextContent('Only 2 of this item are available.');
    expect(alert).toHaveAttribute('role', 'alert');
    expect(alert.className).toContain('bg-danger-soft');
    expect(alert.className).toContain('border-danger');
    expect(alert.className).not.toMatch(HEX_COLOUR);
    expect(alert.className).not.toMatch(ARBITRARY_VALUE);

    const icon = container.querySelector('svg');
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon).toHaveAttribute('focusable', 'false');

    const action = screen.getByRole('link', { name: 'Review your cart' });
    expect(action).toHaveAttribute('href', '/cart');
    expect(alert.contains(action)).toBe(true);
  });

  it('uses status roles and soft tones for non-error notices', () => {
    const tones = [
      {
        tone: 'success' as const,
        classes: ['bg-success-soft', 'border-success'],
        iconFragment: 'm5 12 4.5 4.5L19 7',
      },
      {
        tone: 'info' as const,
        classes: ['bg-surface-muted', 'border-border-strong'],
        iconFragment: '<circle cx="12" cy="12" r="9"',
      },
      {
        tone: 'warning' as const,
        classes: ['bg-warning-soft', 'border-warning'],
        iconFragment: 'M10.3 4.2',
      },
    ];

    for (const { tone, classes, iconFragment } of tones) {
      const { container, unmount } = render(
        <Alert tone={tone} title={`${tone} title`}>
          {tone} body
        </Alert>,
      );
      const status = screen.getByRole('status');
      expect(status).toHaveAttribute('role', 'status');
      expect(status).not.toHaveAttribute('role', 'alert');
      expect(status).toHaveTextContent(`${tone} title`);
      expect(status).toHaveTextContent(`${tone} body`);
      for (const className of classes) {
        expect(status.className, `${tone} ${className}`).toContain(className);
      }
      expect(status.className).not.toMatch(HEX_COLOUR);
      expect(container.querySelector('svg')?.innerHTML).toContain(iconFragment);
      unmount();
    }
  });

  it('defaults to an info notice and supports body-only content', () => {
    render(<Alert>Added to cart.</Alert>);
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Added to cart.');
    expect(status.className).toContain('bg-surface-muted');
  });
});

describe('EmptyState', () => {
  it('renders an h2 heading by default with description, actions, and a decorative icon', () => {
    const { container } = render(
      <EmptyState
        title="No products found"
        description="No products match your search and filters."
        icon="search"
        action={<a href="/catalogue">Clear search and filters</a>}
        secondaryAction={<Link href={routeHref('/')}>Back to home</Link>}
      />,
    );

    const heading = screen.getByRole('heading', { level: 2, name: 'No products found' });
    expect(heading.tagName).toBe('H2');
    expect(screen.getByText('No products match your search and filters.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Clear search and filters' })).toHaveAttribute(
      'href',
      '/catalogue',
    );
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');

    const root = container.firstElementChild as HTMLElement;
    expect(root.className).not.toMatch(HEX_COLOUR);
    expect(root.className).not.toMatch(ARBITRARY_VALUE);
  });

  it('supports configurable heading levels, optional icon, and focusable labelled headings', () => {
    const ref = createRef<HTMLHeadingElement>();
    const { container, rerender } = render(
      <EmptyState
        headingLevel="h1"
        title="Your cart is empty"
        description="Browse our collection and add something you love."
        headingId="empty-cart-heading"
        headingRef={ref}
        headingTabIndex={-1}
      />,
    );

    const heading = screen.getByRole('heading', { level: 1, name: 'Your cart is empty' });
    expect(heading).toHaveAttribute('id', 'empty-cart-heading');
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(ref.current).toBe(heading);
    expect(container.querySelector('svg')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();

    rerender(
      <EmptyState
        headingLevel="h3"
        title="Order not found"
        description="We couldn't find that order."
        icon="alert-triangle"
        action={<a href="/catalogue">Back to Catalogue</a>}
      />,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Order not found' }).tagName).toBe('H3');
    expect(container.querySelector('svg')?.innerHTML).toContain('M10.3 4.2');
  });
});
