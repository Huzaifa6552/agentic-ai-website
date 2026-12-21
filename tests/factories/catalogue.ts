import type { AppDatabase } from '@/db/client';
import {
  categories,
  collections,
  collectionProducts,
  products,
  productImages,
  productVariants,
  type Category,
  type Collection,
  type CollectionProduct,
  type Product,
  type ProductImage,
  type ProductVariant,
} from '@/db/schema';

export const FACTORY_TIMESTAMP = '2026-12-20T10:00:00.000Z';

let categorySequence = 0;
let collectionSequence = 0;
let productSequence = 0;
let imageSequence = 0;
let variantSequence = 0;

export function resetCatalogueFactorySequences(): void {
  categorySequence = 0;
  collectionSequence = 0;
  productSequence = 0;
  imageSequence = 0;
  variantSequence = 0;
}

export function buildCategory(
  overrides: Partial<typeof categories.$inferInsert> = {},
): typeof categories.$inferInsert {
  categorySequence += 1;
  const sequence = categorySequence;
  return {
    slug: `category-${sequence}`,
    name: `Category ${sequence}`,
    description: `Description for category ${sequence}.`,
    displayOrder: sequence,
    createdAt: FACTORY_TIMESTAMP,
    updatedAt: FACTORY_TIMESTAMP,
    ...overrides,
  };
}

export function createCategory(
  db: AppDatabase,
  overrides: Partial<typeof categories.$inferInsert> = {},
): Category {
  const row = db.orm.insert(categories).values(buildCategory(overrides)).returning().get();
  return row;
}

export function buildCollection(
  overrides: Partial<typeof collections.$inferInsert> = {},
): typeof collections.$inferInsert {
  collectionSequence += 1;
  const sequence = collectionSequence;
  return {
    slug: `collection-${sequence}`,
    name: `Collection ${sequence}`,
    description: `Description for collection ${sequence}.`,
    previewImagePath: `/images/collections/collection-${sequence}.webp`,
    previewImageAlt: `Preview image for collection ${sequence}`,
    createdAt: FACTORY_TIMESTAMP,
    updatedAt: FACTORY_TIMESTAMP,
    ...overrides,
  };
}

export function createCollection(
  db: AppDatabase,
  overrides: Partial<typeof collections.$inferInsert> = {},
): Collection {
  return db.orm.insert(collections).values(buildCollection(overrides)).returning().get();
}

export function buildProduct(
  overrides: Partial<typeof products.$inferInsert> = {},
): typeof products.$inferInsert {
  productSequence += 1;
  const sequence = productSequence;
  return {
    slug: `product-${sequence}`,
    name: `Product ${sequence}`,
    description: `Description for product ${sequence}.`,
    priceMinor: 2400,
    isFeatured: false,
    displayOrder: sequence,
    createdAt: FACTORY_TIMESTAMP,
    updatedAt: FACTORY_TIMESTAMP,
    ...overrides,
  } as typeof products.$inferInsert;
}

export function createProduct(
  db: AppDatabase,
  overrides: Partial<typeof products.$inferInsert> = {},
): Product {
  const values = buildProduct(overrides);
  if (values.categoryId === undefined) {
    const category = createCategory(db);
    values.categoryId = category.id;
  }
  return db.orm.insert(products).values(values).returning().get();
}

export function buildProductImage(
  productId: number,
  overrides: Partial<typeof productImages.$inferInsert> = {},
): typeof productImages.$inferInsert {
  imageSequence += 1;
  const sequence = imageSequence;
  return {
    productId,
    path: `/images/products/factory-product-${sequence}.webp`,
    altText: `Factory product image ${sequence}`,
    width: 800,
    height: 1000,
    position: sequence - 1,
    ...overrides,
  };
}

export function createProductImage(
  db: AppDatabase,
  productId: number,
  overrides: Partial<typeof productImages.$inferInsert> = {},
): ProductImage {
  return db.orm
    .insert(productImages)
    .values(buildProductImage(productId, overrides))
    .returning()
    .get();
}

export function buildVariant(
  productId: number,
  overrides: Partial<typeof productVariants.$inferInsert> = {},
): typeof productVariants.$inferInsert {
  variantSequence += 1;
  const sequence = variantSequence;
  return {
    productId,
    size: sequence === 1 ? 'M' : `M-${sequence}`,
    colour: 'Ecru',
    stock: 3,
    createdAt: FACTORY_TIMESTAMP,
    updatedAt: FACTORY_TIMESTAMP,
    ...overrides,
  };
}

export function createVariant(
  db: AppDatabase,
  productId: number,
  overrides: Partial<typeof productVariants.$inferInsert> = {},
): ProductVariant {
  return db.orm
    .insert(productVariants)
    .values(buildVariant(productId, overrides))
    .returning()
    .get();
}

export function createCollectionProduct(
  db: AppDatabase,
  collectionId: number,
  productId: number,
  position = 0,
): CollectionProduct {
  return db.orm
    .insert(collectionProducts)
    .values({ collectionId, productId, position })
    .returning()
    .get();
}
