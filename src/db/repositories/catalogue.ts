import { asc, desc, eq, inArray, sql } from 'drizzle-orm';
import {
  categories,
  collections,
  collectionProducts,
  products,
  productImages,
  productVariants,
} from '../schema';
import { resolveOrm, type Queryable } from './queryable';

export interface ProductImageSummary {
  path: string;
  altText: string;
  width: number;
  height: number;
}

export interface ProductSummary {
  id: number;
  slug: string;
  name: string;
  description: string;
  priceMinor: number;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  isFeatured: boolean;
  displayOrder: number;
  image: ProductImageSummary | null;
  inStock: boolean;
  totalStock: number;
}

export interface ProductDetailImage extends ProductImageSummary {
  id: number;
  position: number;
}

export interface ProductDetailVariant {
  id: number;
  size: string;
  colour: string;
  stock: number;
}

export interface ProductDetail extends ProductSummary {
  images: ProductDetailImage[];
  variants: ProductDetailVariant[];
}

export interface ActiveCategory {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  displayOrder: number;
}

export interface CollectionSummary {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  previewImagePath: string;
  previewImageAlt: string;
  createdAt: string;
}

export interface LatestCollection {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  previewImagePath: string;
  previewImageAlt: string;
  createdAt: string;
}

const PRODUCT_SUMMARY_COLUMNS = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  description: products.description,
  priceMinor: products.priceMinor,
  categoryId: products.categoryId,
  categoryName: categories.name,
  categorySlug: categories.slug,
  isFeatured: products.isFeatured,
  displayOrder: products.displayOrder,
} as const;

type ProductSummaryRow = {
  id: number;
  slug: string;
  name: string;
  description: string;
  priceMinor: number;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  isFeatured: boolean;
  displayOrder: number;
};

type Orm = ReturnType<typeof resolveOrm>;

function loadSummaries(orm: Orm, rows: ProductSummaryRow[]): ProductSummary[] {
  if (rows.length === 0) return [];
  const productIds = rows.map((row) => row.id);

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

  const mainImages = new Map<number, ProductImageSummary>();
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

  const stockRows = orm
    .select({ productId: productVariants.productId, stock: productVariants.stock })
    .from(productVariants)
    .where(inArray(productVariants.productId, productIds))
    .all();

  const stockByProduct = new Map<number, number>();
  for (const variant of stockRows) {
    stockByProduct.set(
      variant.productId,
      (stockByProduct.get(variant.productId) ?? 0) + variant.stock,
    );
  }

  return rows.map((row) => {
    const totalStock = stockByProduct.get(row.id) ?? 0;
    return {
      ...row,
      image: mainImages.get(row.id) ?? null,
      inStock: totalStock > 0,
      totalStock,
    };
  });
}

function normalizeLimit(limit: number, fallback: number, maximum: number): number {
  if (!Number.isFinite(limit)) return fallback;
  return Math.min(Math.max(Math.trunc(limit), 0), maximum);
}

export function getActiveCategories(db: Queryable): ActiveCategory[] {
  const orm = resolveOrm(db);
  const rows = orm
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      description: categories.description,
      displayOrder: categories.displayOrder,
    })
    .from(categories)
    .where(sql`EXISTS (SELECT 1 FROM ${products} WHERE ${products.categoryId} = ${categories.id})`)
    .groupBy(categories.id)
    .orderBy(asc(categories.displayOrder), sql`lower(${categories.name}) asc`)
    .all();
  return rows;
}

export function getLatestCollections(db: Queryable, limit = 3): LatestCollection[] {
  const orm = resolveOrm(db);
  const safeLimit = normalizeLimit(limit, 3, 100);
  if (safeLimit === 0) return [];

  return orm
    .select({
      id: collections.id,
      slug: collections.slug,
      name: collections.name,
      description: collections.description,
      previewImagePath: collections.previewImagePath,
      previewImageAlt: collections.previewImageAlt,
      createdAt: collections.createdAt,
    })
    .from(collections)
    .where(
      sql`EXISTS (SELECT 1 FROM ${collectionProducts} WHERE ${collectionProducts.collectionId} = ${collections.id})`,
    )
    .orderBy(desc(collections.createdAt), desc(collections.id))
    .limit(safeLimit)
    .all();
}

