import type { ProductSummary } from '@/db/repositories/catalogue';
import { ProductCard } from './ProductCard';

export interface ProductGridProps {
  products: readonly ProductSummary[];
  headingLevel?: 'h2' | 'h3';
  sizes?: string;
  priorityCount?: number;
  className?: string;
}

export function ProductGrid({
  products,
  headingLevel = 'h3',
  sizes,
  priorityCount = 0,
  className,
}: ProductGridProps) {
  const classes = [
    'grid grid-cols-1 gap-md xs:grid-cols-2 md:grid-cols-3 md:gap-lg lg:grid-cols-4',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <ul className={classes}>
      {products.map((product, index) => (
        <li key={product.id} className="min-w-0">
          <ProductCard
            product={product}
            headingLevel={headingLevel}
            sizes={sizes}
            priority={index < priorityCount}
          />
        </li>
      ))}
    </ul>
  );
}
