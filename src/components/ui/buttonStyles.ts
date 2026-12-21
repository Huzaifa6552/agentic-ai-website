export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'lg' | 'icon';

const BASE =
  'touch-target inline-flex items-center justify-center gap-xs rounded-md border font-semibold no-underline transition-colors motion-safe:duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-muted disabled:text-ink-muted';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'border-brand bg-brand text-on-brand hover:bg-brand-strong active:bg-brand-strong',
  secondary:
    'border-border-strong bg-surface text-ink hover:bg-surface-muted active:bg-surface-muted',
  ghost:
    'border-transparent bg-transparent text-ink hover:bg-surface-muted active:bg-surface-muted',
  danger:
    'border-transparent bg-transparent text-danger hover:bg-danger-soft active:bg-danger-soft',
};

const SIZES: Record<ButtonSize, string> = {
  md: 'min-h-11 px-md py-xs text-sm',
  lg: 'min-h-13 px-lg py-sm text-base',
  icon: 'h-11 w-11 min-h-11 min-w-11 p-0',
};

export function buttonStyles(variant: ButtonVariant = 'primary', size: ButtonSize = 'md'): string {
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]}`;
}
