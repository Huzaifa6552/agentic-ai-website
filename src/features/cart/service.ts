import { randomUUID } from 'node:crypto';
import { getProductBySlug } from '@/db/repositories/catalogue';
import {
  createCartRecord,
  deleteCartLineRecord,
  deleteCartRecord,
  getCartById,
  getCartLineRecord,
  getCartLinesForDisplay,
  insertCartLineRecord,
  touchCartRecord,
  updateCartLineQuantityRecord,
  type CartDisplayLine,
} from '@/db/repositories/carts';
import { getStoreSettings } from '@/db/repositories/settings';
import { withImmediateTransaction, type AppDatabase } from '@/db/client';
import {
  calculateCartTotals,
  checkProductSelection,
  EMPTY_CART_TOTALS,
  formatStockLimitMessage,
  planCartLineAdd,
  type CartActionResult,
  type CartFieldErrors,
  type CartResultLine,
  type CartTotals,
} from './domain';
import { addToCartSchema, changeCartLineQuantitySchema, removeCartLineSchema } from './schema';

export interface CartSnapshot {
  totals: CartTotals;
  empty: boolean;
  lines: CartDisplayLine[];
}

function snapshotFromLines(
  lines: readonly CartDisplayLine[],
  deliveryFeeMinor: number,
): CartSnapshot {
  if (lines.length === 0) {
    return { totals: { ...EMPTY_CART_TOTALS }, empty: true, lines: [] };
  }
  return {
    totals: calculateCartTotals(lines, deliveryFeeMinor),
    empty: false,
    lines: [...lines],
  };
}

export function getCartSnapshot(
  db: Parameters<typeof getCartById>[0],
  cartId: string | null | undefined,
): CartSnapshot {
  const cart = getCartById(db, cartId);
  if (!cart) {
    return { totals: { ...EMPTY_CART_TOTALS }, empty: true, lines: [] };
  }
  const lines = getCartLinesForDisplay(db, cart.id);
  if (lines.length === 0) {
    return { totals: { ...EMPTY_CART_TOTALS }, empty: true, lines: [] };
  }
  const deliveryFeeMinor = getStoreSettings(db).deliveryFeeMinor;
  return snapshotFromLines(lines, deliveryFeeMinor);
}

function resultLine(line: CartDisplayLine): CartResultLine {
  return {
    variantId: line.variantId,
    quantity: line.quantity,
    unitPriceMinor: line.unitPriceMinor,
    lineTotalMinor: line.lineTotalMinor,
    stock: line.stock,
  };
}

function errorResult(
  reason: CartActionResult['reason'],
  message: string,
  cart: CartTotals,
  extra: Partial<CartActionResult> = {},
): CartActionResult {
  return { status: 'error', reason, message, cart, ...extra };
}

function successResult(
  reason: CartActionResult['reason'],
  message: string,
  cart: CartTotals,
  extra: Partial<CartActionResult> = {},
): CartActionResult {
  return { status: 'success', reason, message, cart, ...extra };
}

export interface AddToCartOutcome {
  result: CartActionResult;
  createdCartId?: string;
  mutatedCartId?: string;
}

