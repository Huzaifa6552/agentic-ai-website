import type { ComponentPropsWithRef } from 'react';
import { CONTROL_BASE_CLASSES } from './controlStyles';

export type TextInputProps = ComponentPropsWithRef<'input'>;

export function TextInput({ className, ...props }: TextInputProps) {
  const classes = ['touch-target min-h-11', CONTROL_BASE_CLASSES, className]
    .filter(Boolean)
    .join(' ');

  return <input {...props} className={classes} />;
}
