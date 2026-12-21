import { lineTotalMinor } from './money';

export interface PayableLineInput {
  unitPriceMinor: number;
  quantity: number;
  stock: number;
  variantExists?: boolean;
  productExists?: boolean;
}

export interface PayableTotals {
  itemCount: number;
  hasInvalidLines: boolean;
  subtotalMinor: number;
  deliveryFeeMinor: number;
  totalMinor: number;
}

export function isLineValid(line: PayableLineInput): boolean {
  return (
    line.variantExists !== false &&
    line.productExists !== false &&
    Number.isSafeInteger(line.quantity) &&
    line.quantity >= 1 &&
    Number.isSafeInteger(line.stock) &&
    line.stock >= line.quantity &&
    Number.isSafeInteger(line.unitPriceMinor) &&
    line.unitPriceMinor >= 0
  );
}

export function calculatePayableTotals(
  lines: readonly PayableLineInput[],
  storeDeliveryFeeMinor: number,
): PayableTotals {
  if (!Number.isSafeInteger(storeDeliveryFeeMinor) || storeDeliveryFeeMinor < 0) {
    throw new RangeError('Delivery fee must be a non-negative integer in minor units.');
  }

  let itemCount = 0;
  let subtotalMinor = 0;
  let hasInvalidLines = false;
  let hasValidLine = false;

  for (const line of lines) {
    itemCount += line.quantity;
    if (isLineValid(line)) {
      hasValidLine = true;
      subtotalMinor += lineTotalMinor(line.unitPriceMinor, line.quantity);
    } else {
      hasInvalidLines = true;
    }
  }

  const deliveryFeeMinor = hasValidLine ? storeDeliveryFeeMinor : 0;
  return {
    itemCount,
    hasInvalidLines,
    subtotalMinor,
    deliveryFeeMinor,
    totalMinor: subtotalMinor + deliveryFeeMinor,
  };
}