export function addToCartForCart(
  db: AppDatabase,
  cookieCartId: string | null,
  rawInput: unknown,
  now: string = new Date().toISOString(),
): AddToCartOutcome {
  const beforeSnapshot = getCartSnapshot(db, cookieCartId);

  const parsed = addToCartSchema.safeParse(rawInput);
  if (!parsed.success) {
    const fieldErrors: CartFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === 'productSlug' || key === 'size' || key === 'colour') {
        fieldErrors[key] = issue.message;
      }
    }
    if (!fieldErrors.productSlug && !fieldErrors.size && !fieldErrors.colour) {
      fieldErrors.productSlug = 'This product is no longer available.';
    }
    return {
      result: errorResult(
        'validation',
        'Check the product options and try again.',
        beforeSnapshot.totals,
        {
          fieldErrors,
          empty: beforeSnapshot.empty,
        },
      ),
    };
  }

  const input = parsed.data;
  const product = getProductBySlug(db, input.productSlug);
  if (!product) {
    return {
      result: errorResult(
        'product_not_found',
        'This product is no longer available.',
        beforeSnapshot.totals,
        {
          fieldErrors: { productSlug: 'This product is no longer available.' },
          empty: beforeSnapshot.empty,
        },
      ),
    };
  }

  const selection = checkProductSelection(product.variants, {
    size: input.size,
    colour: input.colour,
  });
  if (!selection.ok) {
    return {
      result: errorResult(selection.reason, selection.message, beforeSnapshot.totals, {
        ...(selection.fieldErrors ? { fieldErrors: selection.fieldErrors } : {}),
        empty: beforeSnapshot.empty,
      }),
    };
  }

  const outcome = withImmediateTransaction(db, (tx): AddToCartOutcome => {
    const txProduct = getProductBySlug(tx, input.productSlug);
    if (!txProduct) {
      const snapshot = getCartSnapshot(tx, cookieCartId);
      return {
        result: errorResult(
          'product_not_found',
          'This product is no longer available.',
          snapshot.totals,
          {
            fieldErrors: { productSlug: 'This product is no longer available.' },
            empty: snapshot.empty,
          },
        ),
      };
    }

    const txVariant = txProduct.variants.find((variant) => variant.id === selection.variant.id);
    if (!txVariant) {
      const snapshot = getCartSnapshot(tx, cookieCartId);
      return {
        result: errorResult(
          'variant_unavailable',
          "That option isn't available for this product.",
          snapshot.totals,
          {
            fieldErrors: {
              size: 'Choose an available size.',
              colour: 'Choose an available colour.',
            },
            empty: snapshot.empty,
          },
        ),
      };
    }

    if (txVariant.stock <= 0) {
      const snapshot = getCartSnapshot(tx, cookieCartId);
      return {
        result: errorResult(
          'out_of_stock',
          'That size and colour is out of stock. Choose another option.',
          snapshot.totals,
          { empty: snapshot.empty },
        ),
      };
    }

    const existingCart = getCartById(tx, cookieCartId);
    const existingLine = existingCart ? getCartLineRecord(tx, existingCart.id, txVariant.id) : null;
    const plan = planCartLineAdd({
      existingQuantity: existingLine?.quantity ?? null,
      stock: txVariant.stock,
    });

    if (plan.action === 'stock_limit') {
      const snapshot = getCartSnapshot(tx, existingCart?.id ?? null);
      return {
        result: errorResult('stock_limit', plan.message, snapshot.totals, {
          limit: plan.limit,
          empty: snapshot.empty,
          ...(existingLine
            ? {
                line: {
                  variantId: txVariant.id,
                  quantity: existingLine.quantity,
                  unitPriceMinor: txProduct.priceMinor,
                  lineTotalMinor: txProduct.priceMinor * existingLine.quantity,
                  stock: txVariant.stock,
                },
              }
            : {}),
        }),
      };
    }

    let cartId: string;
    let createdCartId: string | undefined;

    if (existingCart) {
      cartId = existingCart.id;
    } else {
      createdCartId = randomUUID();
      cartId = createdCartId;
      createCartRecord(tx, {
        id: cartId,
        checkoutToken: randomUUID(),
        now,
      });
    }

    if (plan.action === 'insert') {
      insertCartLineRecord(tx, {
        cartId,
        variantId: txVariant.id,
        quantity: 1,
        now,
      });
    } else {
      updateCartLineQuantityRecord(tx, {
        cartId,
        variantId: txVariant.id,
        quantity: plan.quantity,
        now,
      });
    }

    touchCartRecord(tx, cartId, now);

    const lines = getCartLinesForDisplay(tx, cartId);
    const deliveryFeeMinor = getStoreSettings(tx).deliveryFeeMinor;
    const snapshot = snapshotFromLines(lines, deliveryFeeMinor);
    const savedLine = lines.find((line) => line.variantId === txVariant.id);
    const quantity = plan.action === 'insert' ? 1 : plan.quantity;
    const line: CartResultLine = savedLine
      ? resultLine(savedLine)
      : {
          variantId: txVariant.id,
          quantity,
          unitPriceMinor: txProduct.priceMinor,
          lineTotalMinor: txProduct.priceMinor * quantity,
          stock: txVariant.stock,
        };

    return {
      createdCartId,
      mutatedCartId: createdCartId ? undefined : cartId,
      result: successResult('added', 'Added to cart.', snapshot.totals, {
        empty: snapshot.empty,
        line,
      }),
    };
  });

  return outcome;
}

export interface CartMutationOutcome {
  result: CartActionResult;
  clearCookie?: boolean;
}

