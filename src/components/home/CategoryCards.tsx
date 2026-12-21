import Image from 'next/image';
import Link from 'next/link';
import { routeHref } from '@/lib/routes';

export interface CategoryCardItem {
  slug: string;
  name: string;
}

export interface CategoryCardsProps {
  categories: readonly CategoryCardItem[];
  className?: string;
}

const CATEGORY_IMAGE_PATHS: Record<string, string> = {
  women: '/images/categories/women.webp',
  men: '/images/categories/men.webp',
  accessories: '/images/categories/accessories.webp',
  footwear: '/images/categories/footwear.webp',
};

const CATEGORY_CARD_SIZES = '(min-width: 64rem) 25vw, (min-width: 30rem) 50vw, 100vw';

export function CategoryCards({ categories, className }: CategoryCardsProps) {
  if (categories.length === 0) return null;

  const sectionClasses = ['gap-lg flex flex-col', className].filter(Boolean).join(' ');

  return (
    <section aria-labelledby="categories-heading" className={sectionClasses}>
      <div className="gap-xs flex flex-col">
        <p className="text-ink-muted text-xs font-semibold tracking-label uppercase">
          Explore the collection
        </p>
        <h2 id="categories-heading" className="font-display text-ink text-3xl md:text-4xl">
          Shop by Category
        </h2>
      </div>
      <ul className="gap-md xs:grid-cols-2 grid grid-cols-1 lg:grid-cols-4 lg:gap-lg">
        {categories.map((category) => {
          const imagePath = CATEGORY_IMAGE_PATHS[category.slug];
          return (
            <li key={category.slug} className="min-w-0">
              <Link
                href={routeHref(`/catalogue?category=${encodeURIComponent(category.slug)}`)}
                className="group bg-surface-muted text-on-brand focus-visible:outline-focus touch-target relative flex aspect-3/4 min-h-11 flex-col justify-end overflow-hidden rounded-md no-underline focus-visible:outline-3 focus-visible:outline-offset-4"
              >
                {imagePath ? (
                  <Image
                    src={imagePath}
                    alt=""
                    fill
                    sizes={CATEGORY_CARD_SIZES}
                    className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105 motion-safe:duration-700"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="from-sand to-surface-muted absolute inset-0 bg-linear-to-br"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="from-ink/80 via-ink/20 absolute inset-0 bg-linear-to-t to-transparent"
                />
                <div className="p-md relative z-10 flex items-end justify-between gap-sm">
                  <h3 className="font-display text-on-brand text-2xl wrap-anywhere">
                    {category.name}
                  </h3>
                  <svg
                    aria-hidden="true"
                    focusable="false"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-on-brand h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1 motion-safe:duration-300"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
