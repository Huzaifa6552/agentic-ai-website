import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { getServerEnv } from '../lib/env';
import { createDatabase, type AppDatabase } from './client';

interface SeedImage {
  path: string;
  altText: string;
  width: number;
  height: number;
  position: number;
}

interface SeedVariant {
  size: string;
  colour: string;
  stock: number;
}

interface SeedProduct {
  slug: string;
  categorySlug: 'women' | 'men' | 'accessories' | 'footwear';
  name: string;
  description: string;
  priceMinor: number;
  isFeatured: boolean;
  displayOrder: number;
  images: SeedImage[];
  variants: SeedVariant[];
}

interface SeedCollection {
  slug: string;
  name: string;
  description: string;
  previewImagePath: string;
  previewImageAlt: string;
  createdAt: string;
  members: Array<{ productSlug: string; position: number }>;
}

const SEED_TIMESTAMP = '2026-12-20T09:00:00.000Z';
const CATEGORY_TIMESTAMP = '2026-11-01T08:00:00.000Z';
const PRODUCT_TIMESTAMP = '2026-11-20T09:00:00.000Z';

const PRODUCT_IMAGE_WIDTH = 800;
const PRODUCT_IMAGE_HEIGHT = 1000;

function productImage(slug: string, altText: string, suffix = '', position = 0): SeedImage {
  return {
    path: `/images/products/${slug}${suffix}.webp`,
    altText,
    width: PRODUCT_IMAGE_WIDTH,
    height: PRODUCT_IMAGE_HEIGHT,
    position,
  };
}

const CATEGORIES = [
  {
    slug: 'women',
    name: 'Women',
    description: 'Thoughtful layers, easy essentials and everyday pieces for women.',
    displayOrder: 1,
  },
  {
    slug: 'men',
    name: 'Men',
    description: 'Relaxed shirts, hard-working trousers and easy outerwear for men.',
    displayOrder: 2,
  },
  {
    slug: 'accessories',
    name: 'Accessories',
    description: 'Scarves, belts, bags and hats that finish an outfit.',
    displayOrder: 3,
  },
  {
    slug: 'footwear',
    name: 'Footwear',
    description: 'Loafers, sneakers and boots made for everyday wear.',
    displayOrder: 4,
  },
] as const;

const COLLECTIONS: SeedCollection[] = [
  {
    slug: 'new-season-essentials',
    name: 'New Season Essentials',
    description: 'Fresh layers and warm neutrals for the new season.',
    previewImagePath: '/images/collections/new-season-essentials.webp',
    previewImageAlt: 'A linen shirt, navy trousers and a camel cardigan arranged together.',
    createdAt: '2026-11-29T09:00:00.000Z',
    members: [
      { productSlug: 'tailored-linen-shirt', position: 0 },
      { productSlug: 'relaxed-fit-organic-cotton-overshirt', position: 1 },
      { productSlug: 'merino-wool-cardigan', position: 2 },
      { productSlug: 'heritage-knit-scarf', position: 3 },
    ],
  },
  {
    slug: 'weekend-edit',
    name: 'Weekend Edit',
    description: 'Relaxed overshirts, soft tees and easy sneakers for slower days.',
    previewImagePath: '/images/collections/weekend-edit.webp',
    previewImageAlt: 'An olive overshirt, ecru tee and canvas sneaker arranged as a flat-lay.',
    createdAt: '2026-11-15T09:00:00.000Z',
    members: [
      { productSlug: 'tailored-linen-shirt', position: 0 },
      { productSlug: 'relaxed-oxford-shirt', position: 1 },
      { productSlug: 'brushed-cotton-chinos', position: 2 },
      { productSlug: 'canvas-sneakers', position: 3 },
      { productSlug: 'everyday-leather-belt', position: 4 },
    ],
  },
  {
    slug: 'timeless-basics',
    name: 'Timeless Basics',
    description: 'The hardest-working pieces in a wardrobe, chosen to last.',
    previewImagePath: '/images/collections/timeless-basics.webp',
    previewImageAlt: 'A charcoal jacket, tan tee and brown loafers laid side by side.',
    createdAt: '2026-11-01T09:00:00.000Z',
    members: [
      { productSlug: 'essential-cotton-tee', position: 0 },
      { productSlug: 'classic-crew-tee', position: 1 },
      { productSlug: 'quilted-field-jacket', position: 2 },
      { productSlug: 'everyday-leather-belt', position: 3 },
      { productSlug: 'leather-loafers', position: 4 },
      { productSlug: 'canvas-tote-bag', position: 5 },
    ],
  },
];

