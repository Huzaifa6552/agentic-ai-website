import type { AppDatabase } from '@/db/client';
import { orders, orderItems, type Order, type OrderItem } from '@/db/schema';
import { FACTORY_TIMESTAMP } from './catalogue';

const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

let orderSequence = 0;
let orderItemSequence = 0;

export function resetOrderFactorySequences(): void {
  orderSequence = 0;
  orderItemSequence = 0;
}

function deterministicReference(sequence: number): string {
  let value = sequence;
  let encoded = '';
  for (let index = 0; index < 10; index += 1) {
    encoded = CROCKFORD_ALPHABET[value % 32] + encoded;
    value = Math.floor(value / 32);
  }
  return `FS-${encoded}`;
}

function deterministicToken(sequence: number): string {
  const tail = sequence.toString(16).padStart(12, '0');
  return `00000000-0000-4000-9000-${tail}`;
}

export interface BuildOrderOverrides extends Partial<typeof orders.$inferInsert> {
  subtotalMinor?: number;
  deliveryFeeMinor?: number;
  totalMinor?: number;
}

export function buildOrder(overrides: BuildOrderOverrides = {}): typeof orders.$inferInsert {
  orderSequence += 1;
  const sequence = orderSequence;
  const subtotalMinor = overrides.subtotalMinor ?? 2400;
  const deliveryFeeMinor = overrides.deliveryFeeMinor ?? 499;
  const totalMinor = overrides.totalMinor ?? subtotalMinor + deliveryFeeMinor;

  return {
    reference: deterministicReference(sequence),
    checkoutToken: deterministicToken(sequence),
    sourceCartId: deterministicToken(10_000 + sequence),
    status: 'Placed',
    customerName: 'Alex Morgan',
    email: 'alex@example.com',
    phone: '+44 7700 900123',
    deliveryAddress: '12 Market Street\nBristol\nBS1 4QA',
    paymentMethod: 'Cash on Delivery',
    currencyCode: 'GBP',
    createdAt: FACTORY_TIMESTAMP,
    ...overrides,
    subtotalMinor,
    deliveryFeeMinor,
    totalMinor,
  };
}

export function createOrder(db: AppDatabase, overrides: BuildOrderOverrides = {}): Order {
  return db.orm.insert(orders).values(buildOrder(overrides)).returning().get();
}

export function buildOrderItem(
  orderId: number,
  overrides: Partial<typeof orderItems.$inferInsert> = {},
): typeof orderItems.$inferInsert {
  orderItemSequence += 1;
  const sequence = orderItemSequence;
  const unitPriceMinor = overrides.unitPriceMinor ?? 2400;
  const quantity = overrides.quantity ?? 1;
  const lineTotalMinor = overrides.lineTotalMinor ?? unitPriceMinor * quantity;

  return {
    orderId,
    position: sequence - 1,
    productName: `Order product ${sequence}`,
    size: 'M',
    colour: 'Ecru',
    ...overrides,
    unitPriceMinor,
    quantity,
    lineTotalMinor,
  };
}

export function createOrderItem(
  db: AppDatabase,
  orderId: number,
  overrides: Partial<typeof orderItems.$inferInsert> = {},
): OrderItem {
  return db.orm.insert(orderItems).values(buildOrderItem(orderId, overrides)).returning().get();
}
