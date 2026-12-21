import { randomBytes } from 'node:crypto';
import { withImmediateTransaction, type AppDatabase } from '@/db/client';
import {
  deleteCartRecord,
  getCartById,
  getCartLinesForDisplay,
  type CartDisplayLine,
} from '@/db/repositories/carts';
import {
  decrementVariantStock,
  getOrderByCheckoutToken,
  getOrderByReference,
  insertOrderItemRecords,
  insertOrderRecord,
} from '@/db/repositories/orders';
import { getStoreSettings } from '@/db/repositories/settings';
import { placeOrderSchema } from './schema';

export type CheckoutField = 'fullName' | 'email' | 'phone' | 'deliveryAddress' | 'checkoutToken';

export type PlaceOrderReason =
  'ok' | 'validation' | 'cart_empty' | 'checkout_expired' | 'items_unavailable' | 'unexpected';

export interface AffectedItem {
  productName: string;
  size: string;
  colour: string;
  reason: 'unavailable' | 'insufficient_stock';
  availableQuantity: number;
}

export interface OrderFormValues {
  fullName: string;
  email: string;
  phone: string;
  deliveryAddress: string;
}

export interface PlaceOrderResult {
  status: 'success' | 'error';
  reason: PlaceOrderReason;
  message: string;
  values: OrderFormValues;
  fieldErrors?: Partial<Record<CheckoutField, string>>;
  affectedItems?: AffectedItem[];
  reference?: string;
}

const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function generateOrderReference(): string {
  const bytes = randomBytes(10);
  let code = '';
  for (let index = 0; index < 10; index += 1) {
    code += CROCKFORD_ALPHABET[bytes[index]! % 32];
  }
  return `FS-${code}`;
}

export function extractOrderFormValues(rawInput: unknown): OrderFormValues {
  const object =
    typeof rawInput === 'object' && rawInput !== null ? (rawInput as Record<string, unknown>) : {};
  const read = (key: string): string => {
    const value = object[key];
    return typeof value === 'string' ? value : '';
  };
  return {
    fullName: read('fullName'),
    email: read('email'),
    phone: read('phone'),
    deliveryAddress: read('deliveryAddress'),
  };
}

function extractCheckoutToken(rawInput: unknown): string {
  if (typeof rawInput !== 'object' || rawInput === null) return '';
  const value = (rawInput as Record<string, unknown>).checkoutToken;
  return typeof value === 'string' ? value : '';
}

function affectedItemsFromLines(lines: readonly CartDisplayLine[]): AffectedItem[] {
  return lines.map((line) => ({
    productName: line.productName ?? 'Unavailable item',
    size: line.size ?? '',
    colour: line.colour ?? '',
    reason: line.invalidReason === 'insufficient_stock' ? 'insufficient_stock' : 'unavailable',
    availableQuantity: line.invalidReason === 'insufficient_stock' ? line.stock : 0,
  }));
}

function itemsUnavailableMessage(items: readonly AffectedItem[]): string {
  if (items.length === 1) {
    const item = items[0]!;
    const label = `${item.productName} (${item.colour}, ${item.size})`;
    if (item.availableQuantity <= 0) {
      return `We couldn't place your order because ${label} is no longer available. Your cart and details are still here. Please review your cart.`;
    }
    return `We couldn't place your order because only ${item.availableQuantity} of ${label} ${item.availableQuantity === 1 ? 'is' : 'are'} available. Your cart and details are still here. Please review your cart.`;
  }
  const names = [...new Set(items.map((item) => item.productName))].join(', ');
  return `We couldn't place your order because some items are no longer available or have limited stock: ${names}. Your cart and details are still here. Please review your cart.`;
}

class StockConflictError extends Error {
  constructor(readonly line: CartDisplayLine) {
    super('Stock changed while placing the order.');
    this.name = 'StockConflictError';
  }
}

