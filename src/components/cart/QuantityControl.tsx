'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { changeCartLineQuantity } from '@/features/cart/actions';
import { useAnnouncer } from '@/components/ui/Announcer';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';

export interface QuantityControlProps {
  variantId: number;
  quantity: number;
  stock: number;
  productName: string;
  colour: string;
  size: string;
}

export function QuantityControl({
  variantId,
  quantity,
  stock,
  productName,
  colour,
  size,
}: QuantityControlProps) {
  const router = useRouter();
  const { announce } = useAnnouncer();
  const [pending, setPending] = useState<'decrement' | 'increment' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function mutate(delta: 1 | -1) {
    if (pending) return;
    setPending(delta === 1 ? 'increment' : 'decrement');
    setError(null);
    try {
      const result = await changeCartLineQuantity({ variantId, delta });
      announce(result.message);
      if (result.status === 'error') {
        if (result.reason !== 'cart_empty') setError(result.message);
      } else {
        router.refresh();
      }
    } catch {
      const message = "Something went wrong and the quantity wasn't updated. Please try again.";
      setError(message);
      announce(message);
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="gap-xs flex flex-col">
      <div
        role="group"
        aria-label={`Quantity for ${productName}, ${colour}, ${size}`}
        aria-busy={pending !== null ? true : undefined}
        className="gap-xs flex items-center"
      >
        <Button
          type="button"
          variant="secondary"
          size="icon"
          aria-label={`Decrease quantity for ${productName}, ${colour}, ${size}`}
          disabled={pending !== null || quantity <= 1 || stock <= 0}
          onClick={() => void mutate(-1)}
        >
          {pending === 'decrement' ? (
            <Icon name="spinner" className="h-5 w-5 animate-spin motion-reduce:animate-none" />
          ) : (
            <Icon name="minus" className="h-5 w-5" />
          )}
        </Button>
        <span
          aria-label={`Quantity: ${quantity}`}
          className="text-ink min-w-8 text-center text-sm font-semibold tabular-nums"
        >
          {quantity}
        </span>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          aria-label={`Increase quantity for ${productName}, ${colour}, ${size}`}
          disabled={pending !== null || stock <= 0}
          onClick={() => void mutate(1)}
        >
          {pending === 'increment' ? (
            <Icon name="spinner" className="h-5 w-5 animate-spin motion-reduce:animate-none" />
          ) : (
            <Icon name="plus" className="h-5 w-5" />
          )}
        </Button>
      </div>
      {stock > 0 ? (
        <p className="text-ink-muted text-xs">
          {quantity} of {stock} available
        </p>
      ) : null}
      {error ? (
        <Alert tone="error">
          <p>{error}</p>
        </Alert>
      ) : null}
    </div>
  );
}