export function changeCartLineQuantityForCart(
  db: AppDatabase,
  cookieCartId: string | null,
  rawInput: unknown,
  now: string = new Date().toISOString(),
): CartMutationOutcome {
  const snapshotBefore = getCartSnapshot(db, cookieCartId);
  const parsed = changeCartLineQuantitySchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      result: errorResult(
        'validation',
        "That quantity change isn't valid.",
        snapshotBefore.totals,
        {
          fieldErrors: { delta: "That quantity change isn't valid." },
          empty: snapshotBefore.empty,
        },
      ),
    };
  }

  const { variantId, delta } = parsed.data;
  return withImmediateTransaction(db, (tx): CartMutationOutcome => {
    const cart = getCartById(tx, cookieCartId);
    if (!cart) {
      return {
        clearCookie: true,
        result: errorResult(
          'cart_empty',
          'Your cart is empty.',
          { ...EMPTY_CART_TOTALS },
          {
            empty: true,
          },
        ),
      };
    }

    const lines = getCartLinesForDisplay(tx, cart.id);
    const line = lines.find((item) => item.variantId === variantId);
    if (!line) {
      const snapshot = snapshotFromLines(lines, getStoreSettings(tx).deliveryFeeMinor);
      return {
        result: errorResult(
          'line_not_found',
          'That item is no longer in your cart.',
          snapshot.totals,
          {
            empty: snapshot.empty,
          },
        ),
      };
    }

    if (delta === -1) {
      if (line.quantity <= 1) {
        const snapshot = snapshotFromLines(lines, getStoreSettings(tx).deliveryFeeMinor);
        return {
          result: errorResult(
            'invalid_quantity',
            "Quantity can't be less than 1. Use Remove to take this item out of your cart.",
            snapshot.totals,
            { empty: snapshot.empty, line: resultLine(line) },
          ),
        };
      }
      const nextQuantity = line.quantity - 1;
      updateCartLineQuantityRecord(tx, {
        cartId: cart.id,
        variantId,
        quantity: nextQuantity,
        now,
      });
      touchCartRecord(tx, cart.id, now);
    } else {
      if (line.stock <= 0) {
        const snapshot = snapshotFromLines(lines, getStoreSettings(tx).deliveryFeeMinor);
        return {
          result: errorResult(
            'out_of_stock',
            'This item is no longer available. Remove it from your cart to continue.',
            snapshot.totals,
            { empty: snapshot.empty, line: resultLine(line) },
          ),
        };
      }
      if (line.quantity >= line.stock) {
        const snapshot = snapshotFromLines(lines, getStoreSettings(tx).deliveryFeeMinor);
        return {
          result: errorResult('stock_limit', formatStockLimitMessage(line.stock), snapshot.totals, {
            empty: snapshot.empty,
            limit: line.stock,
            line: resultLine(line),
          }),
        };
      }
      updateCartLineQuantityRecord(tx, {
        cartId: cart.id,
        variantId,
        quantity: line.quantity + 1,
        now,
      });
      touchCartRecord(tx, cart.id, now);
    }

    const updatedLines = getCartLinesForDisplay(tx, cart.id);
    const snapshot = snapshotFromLines(updatedLines, getStoreSettings(tx).deliveryFeeMinor);
    const updatedLine = updatedLines.find((item) => item.variantId === variantId);
    return {
      result: successResult('quantity_updated', 'Quantity updated.', snapshot.totals, {
        empty: snapshot.empty,
        ...(updatedLine ? { line: resultLine(updatedLine) } : {}),
      }),
    };
  });
}

export function removeCartLineForCart(
  db: AppDatabase,
  cookieCartId: string | null,
  rawInput: unknown,
  now: string = new Date().toISOString(),
): CartMutationOutcome {
  const snapshotBefore = getCartSnapshot(db, cookieCartId);
  const parsed = removeCartLineSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      result: errorResult(
        'validation',
        "That item couldn't be removed. Please try again.",
        snapshotBefore.totals,
        {
          fieldErrors: { variantId: "That item couldn't be removed. Please try again." },
          empty: snapshotBefore.empty,
        },
      ),
    };
  }

  const { variantId } = parsed.data;
  return withImmediateTransaction(db, (tx): CartMutationOutcome => {
    const cart = getCartById(tx, cookieCartId);
    if (!cart) {
      return {
        clearCookie: true,
        result: successResult(
          'removed',
          'Your cart is empty.',
          { ...EMPTY_CART_TOTALS },
          {
            empty: true,
          },
        ),
      };
    }

    deleteCartLineRecord(tx, cart.id, variantId);
    const lines = getCartLinesForDisplay(tx, cart.id);
    if (lines.length === 0) {
      deleteCartRecord(tx, cart.id);
      return {
        clearCookie: true,
        result: successResult(
          'removed',
          'Your cart is empty.',
          { ...EMPTY_CART_TOTALS },
          {
            empty: true,
          },
        ),
      };
    }

    touchCartRecord(tx, cart.id, now);
    const snapshot = snapshotFromLines(lines, getStoreSettings(tx).deliveryFeeMinor);
    return {
      result: successResult('removed', 'Item removed from your cart.', snapshot.totals, {
        empty: false,
      }),
    };
  });
}