export function placeOrderForCart(
  db: AppDatabase,
  cartId: string | null,
  rawInput: unknown,
  now: string = new Date().toISOString(),
): PlaceOrderResult {
  const values = extractOrderFormValues(rawInput);
  const checkoutToken = extractCheckoutToken(rawInput);
  const parsed = placeOrderSchema.safeParse({ ...values, checkoutToken });

  if (!parsed.success) {
    const fieldErrors: Partial<Record<CheckoutField, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (
        (key === 'fullName' ||
          key === 'email' ||
          key === 'phone' ||
          key === 'deliveryAddress' ||
          key === 'checkoutToken') &&
        fieldErrors[key] === undefined
      ) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      status: 'error',
      reason: 'validation',
      message: 'Check your details and try again.',
      values,
      fieldErrors,
    };
  }

  const data = parsed.data;

  const existingOrder = getOrderByCheckoutToken(db, data.checkoutToken);
  if (existingOrder) {
    return {
      status: 'success',
      reason: 'ok',
      message: 'Your order has already been placed.',
      values,
      reference: existingOrder.reference,
    };
  }

  try {
    return withImmediateTransaction(db, (tx): PlaceOrderResult => {
      const replay = getOrderByCheckoutToken(tx, data.checkoutToken);
      if (replay) {
        return {
          status: 'success',
          reason: 'ok',
          message: 'Your order has already been placed.',
          values,
          reference: replay.reference,
        };
      }

      const cart = getCartById(tx, cartId);
      if (!cart) {
        return {
          status: 'error',
          reason: 'cart_empty',
          message: 'Your cart is empty. Add a product before checking out.',
          values,
        };
      }

      const lines = getCartLinesForDisplay(tx, cart.id);
      if (lines.length === 0) {
        return {
          status: 'error',
          reason: 'cart_empty',
          message: 'Your cart is empty. Add a product before checking out.',
          values,
        };
      }

      if (cart.checkoutToken !== data.checkoutToken) {
        return {
          status: 'error',
          reason: 'checkout_expired',
          message: 'Your checkout has expired. Return to your cart to try again.',
          values,
        };
      }

      const invalidLines = lines.filter((line) => !line.isValid);
      if (invalidLines.length > 0) {
        const affectedItems = affectedItemsFromLines(invalidLines);
        return {
          status: 'error',
          reason: 'items_unavailable',
          message: itemsUnavailableMessage(affectedItems),
          values,
          affectedItems,
        };
      }

      const settings = getStoreSettings(tx);
      const subtotalMinor = lines.reduce((sum, line) => sum + line.lineTotalMinor, 0);
      const deliveryFeeMinor = settings.deliveryFeeMinor;
      const totalMinor = subtotalMinor + deliveryFeeMinor;

      for (const line of lines) {
        const changed = decrementVariantStock(tx, line.variantId, line.quantity, now);
        if (!changed) {
          throw new StockConflictError(line);
        }
      }

      let reference = generateOrderReference();
      for (let attempt = 0; attempt < 4; attempt += 1) {
        if (!getOrderByReference(tx, reference)) break;
        reference = generateOrderReference();
      }

      const order = insertOrderRecord(tx, {
        reference,
        checkoutToken: data.checkoutToken,
        sourceCartId: cart.id,
        status: 'Placed',
        customerName: data.fullName,
        email: data.email,
        phone: data.phone,
        deliveryAddress: data.deliveryAddress,
        subtotalMinor,
        deliveryFeeMinor,
        totalMinor,
        paymentMethod: 'Cash on Delivery',
        currencyCode: settings.currencyCode,
        createdAt: now,
      });

      insertOrderItemRecords(
        tx,
        lines.map((line, index) => ({
          orderId: order.id,
          position: index,
          productName: line.productName ?? '',
          size: line.size ?? '',
          colour: line.colour ?? '',
          unitPriceMinor: line.unitPriceMinor,
          quantity: line.quantity,
          lineTotalMinor: line.lineTotalMinor,
        })),
      );

      deleteCartRecord(tx, cart.id);

      return {
        status: 'success',
        reason: 'ok',
        message: 'Order placed.',
        values,
        reference,
      };
    });
  } catch (error) {
    if (error instanceof StockConflictError) {
      const currentLines = cartId ? getCartLinesForDisplay(db, cartId) : [];
      const invalidLines = currentLines.filter((line) => !line.isValid);
      const affectedItems =
        invalidLines.length > 0
          ? affectedItemsFromLines(invalidLines)
          : [
              {
                productName: error.line.productName ?? 'Unavailable item',
                size: error.line.size ?? '',
                colour: error.line.colour ?? '',
                reason: 'insufficient_stock' as const,
                availableQuantity: 0,
              },
            ];
      return {
        status: 'error',
        reason: 'items_unavailable',
        message: itemsUnavailableMessage(affectedItems),
        values,
        affectedItems,
      };
    }
    throw error;
  }
}