const PRODUCTS: SeedProduct[] = [
  {
    slug: 'tailored-linen-shirt',
    categorySlug: 'women',
    name: 'Tailored Linen Shirt',
    description:
      'Cut from breathable European linen with a softly structured collar, a relaxed-but-polished fit and mother-of-pearl buttons. An easy layer for warm days and cooler evenings alike.',
    priceMinor: 2400,
    isFeatured: true,
    displayOrder: 1,
    images: [
      productImage('tailored-linen-shirt', 'Ecru tailored linen shirt shown from the front'),
      productImage(
        'tailored-linen-shirt',
        'Close-up of the linen shirt collar and mother-of-pearl buttons',
        '-detail',
        1,
      ),
      productImage(
        'tailored-linen-shirt',
        'Back view of the tailored linen shirt with a curved yoke seam',
        '-back',
        2,
      ),
    ],
    variants: [
      { size: 'S', colour: 'Ecru', stock: 4 },
      { size: 'M', colour: 'Ecru', stock: 6 },
      { size: 'L', colour: 'Ecru', stock: 0 },
      { size: 'XL', colour: 'Ecru', stock: 2 },
      { size: 'S', colour: 'Navy', stock: 0 },
      { size: 'M', colour: 'Navy', stock: 3 },
      { size: 'L', colour: 'Navy', stock: 5 },
      { size: 'XL', colour: 'Navy', stock: 0 },
    ],
  },
  {
    slug: 'essential-cotton-tee',
    categorySlug: 'women',
    name: 'Essential Cotton Tee',
    description:
      'An everyday crew-neck tee in soft organic cotton jersey with a clean neckline and a gently relaxed shape that layers easily.',
    priceMinor: 1800,
    isFeatured: true,
    displayOrder: 2,
    images: [
      productImage('essential-cotton-tee', 'White essential cotton tee shown from the front'),
    ],
    variants: [
      { size: 'XS', colour: 'White', stock: 2 },
      { size: 'S', colour: 'White', stock: 5 },
      { size: 'M', colour: 'White', stock: 6 },
      { size: 'L', colour: 'White', stock: 3 },
      { size: 'XS', colour: 'Black', stock: 1 },
      { size: 'S', colour: 'Black', stock: 3 },
      { size: 'M', colour: 'Black', stock: 4 },
      { size: 'L', colour: 'Black', stock: 2 },
    ],
  },
  {
    slug: 'relaxed-fit-organic-cotton-overshirt',
    categorySlug: 'women',
    name: 'Relaxed-Fit Organic Cotton Overshirt with Contrast Stitching',
    description:
      'A relaxed-fit overshirt cut from heavyweight organic cotton twill and finished with contrast stitching along the seams, cuffs and patch pockets. Designed to layer over tees and knits, it softens with every wash and works as an easy extra layer through spring, summer and early autumn. The boxy shape sits comfortably over a jumper while the curved hem keeps the silhouette neat when worn open.',
    priceMinor: 4200,
    isFeatured: true,
    displayOrder: 3,
    images: [
      productImage(
        'relaxed-fit-organic-cotton-overshirt',
        'Sand organic cotton overshirt with contrast stitching shown from the front',
      ),
    ],
    variants: [
      { size: 'S', colour: 'Sand', stock: 3 },
      { size: 'M', colour: 'Sand', stock: 5 },
      { size: 'L', colour: 'Sand', stock: 2 },
      { size: 'S', colour: 'Olive', stock: 0 },
      { size: 'M', colour: 'Olive', stock: 4 },
      { size: 'L', colour: 'Olive', stock: 3 },
    ],
  },
  {
    slug: 'pleated-midi-skirt',
    categorySlug: 'women',
    name: 'Pleated Midi Skirt',
    description:
      'A fluid pleated midi skirt with a comfortable elasticated back waist and a swingy shape that moves effortlessly from desk to dinner.',
    priceMinor: 3200,
    isFeatured: false,
    displayOrder: 4,
    images: [productImage('pleated-midi-skirt', 'Black pleated midi skirt shown from the front')],
    variants: [
      { size: 'UK 8', colour: 'Black', stock: 2 },
      { size: 'UK 10', colour: 'Black', stock: 4 },
      { size: 'UK 12', colour: 'Black', stock: 3 },
      { size: 'UK 14', colour: 'Black', stock: 1 },
      { size: 'UK 8', colour: 'Bottle Green', stock: 1 },
      { size: 'UK 10', colour: 'Bottle Green', stock: 2 },
      { size: 'UK 12', colour: 'Bottle Green', stock: 0 },
      { size: 'UK 14', colour: 'Bottle Green', stock: 2 },
    ],
  },
  {
    slug: 'merino-wool-cardigan',
    categorySlug: 'women',
    name: 'Merino Wool Cardigan',
    description:
      'Knitted from fine merino wool with a soft hand-feel, a classic V-neck and horn-look buttons. Light enough to layer and warm enough for cool mornings.',
    priceMinor: 3800,
    isFeatured: false,
    displayOrder: 5,
    images: [
      productImage(
        'merino-wool-cardigan',
        'Oatmeal merino wool cardigan shown buttoned on a hanger',
      ),
    ],
    variants: [
      { size: 'XS', colour: 'Oatmeal', stock: 2 },
      { size: 'S', colour: 'Oatmeal', stock: 4 },
      { size: 'M', colour: 'Oatmeal', stock: 3 },
      { size: 'L', colour: 'Oatmeal', stock: 1 },
      { size: 'XS', colour: 'Charcoal', stock: 1 },
      { size: 'S', colour: 'Charcoal', stock: 3 },
      { size: 'M', colour: 'Charcoal', stock: 2 },
      { size: 'L', colour: 'Charcoal', stock: 0 },
    ],
  },
  {
    slug: 'classic-crew-tee',
    categorySlug: 'men',
    name: 'Classic Crew Tee',
    description:
      'Our classic crew-neck tee in mid-weight combed cotton, cut with a regular fit and a ribbed collar that keeps its shape wash after wash.',
    priceMinor: 1800,
    isFeatured: false,
    displayOrder: 6,
    images: [productImage('classic-crew-tee', 'Navy classic crew tee shown from the front')],
    variants: [
      { size: 'S', colour: 'Navy', stock: 3 },
      { size: 'M', colour: 'Navy', stock: 6 },
      { size: 'L', colour: 'Navy', stock: 4 },
      { size: 'XL', colour: 'Navy', stock: 2 },
      { size: 'S', colour: 'White', stock: 2 },
      { size: 'M', colour: 'White', stock: 5 },
      { size: 'L', colour: 'White', stock: 3 },
      { size: 'XL', colour: 'White', stock: 1 },
    ],
  },
  {
    slug: 'relaxed-oxford-shirt',
    categorySlug: 'men',
    name: 'Relaxed Oxford Shirt',
    description:
      'A softly relaxed Oxford shirt woven from breathable cotton with a button-down collar, curved hem and a gently tailored fit.',
    priceMinor: 2600,
    isFeatured: true,
    displayOrder: 7,
    images: [
      productImage('relaxed-oxford-shirt', 'Sky blue relaxed Oxford shirt shown from the front'),
    ],
    variants: [
      { size: 'S', colour: 'Sky Blue', stock: 2 },
      { size: 'M', colour: 'Sky Blue', stock: 5 },
      { size: 'L', colour: 'Sky Blue', stock: 4 },
      { size: 'XL', colour: 'Sky Blue', stock: 1 },
      { size: 'S', colour: 'White', stock: 3 },
      { size: 'M', colour: 'White', stock: 4 },
      { size: 'L', colour: 'White', stock: 2 },
      { size: 'XL', colour: 'White', stock: 0 },
    ],
  },
  {
    slug: 'brushed-cotton-chinos',
    categorySlug: 'men',
    name: 'Brushed Cotton Chinos',
    description:
      'Everyday chinos in brushed cotton twill with a comfortable mid-rise, slant pockets and a clean straight leg that works with trainers or loafers.',
    priceMinor: 2900,
    isFeatured: false,
    displayOrder: 8,
    images: [
      productImage(
        'brushed-cotton-chinos',
        'Stone brushed cotton chinos shown flat from the front',
      ),
    ],
    variants: [
      { size: '30', colour: 'Stone', stock: 2 },
      { size: '32', colour: 'Stone', stock: 4 },
      { size: '34', colour: 'Stone', stock: 5 },
      { size: '36', colour: 'Stone', stock: 2 },
      { size: '30', colour: 'Navy', stock: 1 },
      { size: '32', colour: 'Navy', stock: 3 },
      { size: '34', colour: 'Navy', stock: 0 },
      { size: '36', colour: 'Navy', stock: 2 },
    ],
  },
  {
    slug: 'quilted-field-jacket',
    categorySlug: 'men',
    name: 'Quilted Field Jacket',
    description:
      'A diamond-quilted field jacket with a corduroy collar, roomy patch pockets and a zip-and-snap front. Warm, practical and easy to layer over knitwear when the temperature drops.',
    priceMinor: 5400,
    isFeatured: true,
    displayOrder: 9,
    images: [
      productImage('quilted-field-jacket', 'Olive quilted field jacket shown from the front'),
    ],
    variants: [
      { size: 'S', colour: 'Olive', stock: 1 },
      { size: 'M', colour: 'Olive', stock: 3 },
      { size: 'L', colour: 'Olive', stock: 2 },
      { size: 'XL', colour: 'Olive', stock: 1 },
      { size: 'S', colour: 'Navy', stock: 0 },
      { size: 'M', colour: 'Navy', stock: 2 },
      { size: 'L', colour: 'Navy', stock: 2 },
      { size: 'XL', colour: 'Navy', stock: 1 },
    ],
  },
  {
    slug: 'heritage-knit-scarf',
    categorySlug: 'accessories',
    name: 'Heritage Knit Scarf',
    description:
      'A generously sized heritage scarf knitted in a soft lambswool blend with a subtle rib and hand-tied fringe. A timeless finishing layer for cold-weather coats.',
    priceMinor: 1200,
    isFeatured: false,
    displayOrder: 10,
    images: [
      productImage(
        'heritage-knit-scarf',
        'Rust heritage knit scarf with fringed ends laid out flat',
      ),
    ],
    variants: [
      { size: 'One Size', colour: 'Rust', stock: 0 },
      { size: 'One Size', colour: 'Forest', stock: 0 },
    ],
  },
  {
    slug: 'everyday-leather-belt',
    categorySlug: 'accessories',
    name: 'Everyday Leather Belt',
    description:
      'A full-grain leather belt with a brushed brass buckle and hand-painted edges, designed to look better with wear and work with both denim and chinos.',
    priceMinor: 1500,
    isFeatured: false,
    displayOrder: 11,
    images: [
      productImage(
        'everyday-leather-belt',
        'Black leather belt with a brushed brass buckle coiled on a neutral surface',
      ),
    ],
    variants: [{ size: 'One Size', colour: 'Black', stock: 6 }],
  },
  {
    slug: 'canvas-tote-bag',
    categorySlug: 'accessories',
    name: 'Canvas Tote Bag',
    description:
      'A roomy cotton canvas tote with long shoulder straps, a reinforced base and an inside pocket, made for markets, commutes and weekend trips.',
    priceMinor: 1600,
    isFeatured: false,
    displayOrder: 12,
    images: [
      productImage('canvas-tote-bag', 'Ecru canvas tote bag with long handles standing upright'),
    ],
    variants: [{ size: 'One Size', colour: 'Ecru', stock: 8 }],
  },
  {
    slug: 'ribbed-wool-beanie',
    categorySlug: 'accessories',
    name: 'Ribbed Wool Beanie',
    description:
      'A chunky rib-knit beanie in a soft wool blend with a deep folded brim and a tonal pom-pom, designed to keep ears warm without the itch.',
    priceMinor: 1100,
    isFeatured: false,
    displayOrder: 13,
    images: [
      productImage('ribbed-wool-beanie', 'Berry ribbed wool beanie with a folded brim and pom-pom'),
    ],
    variants: [{ size: 'One Size', colour: 'Berry', stock: 7 }],
  },
  {
    slug: 'leather-loafers',
    categorySlug: 'footwear',
    name: 'Leather Loafers',
    description:
      'Hand-finished leather loafers with a classic penny strap, leather lining and a low stacked heel. Smart enough for the office and easy with rolled chinos at the weekend.',
    priceMinor: 6500,
    isFeatured: true,
    displayOrder: 14,
    images: [
      productImage('leather-loafers', 'Brown leather penny loafers shown as a pair from above'),
    ],
    variants: [
      { size: 'UK 6', colour: 'Brown', stock: 2 },
      { size: 'UK 7', colour: 'Brown', stock: 3 },
      { size: 'UK 8', colour: 'Brown', stock: 4 },
      { size: 'UK 9', colour: 'Brown', stock: 2 },
      { size: 'UK 10', colour: 'Brown', stock: 0 },
      { size: 'UK 6', colour: 'Black', stock: 1 },
      { size: 'UK 7', colour: 'Black', stock: 2 },
      { size: 'UK 8', colour: 'Black', stock: 3 },
      { size: 'UK 9', colour: 'Black', stock: 1 },
      { size: 'UK 10', colour: 'Black', stock: 0 },
    ],
  },
  {
    slug: 'canvas-sneakers',
    categorySlug: 'footwear',
    name: 'Canvas Sneakers',
    description:
      'Low-top organic canvas trainers with a cushioned recycled rubber sole, metal eyelets and cotton laces. A relaxed everyday shoe that goes with everything.',
    priceMinor: 2800,
    isFeatured: false,
    displayOrder: 15,
    images: [
      productImage('canvas-sneakers', 'Ecru canvas low-top sneakers shown as a pair from the side'),
    ],
    variants: [
      { size: 'UK 5', colour: 'Ecru', stock: 2 },
      { size: 'UK 6', colour: 'Ecru', stock: 4 },
      { size: 'UK 7', colour: 'Ecru', stock: 5 },
      { size: 'UK 8', colour: 'Ecru', stock: 4 },
      { size: 'UK 9', colour: 'Ecru', stock: 3 },
      { size: 'UK 10', colour: 'Ecru', stock: 1 },
      { size: 'UK 5', colour: 'Navy', stock: 1 },
      { size: 'UK 6', colour: 'Navy', stock: 3 },
      { size: 'UK 7', colour: 'Navy', stock: 4 },
      { size: 'UK 8', colour: 'Navy', stock: 2 },
      { size: 'UK 9', colour: 'Navy', stock: 2 },
      { size: 'UK 10', colour: 'Navy', stock: 0 },
    ],
  },
  {
    slug: 'suede-chelsea-boots',
    categorySlug: 'footwear',
    name: 'Suede Chelsea Boots',
    description:
      'Water-resistant suede Chelsea boots with elastic side panels, pull tabs and a durable rubber sole. A versatile cold-weather boot that works with tailoring and denim alike.',
    priceMinor: 7200,
    isFeatured: false,
    displayOrder: 16,
    images: [
      productImage('suede-chelsea-boots', 'Tan suede Chelsea boots shown as a pair from the side'),
    ],
    variants: [
      { size: 'UK 6', colour: 'Tan', stock: 1 },
      { size: 'UK 7', colour: 'Tan', stock: 3 },
      { size: 'UK 8', colour: 'Tan', stock: 2 },
      { size: 'UK 9', colour: 'Tan', stock: 2 },
      { size: 'UK 10', colour: 'Tan', stock: 1 },
      { size: 'UK 6', colour: 'Dark Brown', stock: 0 },
      { size: 'UK 7', colour: 'Dark Brown', stock: 2 },
      { size: 'UK 8', colour: 'Dark Brown', stock: 3 },
      { size: 'UK 9', colour: 'Dark Brown', stock: 1 },
      { size: 'UK 10', colour: 'Dark Brown', stock: 1 },
    ],
  },
];

