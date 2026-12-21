import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

export const storeSettings = sqliteTable(
  'store_settings',
  {
    id: integer('id').primaryKey(),
    storeName: text('store_name').notNull(),
    currencyCode: text('currency_code').notNull(),
    currencyLocale: text('currency_locale').notNull(),
    deliveryFeeMinor: integer('delivery_fee_minor').notNull(),
    heroEyebrow: text('hero_eyebrow'),
    heroHeadline: text('hero_headline').notNull(),
    heroBody: text('hero_body').notNull(),
    heroImagePath: text('hero_image_path').notNull(),
    heroImageAlt: text('hero_image_alt').notNull(),
    heroCtaLabel: text('hero_cta_label').notNull(),
    heroCtaHref: text('hero_cta_href').notNull(),
    deliverySummary: text('delivery_summary').notNull(),
    returnsSummary: text('returns_summary').notNull(),
    helpDelivery: text('help_delivery').notNull(),
    helpReturns: text('help_returns').notNull(),
    helpPrivacy: text('help_privacy').notNull(),
    helpContact: text('help_contact').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    check('store_settings_id_singleton_check', sql`${table.id} = 1`),
    check('store_settings_delivery_fee_minor_check', sql`${table.deliveryFeeMinor} >= 0`),
    check('store_settings_currency_code_length_check', sql`length(${table.currencyCode}) = 3`),
  ],
);

export const categories = sqliteTable(
  'categories',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    displayOrder: integer('display_order').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    uniqueIndex('categories_slug_unique').on(table.slug),
    index('categories_display_order_name_idx').on(table.displayOrder, table.name),
  ],
);

export const collections = sqliteTable(
  'collections',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    previewImagePath: text('preview_image_path').notNull(),
    previewImageAlt: text('preview_image_alt').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    uniqueIndex('collections_slug_unique').on(table.slug),
    index('collections_created_at_id_idx').on(sql`${table.createdAt} DESC`, sql`${table.id} DESC`),
  ],
);

export const products = sqliteTable(
  'products',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    description: text('description').notNull(),
    priceMinor: integer('price_minor').notNull(),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    isFeatured: integer('is_featured', { mode: 'boolean' }).notNull().default(false),
    displayOrder: integer('display_order').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    uniqueIndex('products_slug_unique').on(table.slug),
    index('products_category_id_idx').on(table.categoryId),
    index('products_is_featured_display_order_name_idx').on(
      table.isFeatured,
      table.displayOrder,
      table.name,
    ),
    index('products_display_order_name_idx').on(table.displayOrder, table.name),
    check('products_price_minor_check', sql`${table.priceMinor} >= 0`),
    check('products_is_featured_check', sql`${table.isFeatured} IN (0, 1)`),
  ],
);

export const collectionProducts = sqliteTable(
  'collection_products',
  {
    collectionId: integer('collection_id')
      .notNull()
      .references(() => collections.id, { onDelete: 'cascade' }),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    position: integer('position').notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.collectionId, table.productId] }),
    index('collection_products_product_id_idx').on(table.productId),
  ],
);

export const productImages = sqliteTable(
  'product_images',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    path: text('path').notNull(),
    altText: text('alt_text').notNull(),
    width: integer('width').notNull(),
    height: integer('height').notNull(),
    position: integer('position').notNull().default(0),
  },
  (table) => [
    uniqueIndex('product_images_product_id_position_unique').on(table.productId, table.position),
    index('product_images_product_id_position_idx').on(table.productId, table.position),
    check('product_images_width_check', sql`${table.width} > 0`),
    check('product_images_height_check', sql`${table.height} > 0`),
  ],
);

export const productVariants = sqliteTable(
  'product_variants',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    size: text('size').notNull(),
    colour: text('colour').notNull(),
    stock: integer('stock').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('product_variants_product_id_idx').on(table.productId),
    uniqueIndex('product_variants_product_id_size_colour_unique').on(
      table.productId,
      table.size,
      table.colour,
    ),
    check('product_variants_stock_check', sql`${table.stock} >= 0`),
  ],
);

