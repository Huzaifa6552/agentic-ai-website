import type { Metadata } from 'next';
import { PageContainer } from '@/components/layout/PageContainer';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { EmptyState } from '@/components/ui/EmptyState';

export const metadata: Metadata = {
  title: 'Product not found',
};

export default function ProductNotFound() {
  return (
    <PageContainer className="py-2xl">
      <EmptyState
        headingLevel="h1"
        icon="search"
        title="Product not found"
        description="We couldn't find that product. It may no longer be available."
        action={
          <ButtonLink href="/catalogue" variant="primary" size="md">
            Back to Catalogue
          </ButtonLink>
        }
      />
    </PageContainer>
  );
}