export function seedDatabase(connection: AppDatabase): void {
  const sqlite = connection.sqlite;

  const run = sqlite.transaction(() => {
    sqlite
      .prepare(
        `INSERT INTO store_settings (
          id, store_name, currency_code, currency_locale, delivery_fee_minor,
          hero_eyebrow, hero_headline, hero_body, hero_image_path, hero_image_alt,
          hero_cta_label, hero_cta_href, delivery_summary, returns_summary,
          help_delivery, help_returns, help_privacy, help_contact, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          store_name = excluded.store_name,
          currency_code = excluded.currency_code,
          currency_locale = excluded.currency_locale,
          delivery_fee_minor = excluded.delivery_fee_minor,
          hero_eyebrow = excluded.hero_eyebrow,
          hero_headline = excluded.hero_headline,
          hero_body = excluded.hero_body,
          hero_image_path = excluded.hero_image_path,
          hero_image_alt = excluded.hero_image_alt,
          hero_cta_label = excluded.hero_cta_label,
          hero_cta_href = excluded.hero_cta_href,
          delivery_summary = excluded.delivery_summary,
          returns_summary = excluded.returns_summary,
          help_delivery = excluded.help_delivery,
          help_returns = excluded.help_returns,
          help_privacy = excluded.help_privacy,
          help_contact = excluded.help_contact,
          updated_at = excluded.updated_at`,
      )
      .run(
        1,
        'Atelier North',
        'GBP',
        'en-GB',
        499,
        'New season edit',
        'Quiet pieces, made for every day.',
        'Discover natural fibres, thoughtful cuts and timeless colour in our new-season edit of shirts, knits and everyday shoes.',
        '/images/hero/hero.webp',
        'An editorial arrangement of a terracotta overshirt and navy trousers in warm neutral tones',
        'Shop the collection',
        '/catalogue',
        'Flat £4.99 delivery on every order, paid by Cash on Delivery.',
        'Not quite right? Return unworn items within 30 days.',
        'Delivery is a flat £4.99 on every order in the UK. Every order is paid by Cash on Delivery, so you pay when your parcel arrives.',
        'If something is not right, return unworn items in their original packaging within 30 days and we will help you find the right size or colour.',
        'We only collect the details you give us at checkout, such as your name, email, phone number and delivery address, and use them to fulfil your order. We never store payment card details or sell your information.',
        'Need a hand with an order or a sizing question? Email hello@ateliernorth.example and we will get back to you within one working day.',
        SEED_TIMESTAMP,
      );

    const categoryIds = new Map<string, number>();
    for (const category of CATEGORIES) {
      const row = sqlite
        .prepare(
          `INSERT INTO categories (slug, name, description, display_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(slug) DO UPDATE SET
             name = excluded.name,
             description = excluded.description,
             display_order = excluded.display_order,
             updated_at = excluded.updated_at
           RETURNING id`,
        )
        .get(
          category.slug,
          category.name,
          category.description,
          category.displayOrder,
          CATEGORY_TIMESTAMP,
          SEED_TIMESTAMP,
        ) as { id: number };
      categoryIds.set(category.slug, row.id);
    }

    const collectionIds = new Map<string, number>();
    for (const collection of COLLECTIONS) {
      const row = sqlite
        .prepare(
          `INSERT INTO collections (
             slug, name, description, preview_image_path, preview_image_alt, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(slug) DO UPDATE SET
             name = excluded.name,
             description = excluded.description,
             preview_image_path = excluded.preview_image_path,
             preview_image_alt = excluded.preview_image_alt,
             created_at = excluded.created_at,
             updated_at = excluded.updated_at
           RETURNING id`,
        )
        .get(
          collection.slug,
          collection.name,
          collection.description,
          collection.previewImagePath,
          collection.previewImageAlt,
          collection.createdAt,
          SEED_TIMESTAMP,
        ) as { id: number };
      collectionIds.set(collection.slug, row.id);
    }

    const productIds = new Map<string, number>();
    for (const product of PRODUCTS) {
      const categoryId = categoryIds.get(product.categorySlug);
      if (categoryId === undefined) {
        throw new Error(`Missing seed category: ${product.categorySlug}`);
      }

      const row = sqlite
        .prepare(
          `INSERT INTO products (
             slug, name, description, price_minor, category_id, is_featured,
             display_order, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(slug) DO UPDATE SET
             name = excluded.name,
             description = excluded.description,
             price_minor = excluded.price_minor,
             category_id = excluded.category_id,
             is_featured = excluded.is_featured,
             display_order = excluded.display_order,
             updated_at = excluded.updated_at
           RETURNING id`,
        )
        .get(
          product.slug,
          product.name,
          product.description,
          product.priceMinor,
          categoryId,
          product.isFeatured ? 1 : 0,
          product.displayOrder,
          PRODUCT_TIMESTAMP,
          SEED_TIMESTAMP,
        ) as { id: number };
      productIds.set(product.slug, row.id);

      const upsertImage = sqlite.prepare(
        `INSERT INTO product_images (product_id, path, alt_text, width, height, position)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(product_id, position) DO UPDATE SET
           path = excluded.path,
           alt_text = excluded.alt_text,
           width = excluded.width,
           height = excluded.height`,
      );
      for (const image of product.images) {
        upsertImage.run(
          row.id,
          image.path,
          image.altText,
          image.width,
          image.height,
          image.position,
        );
      }

      const upsertVariant = sqlite.prepare(
        `INSERT INTO product_variants (product_id, size, colour, stock, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(product_id, size, colour) DO UPDATE SET
           stock = excluded.stock,
           updated_at = excluded.updated_at`,
      );
      for (const variant of product.variants) {
        upsertVariant.run(
          row.id,
          variant.size,
          variant.colour,
          variant.stock,
          PRODUCT_TIMESTAMP,
          SEED_TIMESTAMP,
        );
      }
    }

    const upsertMembership = sqlite.prepare(
      `INSERT INTO collection_products (collection_id, product_id, position)
       VALUES (?, ?, ?)
       ON CONFLICT(collection_id, product_id) DO UPDATE SET
         position = excluded.position`,
    );
    for (const collection of COLLECTIONS) {
      const collectionId = collectionIds.get(collection.slug);
      if (collectionId === undefined) {
        throw new Error(`Missing seed collection: ${collection.slug}`);
      }
      for (const member of collection.members) {
        const productId = productIds.get(member.productSlug);
        if (productId === undefined) {
          throw new Error(`Missing seed product for collection: ${member.productSlug}`);
        }
        upsertMembership.run(collectionId, productId, member.position);
      }
    }
  });

  run.immediate();
}

const isMain =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const connection = createDatabase(getServerEnv().DATABASE_PATH);
  try {
    seedDatabase(connection);
    console.log('Database seeded.');
  } finally {
    connection.close();
  }
}
