import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Icon } from './Icon';
import { buttonStyles, type ButtonSize, type ButtonVariant } from './buttonStyles';

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loadingText?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  loadingText,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  const classes = [buttonStyles(variant, size), className].filter(Boolean).join(' ');

  return (
    <button
      {...props}
      type={type}
      className={classes}
      disabled={disabled || isLoading}
      aria-busy={isLoading ? true : props['aria-busy']}
    >
      {isLoading ? (
        <Icon name="spinner" className="h-5 w-5 animate-spin motion-reduce:animate-none" />
      ) : null}
      <span>{isLoading ? (loadingText ?? children) : children}</span>
    </button>
  );
}
