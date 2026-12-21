import { describe, expect, it } from 'vitest';
import { formatMoney, lineTotalMinor } from './money';

describe('money helpers', () => {
  it('formats integer minor units as two-decimal currency', () => {
    expect(formatMoney(2400, 'GBP', 'en-GB')).toBe('£24.00');
    expect(formatMoney(1800, 'USD', 'en-US')).toBe('$18.00');
    expect(formatMoney(0, 'GBP', 'en-GB')).toBe('£0.00');
  });

  it('keeps both fractional digits in formatted prices', () => {
    expect(formatMoney(499, 'GBP', 'en-GB')).toBe('£4.99');
    expect(formatMoney(2705, 'GBP', 'en-GB')).toBe('£27.05');
  });

  it('calculates line totals in integer minor units', () => {
    expect(lineTotalMinor(1800, 3)).toBe(5400);
    expect(lineTotalMinor(0, 2)).toBe(0);
  });

  it('rejects non-integer monetary values', () => {
    expect(() => formatMoney(12.5)).toThrow();
    expect(() => lineTotalMinor(1800, 1.5)).toThrow();
  });
});
