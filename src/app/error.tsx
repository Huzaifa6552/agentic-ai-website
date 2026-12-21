'use client';

import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { EmptyState } from '@/components/ui/EmptyState';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  void error;

  return (
    <PageContainer className="py-2xl">
      <EmptyState
        headingLevel="h1"
        icon="alert-triangle"
        title="Something went wrong"
        description="Your cart is safe. Please try again or go back to the catalogue."
        action={
          <div className="gap-sm flex flex-wrap justify-center">
            <Button onClick={reset}>Try again</Button>
            <ButtonLink href="/catalogue" variant="secondary">
              Back to Catalogue
            </ButtonLink>
          </div>
        }
        secondaryAction={
          <ButtonLink href="/" variant="ghost">
            Go to Homepage
          </ButtonLink>
        }
      />
    </PageContainer>
  );
}
