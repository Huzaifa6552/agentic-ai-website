import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export type StatusTone = 'neutral' | 'danger' | 'warning' | 'success';

export interface StatusBadgeProps {
  tone?: StatusTone;
  icon?: IconName;
  children: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: 'bg-surface-muted text-ink',
  danger: 'bg-danger-soft text-danger',
  warning: 'bg-warning-soft text-warning',
  success: 'bg-success-soft text-success',
};

const TONE_ICONS: Record<StatusTone, IconName> = {
  neutral: 'info',
  danger: 'alert-triangle',
  warning: 'alert-triangle',
  success: 'check',
};

export function StatusBadge({ tone = 'neutral', icon, children, className }: StatusBadgeProps) {
  const classes = [
    'inline-flex items-center gap-2xs rounded-sm px-xs py-2xs text-sm font-semibold',
    TONE_CLASSES[tone],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes}>
      <Icon name={icon ?? TONE_ICONS[tone]} className="h-4 w-4" />
      {children}
    </span>
  );
}
