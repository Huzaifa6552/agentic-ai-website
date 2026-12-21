import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CheckoutForm } from '@/components/checkout/CheckoutForm';
import { PageContainer } from '@/components/layout/PageContainer';
import { Icon } from '@/components/ui/Icon';
import { Price } from '@/components/ui/Price';
import { getDatabase } from '@/db/client';
import { getCartById, getCartLinesForDisplay } from '@/db/repositories/carts';
import { getStoreSettings } from '@/db/repositories/settings';
import { calculateCartTotals } from '@/features/cart/domain';
import { readCartId } from '@/lib/cookies';
import { routeHref } from '@/lib/routes';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Checkout',
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const db = getDatabase();
  const cartId = await readCartId();
  const cart = getCartById(db, cartId);
  const lines = cart ? getCartLinesForDisplay(db, cart.id) : [];
  const settings = getStoreSettings(db);
  const totals = calculateCartTotals(lines, settings.deliveryFeeMinor);

  if (!cart || lines.length === 0 || totals.hasInvalidLines) {
    redirect(routeHref('/cart?checkout=blocked'));
  }

  return (
    <PageContainer className="gap-xl py-xl flex flex-col md:py-2xl">
      <div className="gap-xs flex flex-col">
        <p className="text-ink-muted text-xs font-semibold tracking-label uppercase">
          Secure checkout
        </p>
        <h1 className="font-display text-ink text-3xl md:text-4xl">Checkout</h1>
        <Link
          href={routeHref('/cart')}
          className="touch-target text-ink hover:text-brand focus-visible:outline-focus inline-flex min-h-11 w-fit items-center gap-2xs text-xs font-semibold tracking-label uppercase underline underline-offset-4 transition-colors focus-visible:outline-3 focus-visible:outline-offset-2"
        >
          Back to Cart
        </Link>
      </div>

      <div className="gap-xl grid grid-cols-1 lg:grid-cols-12">
        <section
          aria-label="Checkout details"
          className="border-border bg-surface gap-lg p-lg shadow-sm flex flex-col rounded-lg border lg:col-span-7"
        >
          <div className="gap-2xs border-border pb-md flex flex-col border-b">
            <h2 className="font-display text-ink text-2xl">Contact &amp; delivery</h2>
            <p className="text-ink-muted text-sm">
              All fields are required. Payment is by Cash on Delivery.
            </p>
          </div>
          <CheckoutForm checkoutToken={cart.checkoutToken} />
        </section>

        <aside
          aria-labelledby="order-summary-heading"
          className="border-border bg-surface gap-md p-lg shadow-sm flex h-fit flex-col rounded-lg border lg:sticky lg:top-lg lg:col-span-5"
        >
          <h2 id="order-summary-heading" className="font-display text-ink text-2xl">
            Order Summary
          </h2>
          <ul className="border-border flex flex-col border-t">
            {lines.map((line) => (
              <li
                key={line.variantId}
                className="border-border gap-sm py-sm flex items-center border-b text-sm"
              >
                <div className="bg-surface-muted relative aspect-4/5 w-16 shrink-0 overflow-hidden rounded-sm">
                  {line.image ? (
                    <Image
                      src={line.image.path}
                      alt={line.image.altText}
                      fill
                      sizes="64px"
                      className="object-cover object-center"
                    />
                  ) : (
                    <div className="text-ink-muted flex h-full items-center justify-center">
                      <Icon name="info" className="h-4 w-4" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-ink font-semibold wrap-anywhere">
                    {line.productName ?? 'Unavailable item'}
                  </p>
                  <p className="text-ink-muted text-xs">
                    {line.colour ?? ''}, {line.size ?? ''} · Qty {line.quantity}
                  </p>
                </div>
                <span className="text-ink shrink-0 font-semibold tabular-nums">
                  <Price
                    amountMinor={line.lineTotalMinor}
                    currencyCode={settings.currencyCode}
                    locale={settings.currencyLocale}
                  />
                </span>
              </li>
            ))}
          </ul>
          <dl className="gap-xs flex flex-col text-sm">
            <div className="gap-sm flex items-center justify-between">
              <dt className="text-ink-muted">Subtotal</dt>
              <dd className="text-ink font-semibold">
                <Price
                  amountMinor={totals.subtotalMinor}
                  currencyCode={settings.currencyCode}
                  locale={settings.currencyLocale}
                />
              </dd>
            </div>
            <div className="gap-sm flex items-center justify-between">
              <dt className="text-ink-muted">Delivery</dt>
              <dd className="text-ink font-semibold">
                <Price
                  amountMinor={totals.deliveryFeeMinor}
                  currencyCode={settings.currencyCode}
                  locale={settings.currencyLocale}
                />
              </dd>
            </div>
            <div className="border-border pt-sm mt-xs gap-sm flex items-center justify-between border-t">
              <dt className="text-ink font-semibold">Total</dt>
              <dd className="text-ink font-semibold">
                <Price
                  amountMinor={totals.totalMinor}
                  currencyCode={settings.currencyCode}
                  locale={settings.currencyLocale}
                  size="lg"
                />
              </dd>
            </div>
          </dl>
          <div className="border-border bg-surface-muted gap-2xs p-sm flex flex-col rounded-md text-sm">
            <p className="text-ink font-semibold">Payment method: Cash on Delivery</p>
            <p className="text-ink-muted text-xs">
              Pay in cash when your order arrives. No card details required.
            </p>
          </div>
        </aside>
      </div>
    </PageContainer>
  );
}
