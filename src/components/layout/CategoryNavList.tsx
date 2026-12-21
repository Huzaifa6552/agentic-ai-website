import Link from 'next/link';

export interface CategoryNavItem {
  slug: string;
  name: string;
}

export interface CategoryNavListProps {
  categories: readonly CategoryNavItem[];
  includeAllProducts?: boolean;
  layout?: 'vertical' | 'horizontal';
  className?: string;
  linkClassName?: string;
  onNavigate?: () => void;
}

const LINK_CLASSES =
  'touch-target px-xs text-ink hover:text-brand focus-visible:outline-focus inline-flex min-h-11 items-center rounded-sm text-xs font-semibold no-underline transition-colors focus-visible:outline-3 focus-visible:outline-offset-2';

export function CategoryNavList({
  categories,
  includeAllProducts = false,
  layout = 'vertical',
  className,
  linkClassName,
  onNavigate,
}: CategoryNavListProps) {
  const listClasses = [
    layout === 'horizontal'
      ? 'gap-2xs lg:gap-xs flex flex-wrap items-center'
      : 'gap-2xs flex flex-col',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  const linkClasses = [LINK_CLASSES, linkClassName].filter(Boolean).join(' ');

  return (
    <ul className={listClasses}>
      {categories.map((category) => (
        <li key={category.slug}>
          <Link
            href={`/catalogue?category=${encodeURIComponent(category.slug)}`}
            className={linkClasses}
            onClick={onNavigate}
          >
            {category.name}
          </Link>
        </li>
      ))}
      {includeAllProducts ? (
        <li>
          <Link href="/catalogue" className={linkClasses} onClick={onNavigate}>
            All Products
          </Link>
        </li>
      ) : null}
    </ul>
  );
}
