import type { Metadata } from 'next';
import { ActiveFilterChips } from '@/components/catalogue/ActiveFilterChips';
import { CatalogueControls } from '@/components/catalogue/CatalogueControls';
import { ProductGrid } from '@/components/catalogue/ProductGrid';
import { PageContainer } from '@/components/layout/PageContainer';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { EmptyState } from '@/components/ui/EmptyState';
import { getDatabase } from '@/db/client';
import {
  getActiveCategories,
  getAllCollections,
  getCatalogueProducts,
  getCollectionBySlug,
  getCollectionProductIds,
} from '@/db/repositories/catalogue';
import {
  filterAndSortProducts,
  formatResultCount,
  parseCatalogueCriteria,
} from '@/features/catalogue/filter';

export const dynamic = 'force-dynamic';

type CatalogueSearchParams = Record<string, string | string[] | undefined>;

interface CataloguePageProps {
  searchParams: Promise<CatalogueSearchParams>;
}

const GENERIC_DESCRIPTION =
  'Browse every piece in the collection and filter by category, search by name, or sort by price.';

const GRID_SIZES =
  '(min-width: 64rem) 25vw, (min-width: 48rem) 33vw, (min-width: 30rem) 50vw, 100vw';

export async function generateMetadata({ searchParams }: CataloguePageProps): Promise<Metadata> {
  const criteria = parseCatalogueCriteria(await searchParams);
  const db = getDatabase();
  const collection =
    criteria.collection !== '' ? getCollectionBySlug(db, criteria.collection) : null;
  const category =
    criteria.category !== ''
      ? getActiveCategories(db).find((item) => item.slug === criteria.category)
      : undefined;

  return {
    title: collection ? collection.name : 'Shop All Products',
    description: collection?.description ?? category?.description ?? GENERIC_DESCRIPTION,
  };
}

export default async function CataloguePage({ searchParams }: CataloguePageProps) {
  const criteria = parseCatalogueCriteria(await searchParams);
  const db = getDatabase();
  const catalogue = getCatalogueProducts(db);
  const activeCategories = getActiveCategories(db);
  const collections = getAllCollections(db);
  const collection =
    criteria.collection !== '' ? getCollectionBySlug(db, criteria.collection) : null;
  const collectionProductIds = collection ? getCollectionProductIds(db, collection.id) : undefined;
  const results = filterAndSortProducts(catalogue, criteria, {
    collectionProductIds,
  });
  const activeCategory =
    criteria.category !== ''
      ? activeCategories.find((item) => item.slug === criteria.category)
      : undefined;

  const heading = collection ? `Collection: ${collection.name}` : 'Shop All Products';
  const intro = collection?.description ?? activeCategory?.description ?? GENERIC_DESCRIPTION;
  const hasCatalogue = catalogue.length > 0;

  return (
    <PageContainer className="gap-lg py-lg flex flex-col md:py-xl">
      <div className="border-border gap-xs pb-md flex flex-col border-b">
        <p className="text-ink-muted text-xs font-semibold tracking-label uppercase">
          The collection
        </p>
        <h1 className="font-display text-ink text-3xl md:text-4xl">{heading}</h1>
        <p className="text-ink-muted max-w-prose text-base leading-relaxed">{intro}</p>
      </div>

      {hasCatalogue ? (
        <CatalogueControls
          criteria={criteria}
          categories={activeCategories}
          collections={collections}
          showCollection={criteria.collection !== ''}
        />
      ) : null}

      <div className="gap-sm flex flex-col">
        <p aria-live="polite" aria-atomic="true" className="text-ink-muted text-sm font-medium">
          {formatResultCount(results.length)}
        </p>
        {hasCatalogue ? (
          <ActiveFilterChips
            criteria={criteria}
            categories={activeCategories}
            collections={collections}
          />
        ) : null}
      </div>

      {!hasCatalogue ? (
        <EmptyState
          icon="info"
          headingLevel="h2"
          title="Products coming soon"
          description="New pieces are on their way. Please check back soon."
          action={
            <ButtonLink href="/" variant="primary" size="md">
              Back to Home
            </ButtonLink>
          }
        />
      ) : results.length === 0 ? (
        <EmptyState
          icon="search"
          headingLevel="h2"
          title="No products found"
          description="No products match your search and filters."
          action={
            <ButtonLink href="/catalogue" variant="primary" size="md">
              Clear search and filters
            </ButtonLink>
          }
        />
      ) : (
        <ProductGrid products={results} headingLevel="h2" priorityCount={4} sizes={GRID_SIZES} />
      )}
    </PageContainer>
  );
}
