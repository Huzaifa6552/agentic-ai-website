import type { ComponentPropsWithRef } from 'react';
import { CONTROL_BASE_CLASSES } from './controlStyles';
import { Icon } from './Icon';

export type SelectProps = ComponentPropsWithRef<'select'>;

export function Select({ className, children, ...props }: SelectProps) {
  const classes = ['touch-target min-h-11 appearance-none pr-xl', CONTROL_BASE_CLASSES, className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="relative">
      <select {...props} className={classes}>
        {children}
      </select>
      <Icon
        name="chevron-down"
        className="right-sm text-ink-muted pointer-events-none absolute top-1/2 h-5 w-5 -translate-y-1/2"
      />
    </div>
  );
}
