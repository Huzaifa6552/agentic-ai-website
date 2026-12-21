import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { isUuid } from '../../lib/uuid';
import { carts, cartLines, products, productImages, productVariants, type Cart } from '../schema';
import type { ProductImageSummary } from './catalogue';
import { resolveOrm, type Queryable } from './queryable';

export type CartRecord = Cart;

export type CartLineInvalidReason = 'unavailable' | 'insufficient_stock';

export interface CartDisplayLine {
  cartId: string;
  variantId: number;
  quantity: number;
  productId: number | null;
  productSlug: string | null;
  productName: string | null;
  size: string | null;
  colour: string | null;
  unitPriceMinor: number;
  lineTotalMinor: number;
  stock: number;
  variantExists: boolean;
  productExists: boolean;
  inStock: boolean;
  isValid: boolean;
  invalidReason: CartLineInvalidReason | null;
  image: ProductImageSummary | null;
}

export function getCartById(db: Queryable, cartId: string | null | undefined): CartRecord | null {
  if (!isUuid(cartId)) return null;
  const orm = resolveOrm(db);
  return orm.select().from(carts).where(eq(carts.id, cartId.toLowerCase())).get() ?? null;
}

export function getCartLinesForDisplay(
  db: Queryable,
  cartId: string | null | undefined,
): CartDisplayLine[] {
  if (!isUuid(cartId)) return [];
  const orm = resolveOrm(db);
  const normalizedCartId = cartId.toLowerCase();

  const rows = orm
    .select({
      cartId: cartLines.cartId,
      variantId: cartLines.variantId,
      quantity: cartLines.quantity,
      storedVariantId: productVariants.id,
      storedProductId: products.id,
      productSlug: products.slug,
      productName: products.name,
      priceMinor: products.priceMinor,
      size: productVariants.size,
      colour: productVariants.colour,
      stock: productVariants.stock,
    })
    .from(cartLines)
    .leftJoin(productVariants, eq(cartLines.variantId, productVariants.id))
    .leftJoin(products, eq(productVariants.productId, products.id))
    .where(eq(cartLines.cartId, normalizedCartId))
    .orderBy(sql`"cart_lines".rowid asc`)
    .all();

  if (rows.length === 0) return [];

  const productIds = [
    ...new Set(
      rows.map((row) => row.storedProductId).filter((id): id is number => typeof id === 'number'),
    ),
  ];

  const mainImages = new Map<number, ProductImageSummary>();
  if (productIds.length > 0) {
    const imageRows = orm
      .select({
        productId: productImages.productId,
        path: productImages.path,
        altText: productImages.altText,
        width: productImages.width,
        height: productImages.height,
      })
      .from(productImages)
      .where(inArray(productImages.productId, productIds))
      .orderBy(asc(productImages.productId), asc(productImages.position), asc(productImages.id))
      .all();

    for (const image of imageRows) {
      if (!mainImages.has(image.productId)) {
        mainImages.set(image.productId, {
          path: image.path,
          altText: image.altText,
          width: image.width,
          height: image.height,
        });
      }
    }
  }

  return rows.map((row) => {
    const variantExists = row.storedVariantId !== null && row.storedVariantId !== undefined;
    const productExists = row.storedProductId !== null && row.storedProductId !== undefined;
    const exists = variantExists && productExists;

    const stock = exists ? (row.stock ?? 0) : 0;
    const unitPriceMinor = exists ? (row.priceMinor ?? 0) : 0;
    const inStock = exists && stock > 0;
    const isValid = exists && stock > 0 && row.quantity >= 1 && row.quantity <= stock;

    let invalidReason: CartLineInvalidReason | null = null;
    if (!exists || stock <= 0) {
      invalidReason = 'unavailable';
    } else if (row.quantity > stock) {
      invalidReason = 'insufficient_stock';
    }

    return {
      cartId: row.cartId,
      variantId: row.variantId,
      quantity: row.quantity,
      productId: productExists ? row.storedProductId : null,
      productSlug: productExists ? (row.productSlug ?? null) : null,
      productName: productExists ? (row.productName ?? null) : null,
      size: variantExists ? (row.size ?? null) : null,
      colour: variantExists ? (row.colour ?? null) : null,
      unitPriceMinor,
      lineTotalMinor: exists ? unitPriceMinor * row.quantity : 0,
      stock,
      variantExists,
      productExists,
      inStock,
      isValid,
      invalidReason,
      image:
        productExists && row.storedProductId !== null
          ? (mainImages.get(row.storedProductId) ?? null)
          : null,
    };
  });
}

export function getHeaderCartCount(db: Queryable, cartId: string | null | undefined): number {
  if (!isUuid(cartId)) return 0;
  const orm = resolveOrm(db);

  const row = orm
    .select({
      total: sql<number>`coalesce(sum(${cartLines.quantity}), 0)`,
    })
    .from(cartLines)
    .where(eq(cartLines.cartId, cartId.toLowerCase()))
    .get();

  const total = row?.total ?? 0;
  return typeof total === 'number' && Number.isFinite(total) ? total : 0;
}

export function createCartRecord(
  db: Queryable,
  input: { id: string; checkoutToken: string; now: string },
): CartRecord {
  return resolveOrm(db)
    .insert(carts)
    .values({
      id: input.id,
      checkoutToken: input.checkoutToken,
      createdAt: input.now,
      lastActivityAt: input.now,
      updatedAt: input.now,
    })
    .returning()
    .get();
}

export function touchCartRecord(db: Queryable, cartId: string, now: string): void {
  resolveOrm(db)
    .update(carts)
    .set({ lastActivityAt: now, updatedAt: now })
    .where(eq(carts.id, cartId))
    .run();
}

export function getCartLineRecord(
  db: Queryable,
  cartId: string,
  variantId: number,
): { cartId: string; variantId: number; quantity: number } | null {
  const row = resolveOrm(db)
    .select({
      cartId: cartLines.cartId,
      variantId: cartLines.variantId,
      quantity: cartLines.quantity,
    })
    .from(cartLines)
    .where(and(eq(cartLines.cartId, cartId), eq(cartLines.variantId, variantId)))
    .get();
  return row ?? null;
}

export function insertCartLineRecord(
  db: Queryable,
  input: { cartId: string; variantId: number; quantity: number; now: string },
): void {
  resolveOrm(db)
    .insert(cartLines)
    .values({
      cartId: input.cartId,
      variantId: input.variantId,
      quantity: input.quantity,
      createdAt: input.now,
      updatedAt: input.now,
    })
    .run();
}

export function updateCartLineQuantityRecord(
  db: Queryable,
  input: { cartId: string; variantId: number; quantity: number; now: string },
): void {
  resolveOrm(db)
    .update(cartLines)
    .set({ quantity: input.quantity, updatedAt: input.now })
    .where(and(eq(cartLines.cartId, input.cartId), eq(cartLines.variantId, input.variantId)))
    .run();
}

export function deleteCartLineRecord(db: Queryable, cartId: string, variantId: number): void {
  resolveOrm(db)
    .delete(cartLines)
    .where(and(eq(cartLines.cartId, cartId), eq(cartLines.variantId, variantId)))
    .run();
}

export function deleteCartRecord(db: Queryable, cartId: string): void {
  resolveOrm(db).delete(carts).where(eq(carts.id, cartId)).run();
}
