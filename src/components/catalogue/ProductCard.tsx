import Image from 'next/image';
import Link from 'next/link';
import type { ProductSummary } from '@/db/repositories/catalogue';
import { routeHref } from '@/lib/routes';
import { Icon } from '@/components/ui/Icon';
import { Price } from '@/components/ui/Price';
import { StatusBadge } from '@/components/ui/StatusBadge';

export interface ProductCardProps {
  product: ProductSummary;
  headingLevel?: 'h2' | 'h3';
  priority?: boolean;
  sizes?: string;
  className?: string;
}

const DEFAULT_SIZES =
  '(min-width: 64rem) 25vw, (min-width: 48rem) 33vw, (min-width: 30rem) 50vw, 100vw';

export function ProductCard({
  product,
  headingLevel = 'h3',
  priority = false,
  sizes = DEFAULT_SIZES,
  className,
}: ProductCardProps) {
  const Heading = headingLevel;
  const articleClasses = ['h-full min-w-0', className].filter(Boolean).join(' ');

  return (
    <article className={articleClasses}>
      <Link
        href={routeHref(`/products/${product.slug}`)}
        className="group text-ink focus-visible:outline-focus flex h-full flex-col rounded-md no-underline focus-visible:outline-3 focus-visible:outline-offset-4"
      >
        <div className="relative">
          {product.image ? (
            <div className="bg-surface-muted relative aspect-4/5 w-full overflow-hidden rounded-none">
              <Image
                src={product.image.path}
                alt={product.image.altText}
                fill
                sizes={sizes}
                priority={priority}
                className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-102 motion-safe:duration-700"
              />
            </div>
          ) : (
            <div className="gap-xs bg-surface-muted p-sm text-ink-muted flex aspect-4/5 w-full flex-col items-center justify-center overflow-hidden rounded-md text-center text-sm">
              <Icon name="info" className="h-6 w-6" />
              <span>Image unavailable</span>
            </div>
          )}
          {!product.inStock ? (
            <div className="left-sm top-sm absolute">
              <StatusBadge tone="danger">Out of Stock</StatusBadge>
            </div>
          ) : null}
        </div>
        <div className="gap-2xs pt-sm flex flex-1 flex-col">
          <p className="text-ink-muted text-xs font-medium tracking-label uppercase">
            {product.categoryName}
          </p>
          <Heading className="font-sans text-ink text-lg leading-snug wrap-anywhere transition-colors group-hover:text-brand">
            {product.name}
          </Heading>
          <div className="pt-xs mt-auto">
            <Price amountMinor={product.priceMinor} size="base" className="text-ink-muted" />
          </div>
        </div>
      </Link>
    </article>
  );
}
