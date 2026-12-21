import type { AppDatabase } from '@/db/client';
import { carts, cartLines, type Cart, type CartLine } from '@/db/schema';
import { FACTORY_TIMESTAMP } from './catalogue';

let cartSequence = 0;

export function resetCartFactorySequences(): void {
  cartSequence = 0;
}

function deterministicUuid(sequence: number): string {
  const tail = sequence.toString(16).padStart(12, '0');
  return `00000000-0000-4000-8000-${tail}`;
}

export function buildCart(
  overrides: Partial<typeof carts.$inferInsert> = {},
): typeof carts.$inferInsert {
  cartSequence += 1;
  const sequence = cartSequence;
  return {
    id: deterministicUuid(sequence * 2 - 1),
    checkoutToken: deterministicUuid(sequence * 2),
    createdAt: FACTORY_TIMESTAMP,
    lastActivityAt: FACTORY_TIMESTAMP,
    updatedAt: FACTORY_TIMESTAMP,
    ...overrides,
  };
}

export function createCart(
  db: AppDatabase,
  overrides: Partial<typeof carts.$inferInsert> = {},
): Cart {
  return db.orm.insert(carts).values(buildCart(overrides)).returning().get();
}

export function buildCartLine(
  cartId: string,
  variantId: number,
  overrides: Partial<typeof cartLines.$inferInsert> = {},
): typeof cartLines.$inferInsert {
  return {
    cartId,
    variantId,
    quantity: 1,
    createdAt: FACTORY_TIMESTAMP,
    updatedAt: FACTORY_TIMESTAMP,
    ...overrides,
  };
}

export function createCartLine(
  db: AppDatabase,
  cartId: string,
  variantId: number,
  overrides: Partial<typeof cartLines.$inferInsert> = {},
): CartLine {
  return db.orm
    .insert(cartLines)
    .values(buildCartLine(cartId, variantId, overrides))
    .returning()
    .get();
}
