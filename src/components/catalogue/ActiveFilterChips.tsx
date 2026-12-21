import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { routeHref } from '@/lib/routes';
import {
  getActiveFilterChips,
  type CatalogueCriteria,
  type CatalogueLookupItem,
} from '@/features/catalogue/filter';

export interface ActiveFilterChipsProps {
  criteria: CatalogueCriteria;
  categories?: readonly CatalogueLookupItem[];
  collections?: readonly CatalogueLookupItem[];
  className?: string;
}

const CHIP_CLASSES =
  'touch-target inline-flex min-h-11 items-center gap-2xs rounded-pill border border-border-strong bg-surface px-sm text-sm font-medium text-ink no-underline transition-colors motion-safe:duration-150 hover:bg-surface-muted focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus';

const CLEAR_CLASSES =
  'touch-target inline-flex min-h-11 items-center rounded-sm px-xs text-sm font-semibold text-brand underline underline-offset-2 hover:text-brand-strong focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus';

export function ActiveFilterChips({
  criteria,
  categories = [],
  collections = [],
  className,
}: ActiveFilterChipsProps) {
  const { chips, clearAllHref } = getActiveFilterChips(criteria, {
    categories,
    collections,
  });

  if (chips.length === 0 || !clearAllHref) return null;

  return (
    <div className={['gap-xs flex flex-wrap items-center', className].filter(Boolean).join(' ')}>
      <ul aria-label="Active filters" className="gap-xs flex flex-wrap items-center">
        {chips.map((chip) => (
          <li key={chip.key}>
            <Link
              href={routeHref(chip.removeHref)}
              aria-label={chip.ariaLabel}
              className={CHIP_CLASSES}
            >
              <span>
                {chip.label}: {chip.value}
              </span>
              <Icon name="close" className="h-4 w-4" />
            </Link>
          </li>
        ))}
      </ul>
      <Link href={routeHref(clearAllHref)} className={CLEAR_CLASSES}>
        Clear all
      </Link>
    </div>
  );
}
