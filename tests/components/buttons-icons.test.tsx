import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { buttonStyles } from '@/components/ui/buttonStyles';
import { Icon, type IconName } from '@/components/ui/Icon';

const ICON_NAMES: IconName[] = [
  'cart',
  'search',
  'menu',
  'close',
  'chevron-down',
  'check',
  'alert-triangle',
  'info',
  'minus',
  'plus',
  'spinner',
];

const HEX_COLOUR = /#[0-9a-f]{3,8}\b/i;
const ARBITRARY_VALUE = /\[[^\]]+\]/;

describe('Button and ButtonLink styling contract', () => {
  it('shares token-only button styles for all variants and sizes', () => {
    const variants = ['primary', 'secondary', 'ghost', 'danger'] as const;
    const sizes = ['md', 'lg', 'icon'] as const;

    for (const variant of variants) {
      for (const size of sizes) {
        const classes = buttonStyles(variant, size);
        expect(classes, `${variant}/${size}`).toContain('touch-target');
        expect(classes).toContain('focus-visible:outline-focus');
        expect(classes).toContain('disabled:bg-surface-muted');
        expect(classes, `${variant}/${size} hex colour`).not.toMatch(HEX_COLOUR);
        expect(classes, `${variant}/${size} arbitrary value`).not.toMatch(ARBITRARY_VALUE);
      }
    }

    expect(buttonStyles('primary', 'md')).toContain('bg-brand');
    expect(buttonStyles('primary', 'md')).toContain('text-on-brand');
    expect(buttonStyles('primary', 'md')).toContain('hover:bg-brand-strong');
    expect(buttonStyles('secondary', 'md')).toContain('bg-surface');
    expect(buttonStyles('secondary', 'md')).toContain('border-border-strong');
    expect(buttonStyles('ghost', 'md')).toContain('hover:bg-surface-muted');
    expect(buttonStyles('danger', 'md')).toContain('text-danger');
    expect(buttonStyles('danger', 'md')).toContain('hover:bg-danger-soft');

    expect(buttonStyles('primary', 'md')).toContain('min-h-11');
    expect(buttonStyles('primary', 'lg')).toContain('min-h-13');
    expect(buttonStyles('primary', 'icon')).toContain('w-11');
    expect(buttonStyles('primary', 'md')).not.toBe(buttonStyles('primary', 'lg'));
    expect(buttonStyles('primary', 'md')).not.toBe(buttonStyles('danger', 'md'));
    expect(buttonStyles('primary', 'md')).toBe(buttonStyles('primary', 'md'));
    expect(buttonStyles('primary')).toBe(buttonStyles('primary', 'md'));
  });
});

describe('Button', () => {
  it('renders a native button defaulting to type="button" and forwards refs', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Button ref={ref} className="extra-class">
        Add to Cart
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Add to Cart' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button.className).toContain(buttonStyles('primary', 'md'));
    expect(button.className).toContain('extra-class');
    expect(ref.current).toBe(button);
  });

  it('supports every variant and size with explicit type and click handling', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(
      <Button variant="secondary" size="lg" type="submit" onClick={onClick}>
        Save
      </Button>,
    );
    let button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveAttribute('type', 'submit');
    expect(button.className).toBe(buttonStyles('secondary', 'lg'));
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button variant="danger" size="md" aria-label="Remove item">
        Remove
      </Button>,
    );
    button = screen.getByRole('button', { name: 'Remove item' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button.className).toBe(buttonStyles('danger', 'md'));

    rerender(
      <Button variant="ghost" size="icon" aria-label="Close">
        <span aria-hidden="true">x</span>
      </Button>,
    );
    button = screen.getByRole('button', { name: 'Close' });
    expect(button.className).toBe(buttonStyles('ghost', 'icon'));
  });

  it('disables interaction when disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Add to Cart
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Add to Cart' });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('shows pending text, an aria-hidden spinner, aria-busy, and blocks clicks while loading', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { container, rerender } = render(
      <Button isLoading loadingText="Adding…" onClick={onClick}>
        Add to Cart
      </Button>,
    );
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveTextContent('Adding…');
    expect(button).not.toHaveTextContent('Add to Cart');
    const spinner = container.querySelector('svg');
    expect(spinner).not.toBeNull();
    expect(spinner).toHaveAttribute('aria-hidden', 'true');
    expect(spinner?.getAttribute('class')).toContain('animate-spin');
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();

    rerender(
      <Button isLoading onClick={onClick}>
        Place Order
      </Button>,
    );
    const pendingButton = screen.getByRole('button', { name: /Place Order/ });
    expect(pendingButton).toHaveAttribute('aria-busy', 'true');
    expect(pendingButton).toBeDisabled();
    expect(container.querySelectorAll('svg[aria-hidden="true"]').length).toBeGreaterThan(0);
  });

  it('is not marked busy or disabled by default', () => {
    render(<Button>Continue</Button>);
    const button = screen.getByRole('button', { name: 'Continue' });
    expect(button).not.toBeDisabled();
    expect(button).not.toHaveAttribute('aria-busy');
  });
});

