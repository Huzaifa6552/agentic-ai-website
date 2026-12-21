import type { ProductDetailVariant } from '@/db/repositories/catalogue';
import { calculatePayableTotals, type PayableLineInput } from '@/features/pricing/totals';

export type CartReason =
  | 'ok'
  | 'added'
  | 'quantity_updated'
  | 'removed'
  | 'missing_selection'
  | 'validation'
  | 'product_not_found'
  | 'variant_unavailable'
  | 'out_of_stock'
  | 'stock_limit'
  | 'cart_empty'
  | 'line_not_found'
  | 'invalid_quantity'
  | 'unexpected';

export interface CartTotals {
  itemCount: number;
  hasInvalidLines: boolean;
  subtotalMinor: number;
  deliveryFeeMinor: number;
  totalMinor: number;
}

export interface CartResultLine {
  variantId: number;
  quantity: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
  stock: number;
}

export type CartFieldErrors = Partial<
  Record<'productSlug' | 'size' | 'colour' | 'variantId' | 'delta', string>
>;

export interface CartActionResult {
  status: 'success' | 'error';
  reason: CartReason;
  message: string;
  fieldErrors?: CartFieldErrors;
  cart: CartTotals;
  empty?: boolean;
  line?: CartResultLine;
  limit?: number;
}

export const EMPTY_CART_TOTALS: CartTotals = {
  itemCount: 0,
  hasInvalidLines: false,
  subtotalMinor: 0,
  deliveryFeeMinor: 0,
  totalMinor: 0,
};

export function calculateCartTotals(
  lines: readonly PayableLineInput[],
  deliveryFeeMinor: number,
): CartTotals {
  return calculatePayableTotals(lines, deliveryFeeMinor);
}

export function formatStockLimitMessage(limit: number): string {
  return limit === 1
    ? 'Only 1 of this item is available.'
    : `Only ${limit} of this item are available.`;
}

export type SelectionCheck =
  | { ok: true; variant: ProductDetailVariant }
  | {
      ok: false;
      reason: 'missing_selection' | 'variant_unavailable' | 'out_of_stock';
      message: string;
      fieldErrors?: CartFieldErrors;
    };

export function checkProductSelection(
  variants: readonly ProductDetailVariant[],
  selection: { size?: string; colour?: string },
): SelectionCheck {
  const size = selection.size?.trim() ?? '';
  const colour = selection.colour?.trim() ?? '';

  const sizes = [...new Set(variants.map((variant) => variant.size))];
  const colours = [...new Set(variants.map((variant) => variant.colour))];

  const missingSize = size === '';
  const missingColour = colour === '';

  if (missingSize || missingColour) {
    const fieldErrors: CartFieldErrors = {};
    if (missingSize) fieldErrors.size = 'Choose a size.';
    if (missingColour) fieldErrors.colour = 'Choose a colour.';

    const message =
      missingSize && missingColour
        ? 'Choose a size and colour to add this item to your cart.'
        : missingSize
          ? 'Choose a size to add this item to your cart.'
          : 'Choose a colour to add this item to your cart.';

    return { ok: false, reason: 'missing_selection', message, fieldErrors };
  }

  const invalidSize = !sizes.includes(size);
  const invalidColour = !colours.includes(colour);

  if (invalidSize || invalidColour) {
    const fieldErrors: CartFieldErrors = {};
    if (invalidSize) fieldErrors.size = 'Choose an available size.';
    if (invalidColour) fieldErrors.colour = 'Choose an available colour.';
    return {
      ok: false,
      reason: 'variant_unavailable',
      message: "That option isn't available for this product.",
      fieldErrors,
    };
  }

  const variant = variants.find((item) => item.size === size && item.colour === colour);
  if (!variant) {
    return {
      ok: false,
      reason: 'variant_unavailable',
      message: "That option isn't available for this product.",
      fieldErrors: {
        size: 'Choose an available size.',
        colour: 'Choose an available colour.',
      },
    };
  }

  if (variant.stock <= 0) {
    return {
      ok: false,
      reason: 'out_of_stock',
      message: 'That size and colour is out of stock. Choose another option.',
    };
  }

  return { ok: true, variant };
}

export type CartLineAddPlan =
  | { action: 'insert'; quantity: 1 }
  | { action: 'increment'; quantity: number }
  | { action: 'stock_limit'; limit: number; quantity: number; message: string };

export function planCartLineAdd(input: {
  existingQuantity: number | null;
  stock: number;
}): CartLineAddPlan {
  if (!Number.isInteger(input.stock) || input.stock < 1) {
    throw new RangeError('Stock must be a positive integer.');
  }

  if (input.existingQuantity === null) {
    return { action: 'insert', quantity: 1 };
  }

  if (!Number.isInteger(input.existingQuantity) || input.existingQuantity < 1) {
    throw new RangeError('Existing quantity must be a positive integer or null.');
  }

  if (input.existingQuantity >= input.stock) {
    return {
      action: 'stock_limit',
      limit: input.stock,
      quantity: input.existingQuantity,
      message: formatStockLimitMessage(input.stock),
    };
  }

  return { action: 'increment', quantity: input.existingQuantity + 1 };
}
