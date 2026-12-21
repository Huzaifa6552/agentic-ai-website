import { and, asc, eq, gte, sql } from 'drizzle-orm';
import { orderItems, orders, productVariants, type Order, type OrderItem } from '../schema';
import { resolveOrm, type Queryable } from './queryable';

export interface OrderWithItems {
  order: Order;
  items: OrderItem[];
}

export function getOrderByReference(
  db: Queryable,
  reference: string | null | undefined,
): OrderWithItems | null {
  if (typeof reference !== 'string' || reference.trim() === '') return null;
  const orm = resolveOrm(db);
  const order = orm.select().from(orders).where(eq(orders.reference, reference)).get();
  if (!order) return null;
  const items = orm
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id))
    .orderBy(asc(orderItems.position), asc(orderItems.id))
    .all();
  return { order, items };
}

export function getOrderByCheckoutToken(
  db: Queryable,
  checkoutToken: string | null | undefined,
): Order | null {
  if (typeof checkoutToken !== 'string' || checkoutToken.trim() === '') return null;
  const orm = resolveOrm(db);
  return orm.select().from(orders).where(eq(orders.checkoutToken, checkoutToken)).get() ?? null;
}

export function insertOrderRecord(db: Queryable, values: typeof orders.$inferInsert): Order {
  return resolveOrm(db).insert(orders).values(values).returning().get();
}

export function insertOrderItemRecords(
  db: Queryable,
  values: (typeof orderItems.$inferInsert)[],
): void {
  if (values.length === 0) return;
  resolveOrm(db).insert(orderItems).values(values).run();
}

export function decrementVariantStock(
  db: Queryable,
  variantId: number,
  quantity: number,
  now: string,
): boolean {
  const result = resolveOrm(db)
    .update(productVariants)
    .set({
      stock: sql`${productVariants.stock} - ${quantity}`,
      updatedAt: now,
    })
    .where(and(eq(productVariants.id, variantId), gte(productVariants.stock, quantity)))
    .run();
  return result.changes === 1;
}