export function getAllCollections(db: Queryable): CollectionSummary[] {
  const orm = resolveOrm(db);
  return orm
    .select({
      id: collections.id,
      slug: collections.slug,
      name: collections.name,
      description: collections.description,
      previewImagePath: collections.previewImagePath,
      previewImageAlt: collections.previewImageAlt,
      createdAt: collections.createdAt,
    })
    .from(collections)
    .orderBy(sql`lower(${collections.name}) asc`, asc(collections.id))
    .all();
}

export function getCollectionBySlug(db: Queryable, slug: string): CollectionSummary | null {
  if (typeof slug !== 'string' || slug.trim() === '') return null;
  const orm = resolveOrm(db);
  const row = orm
    .select({
      id: collections.id,
      slug: collections.slug,
      name: collections.name,
      description: collections.description,
      previewImagePath: collections.previewImagePath,
      previewImageAlt: collections.previewImageAlt,
      createdAt: collections.createdAt,
    })
    .from(collections)
    .where(eq(collections.slug, slug))
    .get();
  return row ?? null;
}

export function getCollectionProductIds(db: Queryable, collectionId: number): number[] {
  if (!Number.isInteger(collectionId) || collectionId <= 0) return [];
  const orm = resolveOrm(db);
  return orm
    .select({ productId: collectionProducts.productId })
    .from(collectionProducts)
    .where(eq(collectionProducts.collectionId, collectionId))
    .orderBy(asc(collectionProducts.position), asc(collectionProducts.productId))
    .all()
    .map((row) => row.productId);
}

export function getFeaturedProducts(db: Queryable, limit = 8): ProductSummary[] {
  const orm = resolveOrm(db);
  const safeLimit = normalizeLimit(limit, 8, 8);
  if (safeLimit === 0) return [];

  const rows = orm
    .select(PRODUCT_SUMMARY_COLUMNS)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(eq(products.isFeatured, true))
    .orderBy(asc(products.displayOrder), sql`lower(${products.name}) asc`, asc(products.id))
    .limit(safeLimit)
    .all();

  return loadSummaries(orm, rows);
}

export function getCatalogueProducts(db: Queryable): ProductSummary[] {
  const orm = resolveOrm(db);
  const rows = orm
    .select(PRODUCT_SUMMARY_COLUMNS)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .orderBy(asc(products.displayOrder), sql`lower(${products.name}) asc`, asc(products.id))
    .all();

  return loadSummaries(orm, rows);
}

export function getProductBySlug(db: Queryable, slug: string): ProductDetail | null {
  if (typeof slug !== 'string' || slug.trim() === '') return null;
  const orm = resolveOrm(db);

  const row = orm
    .select(PRODUCT_SUMMARY_COLUMNS)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(eq(products.slug, slug))
    .get();
  if (!row) return null;

  const images = orm
    .select({
      id: productImages.id,
      path: productImages.path,
      altText: productImages.altText,
      width: productImages.width,
      height: productImages.height,
      position: productImages.position,
    })
    .from(productImages)
    .where(eq(productImages.productId, row.id))
    .orderBy(asc(productImages.position), asc(productImages.id))
    .all();

  const variants = orm
    .select({
      id: productVariants.id,
      size: productVariants.size,
      colour: productVariants.colour,
      stock: productVariants.stock,
    })
    .from(productVariants)
    .where(eq(productVariants.productId, row.id))
    .orderBy(asc(productVariants.id))
    .all();

  const summary = loadSummaries(orm, [row])[0];
  if (!summary) return null;

  return {
    ...summary,
    images,
    variants,
  };
}
