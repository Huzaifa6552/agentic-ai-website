import type { ReactNode, SVGProps } from 'react';

export type IconName =
  | 'cart'
  | 'search'
  | 'menu'
  | 'close'
  | 'chevron-down'
  | 'check'
  | 'alert-triangle'
  | 'info'
  | 'minus'
  | 'plus'
  | 'spinner';

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName;
}

function IconPaths({ name }: { name: IconName }): ReactNode {
  switch (name) {
    case 'cart':
      return (
        <>
          <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L21 8H6" />
          <circle cx="10" cy="20" r="1" />
          <circle cx="17" cy="20" r="1" />
        </>
      );
    case 'search':
      return (
        <>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </>
      );
    case 'menu':
      return <path d="M4 7h16M4 12h16M4 17h16" />;
    case 'close':
      return <path d="m6 6 12 12M18 6 6 18" />;
    case 'chevron-down':
      return <path d="m6 9 6 6 6-6" />;
    case 'check':
      return <path d="m5 12 4.5 4.5L19 7" />;
    case 'alert-triangle':
      return (
        <>
          <path d="M10.3 4.2 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" />
          <path d="M12 9v4.5" />
          <circle cx="12" cy="16.75" r="0.75" />
        </>
      );
    case 'info':
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5" />
          <circle cx="12" cy="8" r="0.75" />
        </>
      );
    case 'minus':
      return <path d="M5 12h14" />;
    case 'plus':
      return <path d="M12 5v14M5 12h14" />;
    case 'spinner':
      return (
        <>
          <path d="M12 3a9 9 0 1 0 9 9" />
          <path d="M12 3v3" opacity="0.4" />
        </>
      );
  }
}

export function Icon({ name, className, ...props }: IconProps) {
  const classes = ['h-5 w-5 shrink-0', className].filter(Boolean).join(' ');
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={classes}
      {...props}
    >
      <IconPaths name={name} />
    </svg>
  );
}
