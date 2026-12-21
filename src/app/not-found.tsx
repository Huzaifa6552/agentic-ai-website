import type { Metadata } from 'next';
import { PageContainer } from '@/components/layout/PageContainer';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { EmptyState } from '@/components/ui/EmptyState';

export const metadata: Metadata = {
  title: 'Page not found',
};

export default function NotFound() {
  return (
    <PageContainer className="py-2xl">
      <EmptyState
        headingLevel="h1"
        icon="search"
        title="Page not found"
        description="We couldn't find that page. It may have moved, or the address may be mistyped."
        action={<ButtonLink href="/catalogue">Browse the catalogue</ButtonLink>}
        secondaryAction={
          <ButtonLink href="/" variant="secondary">
            Back to home
          </ButtonLink>
        }
      />
    </PageContainer>
  );
}
