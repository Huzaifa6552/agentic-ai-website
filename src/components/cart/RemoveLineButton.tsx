'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { removeCartLine } from '@/features/cart/actions';
import { useAnnouncer } from '@/components/ui/Announcer';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';

export interface RemoveLineButtonProps {
  variantId: number;
  productName: string;
  colour: string;
  size: string;
}

export function RemoveLineButton({ variantId, productName, colour, size }: RemoveLineButtonProps) {
  const router = useRouter();
  const { announce } = useAnnouncer();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRemove() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await removeCartLine({ variantId });
      announce(result.message);
      if (result.status === 'error') {
        setError(result.message);
      } else {
        router.refresh();
      }
    } catch {
      const message = "Something went wrong and the item wasn't removed. Please try again.";
      setError(message);
      announce(message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="gap-xs flex flex-col items-start">
      <Button
        type="button"
        variant="danger"
        size="md"
        isLoading={pending}
        loadingText="Removing…"
        aria-label={`Remove ${productName}, ${colour}, ${size} from cart`}
        onClick={() => void handleRemove()}
      >
        Remove
      </Button>
      {error ? (
        <Alert tone="error">
          <p>{error}</p>
        </Alert>
      ) : null}
    </div>
  );
}
