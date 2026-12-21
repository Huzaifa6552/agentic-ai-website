import Link from 'next/link';
import type { ComponentPropsWithoutRef } from 'react';
import { routeHref } from '@/lib/routes';
import { buttonStyles, type ButtonSize, type ButtonVariant } from './buttonStyles';

export interface ButtonLinkProps extends Omit<ComponentPropsWithoutRef<typeof Link>, 'href'> {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className,
  href,
  ...props
}: ButtonLinkProps) {
  const classes = [buttonStyles(variant, size), className].filter(Boolean).join(' ');
  return <Link href={routeHref(href)} className={classes} {...props} />;
}
