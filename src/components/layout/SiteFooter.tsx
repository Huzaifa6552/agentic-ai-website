import Link from 'next/link';
import { routeHref } from '@/lib/routes';
import { PageContainer } from './PageContainer';

export interface SiteFooterProps {
  storeName: string;
  tagline?: string;
}

const FOOTER_LINK_CLASSES =
  'touch-target px-2xs text-ink hover:text-brand focus-visible:outline-focus inline-flex min-h-11 items-center rounded-sm text-sm no-underline transition-colors focus-visible:outline-3 focus-visible:outline-offset-2';

export function SiteFooter({ storeName, tagline = 'Modern fashion, delivered.' }: SiteFooterProps) {
  return (
    <footer className="mt-3xl border-border bg-surface border-t">
      <PageContainer className="gap-xl py-2xl grid grid-cols-1 md:grid-cols-12 md:gap-2xl">
        <div className="gap-sm flex max-w-sm flex-col md:col-span-5">
          <p className="font-display text-ink text-2xl leading-none tracking-brand uppercase">
            {storeName}
          </p>
          <p className="text-ink-muted text-sm leading-relaxed">
            {tagline} Thoughtful pieces, natural fibres and timeless colour, designed to be worn for
            years.
          </p>
        </div>

        <div className="gap-xs flex flex-col md:col-span-3">
          <p className="text-ink text-xs font-semibold tracking-label uppercase">Explore</p>
          <nav aria-label="Footer">
            <ul className="gap-2xs flex flex-col">
              <li>
                <Link href={routeHref('/')} className={FOOTER_LINK_CLASSES}>
                  Home
                </Link>
              </li>
              <li>
                <Link href="/catalogue" className={FOOTER_LINK_CLASSES}>
                  Catalogue
                </Link>
              </li>
              <li>
                <Link href={routeHref('/help')} className={FOOTER_LINK_CLASSES}>
                  Help &amp; Policies
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        <div className="gap-xs flex flex-col md:col-span-4">
          <p className="text-ink text-xs font-semibold tracking-label uppercase">Client care</p>
          <p className="text-ink-muted text-sm leading-relaxed">
            Cash on Delivery — pay in cash when your order arrives. Delivery and returns details are
            always available in our Help &amp; Policies.
          </p>
        </div>
      </PageContainer>

      <div className="border-border border-t">
        <PageContainer className="py-sm gap-2xs text-ink-muted flex flex-col text-xs tracking-label uppercase sm:flex-row sm:items-center sm:justify-between">
          <p>Cash on Delivery available on every order</p>
          <p>{storeName} — Modern fashion, delivered</p>
        </PageContainer>
      </div>
    </footer>
  );
}
