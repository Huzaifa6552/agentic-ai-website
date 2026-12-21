import Link from 'next/link';
import { routeHref } from '@/lib/routes';
import { Icon } from '@/components/ui/Icon';

export interface CartLinkProps {
  count: number;
  className?: string;
}

export function cartAccessibleName(count: number): string {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0;
  return `Cart, ${safeCount} ${safeCount === 1 ? 'item' : 'items'}`;
}

export function CartLink({ count, className }: CartLinkProps) {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0;
  const classes = [
    'touch-target px-xs text-ink hover:text-brand focus-visible:outline-focus inline-flex min-h-11 shrink-0 items-center gap-xs rounded-md no-underline transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 motion-safe:duration-150',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Link href={routeHref('/cart')} aria-label={cartAccessibleName(safeCount)} className={classes}>
      <Icon name="cart" className="h-5 w-5" />
      <span className="xs:inline hidden text-xs font-semibold tracking-label uppercase">Cart</span>
      <span className="rounded-pill bg-brand px-2xs text-on-brand inline-flex min-h-6 min-w-6 items-center justify-center text-xs font-semibold tabular-nums">
        {safeCount}
      </span>
    </Link>
  );
}
