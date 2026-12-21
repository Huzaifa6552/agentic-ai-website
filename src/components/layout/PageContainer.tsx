import type { ReactNode } from 'react';

export interface PageContainerProps {
  children: ReactNode;
  className?: string;
}

export function PageContainer({ children, className }: PageContainerProps) {
  const classes = ['mx-auto w-full max-w-page px-md md:px-lg lg:px-xl', className]
    .filter(Boolean)
    .join(' ');

  return <div className={classes}>{children}</div>;
}