export const carts = sqliteTable(
  'carts',
  {
    id: text('id').primaryKey(),
    checkoutToken: text('checkout_token').notNull(),
    createdAt: text('created_at').notNull(),
    lastActivityAt: text('last_activity_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    uniqueIndex('carts_checkout_token_unique').on(table.checkoutToken),
    index('carts_last_activity_at_idx').on(table.lastActivityAt),
  ],
);

export const cartLines = sqliteTable(
  'cart_lines',
  {
    cartId: text('cart_id')
      .notNull()
      .references(() => carts.id, { onDelete: 'cascade' }),
    variantId: integer('variant_id')
      .notNull()
      .references(() => productVariants.id, { onDelete: 'restrict' }),
    quantity: integer('quantity').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.cartId, table.variantId] }),
    index('cart_lines_cart_id_idx').on(table.cartId),
    index('cart_lines_variant_id_idx').on(table.variantId),
    check('cart_lines_quantity_check', sql`${table.quantity} >= 1`),
  ],
);

export const orders = sqliteTable(
  'orders',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    reference: text('reference').notNull(),
    checkoutToken: text('checkout_token').notNull(),
    sourceCartId: text('source_cart_id').notNull(),
    status: text('status').notNull().default('Placed'),
    customerName: text('customer_name').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull(),
    deliveryAddress: text('delivery_address').notNull(),
    subtotalMinor: integer('subtotal_minor').notNull(),
    deliveryFeeMinor: integer('delivery_fee_minor').notNull(),
    totalMinor: integer('total_minor').notNull(),
    paymentMethod: text('payment_method').notNull().default('Cash on Delivery'),
    currencyCode: text('currency_code').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('orders_reference_unique').on(table.reference),
    uniqueIndex('orders_checkout_token_unique').on(table.checkoutToken),
    index('orders_created_at_idx').on(table.createdAt),
    check('orders_status_check', sql`${table.status} IN ('Placed')`),
    check('orders_payment_method_check', sql`${table.paymentMethod} = 'Cash on Delivery'`),
    check('orders_subtotal_minor_check', sql`${table.subtotalMinor} >= 0`),
    check('orders_delivery_fee_minor_check', sql`${table.deliveryFeeMinor} >= 0`),
    check(
      'orders_total_minor_check',
      sql`${table.totalMinor} = ${table.subtotalMinor} + ${table.deliveryFeeMinor}`,
    ),
    check('orders_currency_code_length_check', sql`length(${table.currencyCode}) = 3`),
  ],
);

export const orderItems = sqliteTable(
  'order_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    orderId: integer('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    position: integer('position').notNull().default(0),
    productName: text('product_name').notNull(),
    size: text('size').notNull(),
    colour: text('colour').notNull(),
    unitPriceMinor: integer('unit_price_minor').notNull(),
    quantity: integer('quantity').notNull(),
    lineTotalMinor: integer('line_total_minor').notNull(),
  },
  (table) => [
    index('order_items_order_id_position_idx').on(table.orderId, table.position),
    check('order_items_unit_price_minor_check', sql`${table.unitPriceMinor} >= 0`),
    check('order_items_quantity_check', sql`${table.quantity} >= 1`),
    check(
      'order_items_line_total_minor_check',
      sql`${table.lineTotalMinor} = ${table.unitPriceMinor} * ${table.quantity}`,
    ),
  ],
);

export const rateLimitCounters = sqliteTable(
  'rate_limit_counters',
  {
    key: text('key').primaryKey(),
    windowStart: integer('window_start').notNull(),
    count: integer('count').notNull(),
  },
  (table) => [
    index('rate_limit_counters_window_start_idx').on(table.windowStart),
    check('rate_limit_counters_count_check', sql`${table.count} >= 0`),
  ],
);

export type StoreSettings = typeof storeSettings.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Collection = typeof collections.$inferSelect;
export type CollectionProduct = typeof collectionProducts.$inferSelect;
export type Product = typeof products.$inferSelect;
export type ProductImage = typeof productImages.$inferSelect;
export type ProductVariant = typeof productVariants.$inferSelect;
export type Cart = typeof carts.$inferSelect;
export type CartLine = typeof cartLines.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type RateLimitCounter = typeof rateLimitCounters.$inferSelect;
