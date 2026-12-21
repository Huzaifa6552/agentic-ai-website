import Link from 'next/link';
import { routeHref } from '@/lib/routes';
import type { CategoryNavItem } from './CategoryNavList';
import { CategoryNavList } from './CategoryNavList';
import { CartLink } from './CartLink';
import { MobileNav } from './MobileNav';
import { PageContainer } from './PageContainer';
import { SearchForm } from './SearchForm';

export interface SiteHeaderProps {
  storeName: string;
  categories: readonly CategoryNavItem[];
  cartCount: number;
}

export function SiteHeader({ storeName, categories, cartCount }: SiteHeaderProps) {
  return (
    <header className="border-border bg-surface relative z-header border-b">
      <div className="bg-ink text-on-brand">
        <PageContainer className="py-2xs gap-x-sm gap-y-2xs flex flex-wrap items-center justify-center text-center">
          <p className="text-xs font-medium tracking-label uppercase">
            New season collection now available
          </p>
          <span aria-hidden="true" className="bg-on-brand/40 hidden h-3 w-px sm:inline-block" />
          <p className="text-on-brand/80 text-xs tracking-label uppercase">Cash on Delivery</p>
        </PageContainer>
      </div>

      <PageContainer>
        <div className="gap-sm py-sm grid grid-cols-3 items-center">
          <div className="gap-xs flex items-center justify-self-start">
            <MobileNav categories={categories} />
            <div className="hidden w-56 lg:block xl:w-64">
              <SearchForm id="site-search" placeholder="Search the collection" />
            </div>
          </div>

          <Link
            href={routeHref('/')}
            className="touch-target px-2xs font-display text-ink hover:text-brand focus-visible:outline-focus inline-flex min-h-11 shrink-0 items-center justify-center rounded-sm text-center text-xl leading-none tracking-brand uppercase no-underline transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 sm:text-2xl lg:justify-self-center"
          >
            {storeName}
          </Link>

          <div className="flex items-center justify-self-end">
            <CartLink count={cartCount} />
          </div>
        </div>

        <nav aria-label="Primary" className="border-border hidden border-t lg:block">
          <CategoryNavList
            categories={categories}
            includeAllProducts
            layout="horizontal"
            className="gap-2xs justify-center py-2xs"
            linkClassName="px-sm tracking-label uppercase"
          />
        </nav>
      </PageContainer>
    </header>
  );
}
