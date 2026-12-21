export const DEFAULT_CURRENCY_CODE = 'GBP';
export const DEFAULT_LOCALE = 'en-GB';

function assertInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${label} must be an integer in minor units.`);
  }
}

export function formatMoney(
  amountMinor: number,
  currencyCode = DEFAULT_CURRENCY_CODE,
  locale = DEFAULT_LOCALE,
): string {
  assertInteger(amountMinor, 'amountMinor');
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyCode,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

export function lineTotalMinor(unitPriceMinor: number, quantity: number): number {
  assertInteger(unitPriceMinor, 'unitPriceMinor');
  assertInteger(quantity, 'quantity');
  if (unitPriceMinor < 0 || quantity < 0) {
    throw new RangeError('Price and quantity must not be negative.');
  }
  return unitPriceMinor * quantity;
}