describe('ButtonLink', () => {
  it('renders a Next.js link with the shared button styles', () => {
    render(
      <ButtonLink href="/catalogue" variant="primary" size="lg">
        Shop the collection
      </ButtonLink>,
    );
    const link = screen.getByRole('link', { name: 'Shop the collection' });
    expect(link).toHaveAttribute('href', '/catalogue');
    expect(link.className).toBe(buttonStyles('primary', 'lg'));
    expect(link.className).not.toMatch(HEX_COLOUR);
    expect(link.className).not.toMatch(ARBITRARY_VALUE);
  });

  it('supports secondary, ghost, and icon-style link sizes with extra classes', () => {
    const { rerender } = render(
      <ButtonLink href="/help" variant="secondary" size="md" className="mt-md">
        Help & Policies
      </ButtonLink>,
    );
    let link = screen.getByRole('link', { name: 'Help & Policies' });
    expect(link.className).toContain(buttonStyles('secondary', 'md'));
    expect(link.className).toContain('mt-md');

    rerender(
      <ButtonLink href="/cart" variant="ghost" size="lg">
        View Cart
      </ButtonLink>,
    );
    link = screen.getByRole('link', { name: 'View Cart' });
    expect(link.className).toBe(buttonStyles('ghost', 'lg'));
  });
});

describe('Icon', () => {
  it('renders every named icon as a decorative, focus-safe inline SVG', () => {
    for (const name of ICON_NAMES) {
      const { container, unmount } = render(<Icon name={name} />);
      const svg = container.querySelector('svg');
      expect(svg, name).not.toBeNull();
      expect(svg, name).toHaveAttribute('aria-hidden', 'true');
      expect(svg, name).toHaveAttribute('focusable', 'false');
      expect(svg, name).toHaveAttribute('viewBox', '0 0 24 24');
      expect(
        svg?.querySelector('path, circle, line, polyline, rect, polygon'),
        name,
      ).not.toBeNull();
      unmount();
    }
  });

  it('applies size and custom classes and allows accessible overrides', () => {
    const { container, rerender } = render(<Icon name="cart" className="text-ink h-5 w-5" />);
    let svg = container.querySelector('svg');
    expect(svg?.getAttribute('class')).toContain('h-5');
    expect(svg?.getAttribute('class')).toContain('w-5');
    expect(svg?.getAttribute('class')).toContain('text-ink');

    rerender(<Icon name="spinner" className="animate-spin" />);
    svg = container.querySelector('svg');
    expect(svg?.getAttribute('class')).toContain('animate-spin');
    expect(svg).toHaveAttribute('aria-hidden', 'true');

    rerender(<Icon name="info" aria-hidden="false" aria-label="Information" />);
    svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'false');
    expect(svg).toHaveAttribute('aria-label', 'Information');
  });
});
