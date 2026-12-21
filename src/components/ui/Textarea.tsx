import type { ComponentPropsWithRef } from 'react';
import { CONTROL_BASE_CLASSES } from './controlStyles';

export type TextareaProps = ComponentPropsWithRef<'textarea'>;

export function Textarea({ className, ...props }: TextareaProps) {
  const classes = ['min-h-24 resize-y py-xs', CONTROL_BASE_CLASSES, className]
    .filter(Boolean)
    .join(' ');

  return <textarea {...props} className={classes} />;
}
