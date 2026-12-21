import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Price } from '@/components/ui/Price';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatMoney } from '@/features/pricing/money';

const HEX_COLOUR = /#[0-9a-f]{3,8}\b/i;
const ARBITRARY_VALUE = /\[[^\]]+\]/;

describe('Price', () => {
  it('formats minor units with the shared money formatter and tabular numerals', () => {
    const { container } = render(<Price amountMinor={2400} />);
    const price = container.querySelector('span');
    expect(price).not.toBeNull();
    expect(price).toHaveTextContent('£24.00');
    expect(price).toHaveTextContent(formatMoney(2400, 'GBP', 'en-GB'));
    expect(price?.className).toContain('tabular-nums');
    expect(price?.className).toContain('text-base');
    expect(price?.className).not.toMatch(HEX_COLOUR);
    expect(price?.className).not.toMatch(ARBITRARY_VALUE);
  });

  it('always renders two decimal places for whole and fractional amounts', () => {
    const cases: Array<[number, string]> = [
      [1800, '£18.00'],
      [2600, '£26.00'],
      [499, '£4.99'],
      [0, '£0.00'],
      [7200, '£72.00'],
      [5299, '£52.99'],
    ];
    for (const [amountMinor, expected] of cases) {
      const { container, unmount } = render(<Price amountMinor={amountMinor} />);
      expect(container.textContent, String(amountMinor)).toBe(expected);
      unmount();
    }
  });

  it('supports sm, base, and lg sizes while keeping tabular numerals', () => {
    const { container, rerender } = render(<Price amountMinor={2400} size="sm" />);
    expect(container.querySelector('span')?.className).toContain('text-sm');
    expect(container.querySelector('span')?.className).toContain('tabular-nums');

    rerender(<Price amountMinor={2400} size="base" />);
    expect(container.querySelector('span')?.className).toContain('text-base');

    rerender(<Price amountMinor={2400} size="lg" />);
    const large = container.querySelector('span');
    expect(large?.className).toContain('text-lg');
    expect(large?.className).toContain('tabular-nums');
    expect(large?.className).toContain('font-semibold');
  });

  it('passes currency and locale through to the single formatter', () => {
    const { container } = render(<Price amountMinor={1234} currencyCode="USD" locale="en-US" />);
    expect(container.textContent).toBe(formatMoney(1234, 'USD', 'en-US'));
  });

  it('rejects non-integer minor amounts', () => {
    expect(() => render(<Price amountMinor={12.5} />)).toThrow();
  });
});

describe('StatusBadge', () => {
  it('renders each tone with text, a decorative icon, and token-only soft colours', () => {
    const tones = [
      { tone: 'neutral' as const, classes: ['bg-surface-muted', 'text-ink'] },
      { tone: 'danger' as const, classes: ['bg-danger-soft', 'text-danger'] },
      { tone: 'warning' as const, classes: ['bg-warning-soft', 'text-warning'] },
      { tone: 'success' as const, classes: ['bg-success-soft', 'text-success'] },
    ];

    for (const { tone, classes } of tones) {
      const { container, unmount } = render(<StatusBadge tone={tone}>Out of Stock</StatusBadge>);
      const badge = container.firstElementChild as HTMLElement;
      expect(badge, tone).not.toBeNull();
      expect(badge).toHaveTextContent('Out of Stock');
      expect(badge.tagName).toBe('SPAN');
      for (const className of classes) {
        expect(badge.className, `${tone} ${className}`).toContain(className);
      }
      expect(badge.className).not.toMatch(HEX_COLOUR);
      expect(badge.className).not.toMatch(ARBITRARY_VALUE);

      const icon = badge.querySelector('svg');
      expect(icon, tone).not.toBeNull();
      expect(icon).toHaveAttribute('aria-hidden', 'true');
      expect(icon).toHaveAttribute('focusable', 'false');
      unmount();
    }
  });

  it('renders the out-of-stock, no-longer-available, and limited-stock labels', () => {
    const { rerender } = render(<StatusBadge tone="danger">Out of Stock</StatusBadge>);
    expect(screen.getByText('Out of Stock')).toBeInTheDocument();

    rerender(<StatusBadge tone="danger">No longer available</StatusBadge>);
    expect(screen.getByText('No longer available')).toBeInTheDocument();

    rerender(<StatusBadge tone="warning">Only 2 left in stock</StatusBadge>);
    expect(screen.getByText('Only 2 left in stock')).toBeInTheDocument();
    expect(screen.getByText('Only 2 left in stock').closest('span')).toHaveClass('bg-warning-soft');

    rerender(<StatusBadge tone="success">In stock</StatusBadge>);
    expect(screen.getByText('In stock').closest('span')).toHaveClass('bg-success-soft');
  });

  it('uses an alert icon for danger/warning and a check icon for success', () => {
    const { container, rerender } = render(<StatusBadge tone="danger">Out of Stock</StatusBadge>);
    const dangerIcon = container.querySelector('svg');
    expect(dangerIcon?.innerHTML).toContain('M10.3 4.2');

    rerender(<StatusBadge tone="success">In stock</StatusBadge>);
    const successIcon = container.querySelector('svg');
    expect(successIcon?.innerHTML).toContain('m5 12 4.5 4.5L19 7');
  });
});
