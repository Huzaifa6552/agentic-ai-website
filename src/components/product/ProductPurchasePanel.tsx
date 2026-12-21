'use client';

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import type { ProductDetailVariant } from '@/db/repositories/catalogue';
import { addToCart } from '@/features/cart/actions';
import type { CartActionResult, CartFieldErrors } from '@/features/cart/domain';
import { useAnnouncer } from '@/components/ui/Announcer';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { VariantSelector } from './VariantSelector';
import { areAllVariantsOutOfStock, getInitialSelection, getSelectedVariant } from './variantLogic';

export interface ProductPurchasePanelProps {
  productSlug: string;
  variants: readonly ProductDetailVariant[];
  className?: string;
}

const MESSAGE_BOTH = 'Choose a size and colour to add this item to your cart.';
const MESSAGE_SIZE = 'Choose a size to add this item to your cart.';
const MESSAGE_COLOUR = 'Choose a colour to add this item to your cart.';

export function ProductPurchasePanel({
  productSlug,
  variants,
  className,
}: ProductPurchasePanelProps) {
  const [initial] = useState(() => getInitialSelection(variants));
  const [selectedSize, setSelectedSize] = useState(initial.size);
  const [selectedColour, setSelectedColour] = useState(initial.colour);
  const [clientError, setClientError] = useState<{
    message: string;
    fieldErrors: CartFieldErrors;
  } | null>(null);
  const sizeFieldsetRef = useRef<HTMLFieldSetElement>(null);
  const colourFieldsetRef = useRef<HTMLFieldSetElement>(null);
  const lastResultRef = useRef<CartActionResult | null>(null);
  const { announce } = useAnnouncer();

  const [result, submitAction, isPending] = useActionState<CartActionResult | null, FormData>(
    async (_previous, formData) =>
      addToCart({
        productSlug,
        size: String(formData.get('size') ?? ''),
        colour: String(formData.get('colour') ?? ''),
      }),
    null,
  );

  useEffect(() => {
    if (result && result !== lastResultRef.current) {
      lastResultRef.current = result;
      announce(result.message);
    }
  }, [result, announce]);

  const allOutOfStock = areAllVariantsOutOfStock(variants);
  const selectedVariant = getSelectedVariant(variants, selectedSize, selectedColour);
  const hasCompleteSelection = selectedSize !== '' && selectedColour !== '';
  const resultVisible =
    result !== null && !(result.reason === 'missing_selection' && hasCompleteSelection);
  const serverError = resultVisible && result.status === 'error' ? result : null;
  const shownError = serverError ?? clientError;
  const fieldErrors = shownError?.fieldErrors;

  function handleSizeChange(value: string) {
    setSelectedSize(value);
    setClientError(null);
  }

  function handleColourChange(value: string) {
    setSelectedColour(value);
    setClientError(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (allOutOfStock || isPending) return;

    const errors: CartFieldErrors = {};
    if (!selectedSize) errors.size = 'Choose a size.';
    if (!selectedColour) errors.colour = 'Choose a colour.';

    if (Object.keys(errors).length > 0) {
      const message =
        !selectedSize && !selectedColour
          ? MESSAGE_BOTH
          : !selectedSize
            ? MESSAGE_SIZE
            : MESSAGE_COLOUR;
      setClientError({ message, fieldErrors: errors });
      announce(message);
      if (!selectedSize) {
        sizeFieldsetRef.current?.focus();
      } else {
        colourFieldsetRef.current?.focus();
      }
      return;
    }

    setClientError(null);
    const formData = new FormData();
    formData.set('size', selectedSize);
    formData.set('colour', selectedColour);
    startTransition(() => submitAction(formData));
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={isPending ? true : undefined}
      className={['gap-md flex flex-col', className].filter(Boolean).join(' ')}
    >
      <VariantSelector
        variants={variants}
        selectedSize={selectedSize}
        selectedColour={selectedColour}
        onSizeChange={handleSizeChange}
        onColourChange={handleColourChange}
        disabled={isPending}
        fieldErrors={fieldErrors}
        sizeFieldsetRef={sizeFieldsetRef}
        colourFieldsetRef={colourFieldsetRef}
      />

      <Button
        type="submit"
        variant="primary"
        size="lg"
        isLoading={isPending}
        loadingText="Adding…"
        disabled={allOutOfStock}
        className="w-full tracking-label uppercase"
      >
        Add to Cart
      </Button>

      {resultVisible && result.status === 'success' ? (
        <Alert
          tone="success"
          title="Added to cart."
          action={
            <ButtonLink href="/cart" variant="primary" size="md">
              View Cart
            </ButtonLink>
          }
        />
      ) : null}

      {shownError ? (
        <Alert tone="error">
          <p>{shownError.message}</p>
        </Alert>
      ) : null}

      {selectedVariant && selectedVariant.stock > 0 && !allOutOfStock ? (
        <p className="text-ink-muted text-sm">
          Selected: {selectedSize}, {selectedColour}
        </p>
      ) : null}
    </form>
  );
}
