import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { PageContainer } from '@/components/layout/PageContainer';
import { ProductGallery } from '@/components/product/ProductGallery';
import { ProductPurchasePanel } from '@/components/product/ProductPurchasePanel';
import { Price } from '@/components/ui/Price';
import { getDatabase } from '@/db/client';
import { getProductBySlug } from '@/db/repositories/catalogue';
import { getStoreSettings } from '@/db/repositories/settings';
import { routeHref } from '@/lib/routes';

export const dynamic = 'force-dynamic';

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(getDatabase(), slug);
  if (!product) {
    return { title: 'Product not found' };
  }
  return {
    title: product.name,
    description: product.description,
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const db = getDatabase();
  const product = getProductBySlug(db, slug);
  if (!product) {
    notFound();
  }

  const settings = getStoreSettings(db);
  const categoryHref = `/catalogue?category=${encodeURIComponent(product.categorySlug)}`;

  return (
    <PageContainer className="gap-lg py-lg flex flex-col md:py-xl">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Catalogue', href: '/catalogue' },
          { label: product.categoryName, href: categoryHref },
          { label: product.name },
        ]}
      />

      <div className="gap-xl grid grid-cols-1 lg:grid-cols-12 lg:gap-2xl">
        <div className="min-w-0 lg:col-span-7">
          <ProductGallery images={product.images} sizes="(min-width: 64rem) 52vw, 100vw" />
        </div>

        <div className="gap-lg flex min-w-0 flex-col lg:sticky lg:top-lg lg:col-span-5 lg:h-fit">
          <div className="gap-sm flex flex-col">
            <Link
              href={routeHref(categoryHref)}
              className="touch-target text-brand hover:text-brand-strong focus-visible:outline-focus inline-flex min-h-11 w-fit items-center text-xs font-semibold tracking-label uppercase no-underline transition-colors focus-visible:outline-3 focus-visible:outline-offset-2"
            >
              {product.categoryName}
            </Link>
            <h1 className="font-display text-ink text-3xl wrap-anywhere md:text-4xl">
              {product.name}
            </h1>
            <Price
              amountMinor={product.priceMinor}
              currencyCode={settings.currencyCode}
              locale={settings.currencyLocale}
              size="lg"
              className="text-ink text-2xl"
            />
          </div>

          <p className="text-ink-muted max-w-prose text-base leading-relaxed wrap-anywhere">
            {product.description}
          </p>

          <div className="border-border border-t pt-lg">
            <ProductPurchasePanel
              productSlug={product.slug}
              variants={product.variants}
              className="gap-lg"
            />
          </div>

          <section
            aria-label="Delivery and returns"
            className="border-border flex flex-col border-t text-sm"
          >
            <div className="border-border gap-2xs py-md flex flex-col border-b">
              <h2 className="font-display text-ink text-lg">Delivery</h2>
              <p className="text-ink-muted leading-relaxed">{settings.deliverySummary}</p>
            </div>
            <div className="border-border gap-2xs py-md flex flex-col border-b">
              <h2 className="font-display text-ink text-lg">Returns</h2>
              <p className="text-ink-muted leading-relaxed">{settings.returnsSummary}</p>
            </div>
            <Link
              href={routeHref('/help')}
              className="touch-target text-ink hover:text-brand focus-visible:outline-focus inline-flex min-h-11 w-fit items-center gap-2xs pt-sm text-xs font-semibold tracking-label uppercase underline underline-offset-4 transition-colors focus-visible:outline-3 focus-visible:outline-offset-2"
            >
              Help &amp; Policies
            </Link>
          </section>
        </div>
      </div>
    </PageContainer>
  );
}
