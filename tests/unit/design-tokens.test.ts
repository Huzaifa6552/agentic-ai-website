import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(process.cwd(), 'src/app/globals.css'), 'utf8');

function token(name: string): string | undefined {
  const match = css.match(new RegExp(`--${name}:\\s*([^;]+);`));
  return match?.[1]?.trim();
}

function luminance(hex: string): number {
  const value = hex.replace('#', '');
  const parts = [0, 2, 4].map(
    (offset) => Number.parseInt(value.slice(offset, offset + 2), 16) / 255,
  );
  const linear = parts.map((channel) =>
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

describe('design tokens contract', () => {
  it('declares the required colour tokens from the UI contract', () => {
    const expected: Record<string, string> = {
      canvas: '#FAF7F2',
      surface: '#FFFFFF',
      'surface-muted': '#F1ECE4',
      ink: '#1E1B18',
      'ink-muted': '#5A534B',
      border: '#D9D1C7',
      'border-strong': '#837A6E',
      brand: '#7B2D2D',
      'brand-strong': '#5C1F1F',
      'on-brand': '#FFFFFF',
      focus: '#0B4F9C',
      danger: '#A3221C',
      'danger-soft': '#FDEDEB',
      success: '#1E6B43',
      'success-soft': '#EAF5EE',
      warning: '#6B4A00',
      'warning-soft': '#FFF4D6',
      overlay: 'rgba(30, 27, 24, 0.45)',
    };
    for (const [name, value] of Object.entries(expected)) {
      expect(token(`color-${name}`), `--color-${name}`).toBe(value);
    }
  });

  it('declares typography, spacing, radius, shadow, motion, layer, and breakpoint tokens', () => {
    const required = [
      'font-display',
      'font-sans',
      'text-xs',
      'text-sm',
      'text-base',
      'text-lg',
      'text-xl',
      'text-2xl',
      'text-3xl',
      'text-4xl',
      'spacing-2xs',
      'spacing-xs',
      'spacing-sm',
      'spacing-md',
      'spacing-lg',
      'spacing-xl',
      'spacing-2xl',
      'spacing-3xl',
      'spacing-4xl',
      'size-touch',
      'radius-sm',
      'radius-md',
      'radius-lg',
      'radius-pill',
      'shadow-sm',
      'shadow-md',
      'breakpoint-xs',
      'breakpoint-md',
      'breakpoint-lg',
      'breakpoint-xl',
      'z-header',
      'z-overlay',
      'z-skip-link',
    ];
    for (const name of required) {
      expect(token(name), `--${name}`).toBeTruthy();
    }
    expect(token('size-touch')).toBe('2.75rem');
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(css).toMatch(/:focus-visible/);
  });

  it('meets WCAG contrast for declared token pairings', () => {
    expect(contrast(token('color-ink')!, token('color-canvas')!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('color-ink-muted')!, token('color-canvas')!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('color-on-brand')!, token('color-brand')!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('color-focus')!, token('color-canvas')!)).toBeGreaterThanOrEqual(3);
    expect(contrast(token('color-border-strong')!, token('color-surface')!)).toBeGreaterThanOrEqual(
      3,
    );
    expect(contrast(token('color-danger')!, token('color-surface')!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('color-success')!, token('color-surface')!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('color-warning')!, token('color-surface')!)).toBeGreaterThanOrEqual(4.5);
  });
});
