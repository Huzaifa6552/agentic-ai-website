import type { ReactNode } from 'react';
import { Icon } from './Icon';

export interface FormFieldControlProps {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
  'aria-required'?: true;
  required?: boolean;
}

export interface FormFieldProps {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  className?: string;
  children: (fieldProps: FormFieldControlProps) => ReactNode;
}

export function FormField({
  id,
  label,
  hint,
  error,
  required = false,
  className,
  children,
}: FormFieldProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');

  const fieldProps: FormFieldControlProps = {
    id,
    ...(describedBy ? { 'aria-describedby': describedBy } : {}),
    ...(error ? { 'aria-invalid': true as const } : {}),
    ...(required ? { 'aria-required': true as const, required: true } : {}),
  };

  const classes = ['flex flex-col gap-2xs', className].filter(Boolean).join(' ');

  return (
    <div className={classes}>
      <label htmlFor={id} className="text-ink text-sm font-semibold">
        {label}
        {required ? <span className="text-ink-muted font-normal"> (required)</span> : null}
      </label>
      {hint ? (
        <p id={hintId} className="text-ink-muted text-sm">
          {hint}
        </p>
      ) : null}
      {children(fieldProps)}
      {error ? (
        <p id={errorId} className="gap-2xs text-danger flex items-start text-sm font-medium">
          <Icon name="alert-triangle" className="mt-2xs h-4 w-4" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
