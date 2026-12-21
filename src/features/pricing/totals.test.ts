import { describe, expect, it } from 'vitest';
import { calculatePayableTotals, isLineValid, type PayableLineInput } from './totals';

const line = (overrides: Partial<PayableLineInput> = {}): PayableLineInput => ({
  unitPriceMinor: 1800,
  quantity: 1,
  stock: 5,
  variantExists: true,
  productExists: true,
  ...overrides,
});

describe('payable totals', () => {
  it('returns zero totals for an empty cart', () => {
    expect(calculatePayableTotals([], 499)).toEqual({
      itemCount: 0,
      hasInvalidLines: false,
      subtotalMinor: 0,
      deliveryFeeMinor: 0,
      totalMinor: 0,
    });
  });

  it('sums valid lines and applies the flat delivery fee once', () => {
    const totals = calculatePayableTotals(
      [line({ unitPriceMinor: 2400, quantity: 2 }), line({ unitPriceMinor: 1800, quantity: 1 })],
      499,
    );
    expect(totals).toEqual({
      itemCount: 3,
      hasInvalidLines: false,
      subtotalMinor: 6600,
      deliveryFeeMinor: 499,
      totalMinor: 7099,
    });
  });

  it('excludes invalid lines from payable totals but counts stored quantities', () => {
    const totals = calculatePayableTotals(
      [
        line({ unitPriceMinor: 2400, quantity: 2 }),
        line({ unitPriceMinor: 1800, quantity: 4, stock: 2 }),
        line({ unitPriceMinor: 900, quantity: 1, stock: 0 }),
      ],
      499,
    );
    expect(totals).toEqual({
      itemCount: 7,
      hasInvalidLines: true,
      subtotalMinor: 4800,
      deliveryFeeMinor: 499,
      totalMinor: 5299,
    });
  });

  it('charges no delivery fee when no valid line exists', () => {
    const totals = calculatePayableTotals([line({ stock: 0 })], 499);
    expect(totals).toEqual({
      itemCount: 1,
      hasInvalidLines: true,
      subtotalMinor: 0,
      deliveryFeeMinor: 0,
      totalMinor: 0,
    });
  });

  it('marks missing variants, missing products and bad quantities invalid', () => {
    expect(isLineValid(line())).toBe(true);
    expect(isLineValid(line({ variantExists: false }))).toBe(false);
    expect(isLineValid(line({ productExists: false }))).toBe(false);
    expect(isLineValid(line({ quantity: 0 }))).toBe(false);
    expect(isLineValid(line({ quantity: 6, stock: 5 }))).toBe(false);
  });
});
