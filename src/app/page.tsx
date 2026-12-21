import type { Metadata } from 'next';
import Link from 'next/link';
import { ProductGrid } from '@/components/catalogue/ProductGrid';
import { PageContainer } from '@/components/layout/PageContainer';
import { getDatabase } from '@/db/client';
import { getCatalogueProducts } from '@/db/repositories/catalogue';
import { getStoreSettings } from '@/db/repositories/settings';

export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> {
  const db = getDatabase();
  const settings = getStoreSettings(db);

  return {
    title: {
      absolute: `${settings.storeName} | Modern fashion, delivered`,
    },
    description: settings.heroBody,
  };
}

export default function HomePage() {
  const db = getDatabase();
  const settings = getStoreSettings(db);
  const products = getCatalogueProducts(db).slice(0, 8);
  return (
    <>
      <section className="relative isolate flex min-h-[32rem] items-end overflow-hidden bg-[#292723] text-white md:min-h-[40rem]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
          src="/hero-fashion.jpg"
          alt="Fashion shoppers carrying bags"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/75 via-black/35 to-black/10" />
        <div className="mx-auto w-full max-w-page px-6 pb-12 pt-24 md:px-12 md:pb-20">
          <p className="mb-4 text-xs font-semibold tracking-[0.25em] uppercase">
            The new season edit
          </p>
          <h1 className="max-w-3xl font-display text-4xl leading-tight text-white sm:text-5xl md:text-8xl">
            Style that moves with you.
          </h1>
          <p className="mt-5 max-w-md text-base text-white/90">
            Discover the latest looks from {settings.storeName}.
          </p>
          <Link
            href="/catalogue"
            className="mt-6 inline-flex min-h-12 items-center bg-white px-6 text-sm font-semibold text-black hover:bg-neutral-200"
          >
            Shop the collection →
          </Link>
        </div>
      </section>
      <PageContainer className="py-12 md:py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold tracking-[0.2em] uppercase">Curated for you</p>
            <h2 className="font-display text-4xl md:text-6xl">Featured pieces</h2>
          </div>
          <Link href="/catalogue" className="border-b border-current pb-1 text-sm font-semibold">View all products →</Link>
        </div>
        <ProductGrid products={products} headingLevel="h3" sizes="(min-width: 64rem) 25vw, (min-width: 48rem) 33vw, 50vw" priorityCount={4} />
      </PageContainer>
    </>
  );
}
