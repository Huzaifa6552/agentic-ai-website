import type { ReactNode, Ref } from 'react';
import { Icon, type IconName } from './Icon';

export type EmptyStateHeadingLevel = 'h1' | 'h2' | 'h3';

export interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  secondaryAction?: ReactNode;
  icon?: IconName;
  headingLevel?: EmptyStateHeadingLevel;
  headingId?: string;
  headingRef?: Ref<HTMLHeadingElement>;
  headingTabIndex?: number;
  className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  secondaryAction,
  icon,
  headingLevel = 'h2',
  headingId,
  headingRef,
  headingTabIndex,
  className,
}: EmptyStateProps) {
  const Heading = headingLevel;
  const classes = [
    'flex flex-col items-center gap-md rounded-lg border border-border bg-surface p-xl text-center',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section className={classes} aria-labelledby={headingId}>
      {icon ? (
        <span className="rounded-pill bg-surface-muted text-ink-muted flex h-14 w-14 items-center justify-center">
          <Icon name={icon} className="h-7 w-7" />
        </span>
      ) : null}
      <Heading
        id={headingId}
        ref={headingRef}
        tabIndex={headingTabIndex}
        className="font-display text-ink text-2xl"
      >
        {title}
      </Heading>
      {description ? <p className="text-ink-muted max-w-prose text-base">{description}</p> : null}
      {action || secondaryAction ? (
        <div className="gap-sm xs:flex-row xs:items-center flex w-full flex-col items-stretch justify-center">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </section>
  );
}
