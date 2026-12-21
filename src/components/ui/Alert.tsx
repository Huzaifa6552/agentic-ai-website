import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export type AlertTone = 'error' | 'success' | 'info' | 'warning';

export interface AlertProps {
  tone?: AlertTone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
  id?: string;
}

const TONE_CONFIG: Record<AlertTone, { container: string; icon: IconName; iconClass: string }> = {
  error: {
    container: 'border-danger bg-danger-soft text-ink',
    icon: 'alert-triangle',
    iconClass: 'text-danger',
  },
  success: {
    container: 'border-success bg-success-soft text-ink',
    icon: 'check',
    iconClass: 'text-success',
  },
  info: {
    container: 'border-border-strong bg-surface-muted text-ink',
    icon: 'info',
    iconClass: 'text-ink',
  },
  warning: {
    container: 'border-warning bg-warning-soft text-ink',
    icon: 'alert-triangle',
    iconClass: 'text-warning',
  },
};

export function Alert({ tone = 'info', title, children, action, className, id }: AlertProps) {
  const config = TONE_CONFIG[tone];
  const classes = ['flex items-start gap-sm rounded-md border p-md', config.container, className]
    .filter(Boolean)
    .join(' ');

  return (
    <div id={id} className={classes} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon name={config.icon} className={`mt-2xs h-5 w-5 ${config.iconClass}`} />
      <div className="min-w-0 flex-1">
        {title ? <p className="text-ink font-semibold">{title}</p> : null}
        {children ? <div className="text-ink text-sm">{children}</div> : null}
        {action ? <div className="mt-sm gap-sm flex flex-wrap">{action}</div> : null}
      </div>
    </div>
  );
}
