import type { HTMLAttributes } from 'react';
import { DEFAULT_CURRENCY_CODE, DEFAULT_LOCALE, formatMoney } from '@/features/pricing/money';

export type PriceSize = 'sm' | 'base' | 'lg';

export interface PriceProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  amountMinor: number;
  currencyCode?: string;
  locale?: string;
  size?: PriceSize;
}

const SIZE_CLASSES: Record<PriceSize, string> = {
  sm: 'text-sm',
  base: 'text-base',
  lg: 'text-lg font-semibold',
};

export function Price({
  amountMinor,
  currencyCode = DEFAULT_CURRENCY_CODE,
  locale = DEFAULT_LOCALE,
  size = 'base',
  className,
  ...props
}: PriceProps) {
  const classes = ['tabular-nums whitespace-nowrap', SIZE_CLASSES[size], className]
    .filter(Boolean)
    .join(' ');

  return (
    <span {...props} className={classes}>
      {formatMoney(amountMinor, currencyCode, locale)}
    </span>
  );
}
