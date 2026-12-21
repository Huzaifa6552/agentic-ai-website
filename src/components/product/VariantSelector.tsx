'use client';

import type { Ref } from 'react';
import type { ProductDetailVariant } from '@/db/repositories/catalogue';
import type { CartFieldErrors } from '@/features/cart/domain';
import { Icon } from '@/components/ui/Icon';
import { getDistinctOptions, getVariantStatusText, isOptionAvailable } from './variantLogic';

export interface VariantSelectorProps {
  variants: readonly ProductDetailVariant[];
  selectedSize: string;
  selectedColour: string;
  onSizeChange: (value: string) => void;
  onColourChange: (value: string) => void;
  disabled?: boolean;
  fieldErrors?: CartFieldErrors;
  sizeFieldsetRef?: Ref<HTMLFieldSetElement>;
  colourFieldsetRef?: Ref<HTMLFieldSetElement>;
}

function OptionPill({
  name,
  value,
  checked,
  disabled,
  label,
  unavailable,
  onChange,
}: {
  name: 'size' | 'colour';
  value: string;
  checked: boolean;
  disabled: boolean;
  label: string;
  unavailable: boolean;
  onChange: (value: string) => void;
}) {
  const unavailableState = disabled || unavailable;
  const stateClasses = unavailableState
    ? 'border-border bg-surface-muted text-ink-muted cursor-not-allowed'
    : checked
      ? 'border-ink bg-ink text-on-brand cursor-pointer'
      : 'border-border-strong bg-surface text-ink hover:border-ink cursor-pointer';

  return (
    <label className="relative inline-flex">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={unavailableState}
        onChange={() => onChange(value)}
        className="peer sr-only"
      />
      <span
        className={[
          'touch-target px-md py-xs peer-focus-visible:outline-focus gap-2xs inline-flex min-h-11 items-center justify-center rounded-md border text-sm font-medium transition-colors peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 motion-safe:duration-150',
          stateClasses,
        ].join(' ')}
      >
        <span>{label}</span>
        {unavailable ? <span className="text-xs">(Out of stock)</span> : null}
      </span>
    </label>
  );
}

export function VariantSelector({
  variants,
  selectedSize,
  selectedColour,
  onSizeChange,
  onColourChange,
  disabled = false,
  fieldErrors,
  sizeFieldsetRef,
  colourFieldsetRef,
}: VariantSelectorProps) {
  const { sizes, colours } = getDistinctOptions(variants);
  const status = getVariantStatusText(variants, selectedSize, selectedColour);

  return (
    <div className="gap-md flex flex-col">
      <fieldset
        ref={sizeFieldsetRef}
        tabIndex={-1}
        aria-describedby={fieldErrors?.size ? 'size-error' : undefined}
        className="gap-xs flex flex-col"
      >
        <legend className="text-ink mb-xs text-xs font-semibold tracking-label uppercase">
          Size
        </legend>
        <div className="gap-xs flex flex-wrap">
          {sizes.map((size) => (
            <OptionPill
              key={size}
              name="size"
              value={size}
              label={size}
              checked={selectedSize === size}
              disabled={disabled}
              unavailable={!isOptionAvailable(variants, 'size', size, selectedSize, selectedColour)}
              onChange={onSizeChange}
            />
          ))}
        </div>
        {fieldErrors?.size ? (
          <p id="size-error" className="text-danger gap-2xs flex items-center text-sm">
            <Icon name="alert-triangle" className="h-4 w-4" />
            <span>{fieldErrors.size}</span>
          </p>
        ) : null}
      </fieldset>

      <fieldset
        ref={colourFieldsetRef}
        tabIndex={-1}
        aria-describedby={fieldErrors?.colour ? 'colour-error' : undefined}
        className="gap-xs flex flex-col"
      >
        <legend className="text-ink mb-xs text-xs font-semibold tracking-label uppercase">
          Colour
        </legend>
        <div className="gap-xs flex flex-wrap">
          {colours.map((colour) => (
            <OptionPill
              key={colour}
              name="colour"
              value={colour}
              label={colour}
              checked={selectedColour === colour}
              disabled={disabled}
              unavailable={
                !isOptionAvailable(variants, 'colour', colour, selectedSize, selectedColour)
              }
              onChange={onColourChange}
            />
          ))}
        </div>
        {fieldErrors?.colour ? (
          <p id="colour-error" className="text-danger gap-2xs flex items-center text-sm">
            <Icon name="alert-triangle" className="h-4 w-4" />
            <span>{fieldErrors.colour}</span>
          </p>
        ) : null}
      </fieldset>

      <p aria-live="polite" className="text-ink-muted text-sm font-medium">
        {status}
      </p>
    </div>
  );
}
