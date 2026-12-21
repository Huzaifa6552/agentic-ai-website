import Link from 'next/link';
import { routeHref } from '@/lib/routes';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BreadcrumbsProps {
  items: readonly BreadcrumbItem[];
  className?: string;
}

export function Breadcrumbs({ items, className }: BreadcrumbsProps) {
  if (items.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className={['w-full', className].filter(Boolean).join(' ')}>
      <ol className="gap-xs flex flex-wrap items-center text-sm">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="gap-xs flex min-w-0 items-center">
              {index > 0 ? (
                <span aria-hidden="true" className="text-ink-muted">
                  /
                </span>
              ) : null}
              {isLast || !item.href ? (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  className="text-ink inline-flex min-h-11 items-center break-words"
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  href={routeHref(item.href)}
                  className="touch-target px-2xs text-ink-muted hover:text-brand focus-visible:outline-focus inline-flex min-h-11 items-center rounded-sm no-underline hover:underline focus-visible:outline-3 focus-visible:outline-offset-2"
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
