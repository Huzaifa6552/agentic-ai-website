import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { QuantityControl } from '@/components/cart/QuantityControl';
import { RemoveLineButton } from '@/components/cart/RemoveLineButton';
import { PageContainer } from '@/components/layout/PageContainer';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { Price } from '@/components/ui/Price';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getDatabase } from '@/db/client';
import { getCartById, getCartLinesForDisplay } from '@/db/repositories/carts';
import { getStoreSettings } from '@/db/repositories/settings';
import { calculateCartTotals } from '@/features/cart/domain';
import { readCartId } from '@/lib/cookies';
import { routeHref } from '@/lib/routes';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Your Cart',
  robots: { index: false, follow: false },
};

interface CartPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CartPage({ searchParams }: CartPageProps) {
  const search = await searchParams;
  const db = getDatabase();
  const cartId = await readCartId();
  const cart = getCartById(db, cartId);
  const lines = cart ? getCartLinesForDisplay(db, cart.id) : [];
  const settings = getStoreSettings(db);
  const totals = calculateCartTotals(lines, settings.deliveryFeeMinor);

  const checkoutBlockedNotice =
    search.checkout === 'blocked'
      ? lines.length === 0
        ? 'Your cart is empty. Add a product before checking out.'
        : totals.hasInvalidLines
          ? 'Some items in your cart need attention before you can check out. Review the highlighted items below.'
          : null
      : null;

  return (
    <PageContainer className="gap-xl py-xl flex flex-col md:py-2xl">
      <div className="gap-xs flex flex-col">
        <p className="text-ink-muted text-xs font-semibold tracking-label uppercase">
          Shopping bag
        </p>
        <h1 className="font-display text-ink text-3xl md:text-4xl">Your Cart</h1>
        <Link
          href="/catalogue"
          className="touch-target text-ink hover:text-brand focus-visible:outline-focus gap-2xs inline-flex min-h-11 w-fit items-center text-xs font-semibold tracking-label uppercase underline underline-offset-4 transition-colors focus-visible:outline-3 focus-visible:outline-offset-2"
        >
          Continue shopping
        </Link>
      </div>

      {checkoutBlockedNotice ? (
        <Alert tone="error">
          <p>{checkoutBlockedNotice}</p>
        </Alert>
      ) : null}

      {lines.length === 0 ? (
        <EmptyState
          headingLevel="h2"
          icon="cart"
          title="Your cart is empty."
          description="Browse our collection and add something you love."
          action={
            <ButtonLink href="/catalogue" variant="primary" size="md" className="tracking-label uppercase">
              Browse Products
            </ButtonLink>
          }
        />
      ) : (
        <div className="gap-xl grid grid-cols-1 lg:grid-cols-12">
          <ul className="border-border flex flex-col border-t lg:col-span-8">
            {lines.map((line) => {
              const name = line.productName ?? 'Unavailable product';
              const lineKey = line.variantId;
              return (
                <li
                  key={lineKey}
                  className={[
                    'border-border gap-md py-lg flex flex-col border-b sm:flex-row sm:gap-lg',
                    line.isValid ? '' : 'bg-danger-soft -mx-sm px-sm rounded-md',
                  ].join(' ')}
                >
                  <div className="bg-surface-muted relative aspect-4/5 w-28 shrink-0 overflow-hidden rounded-md sm:w-32">
                    {line.image ? (
                      <Image
                        src={line.image.path}
                        alt={line.image.altText}
                        fill
                        sizes="128px"
                        className="object-cover object-center"
                      />
                    ) : (
                      <div className="text-ink-muted flex h-full items-center justify-center">
                        <Icon name="info" className="h-6 w-6" />
                      </div>
                    )}
                  </div>

                  <div className="gap-sm flex min-w-0 flex-1 flex-col">
                    <div className="gap-2xs flex flex-col">
                      {line.productSlug ? (
                        <Link
                          href={routeHref(`/products/${line.productSlug}`)}
                          className="font-display text-ink hover:text-brand focus-visible:outline-focus text-xl leading-snug wrap-anywhere no-underline transition-colors focus-visible:outline-3 focus-visible:outline-offset-2"
                        >
                          {name}
                        </Link>
                      ) : (
                        <span className="font-display text-ink text-xl leading-snug wrap-anywhere">
                          {name}
                        </span>
                      )}
                      <div className="text-ink-muted gap-x-md gap-y-2xs flex flex-wrap text-sm">
                        {line.size ? <p>Size: {line.size}</p> : null}
                        {line.colour ? <p>Colour: {line.colour}</p> : null}
                      </div>
                      {!line.isValid ? (
                        <div className="pt-2xs">
                          <StatusBadge tone="danger">
                            {line.invalidReason === 'insufficient_stock'
                              ? `Only ${line.stock} left in stock`
                              : 'No longer available'}
                          </StatusBadge>
                        </div>
                      ) : null}
                    </div>

                    <div className="gap-md mt-auto flex flex-col justify-between gap-y-md sm:flex-row sm:items-end">
                      <div className="gap-2xs flex flex-col">
                        <p className="text-ink-muted text-sm">
                          Unit price:{' '}
                          <Price
                            amountMinor={line.unitPriceMinor}
                            currencyCode={settings.currencyCode}
                            locale={settings.currencyLocale}
                            size="sm"
                          />
                        </p>
                        <p className="text-ink text-sm font-semibold">
                          Line total:{' '}
                          <Price
                            amountMinor={line.lineTotalMinor}
                            currencyCode={settings.currencyCode}
                            locale={settings.currencyLocale}
                            size="base"
                          />
                        </p>
                      </div>
                      <div className="gap-sm flex flex-wrap items-end sm:flex-row">
                        <QuantityControl
                          variantId={line.variantId}
                          quantity={line.quantity}
                          stock={line.stock}
                          productName={name}
                          colour={line.colour ?? ''}
                          size={line.size ?? ''}
                        />
                        <RemoveLineButton
                          variantId={line.variantId}
                          productName={name}
                          colour={line.colour ?? ''}
                          size={line.size ?? ''}
                        />
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <aside
            aria-labelledby="cart-summary-heading"
            className="border-border bg-surface gap-md p-lg shadow-sm flex h-fit flex-col rounded-lg border lg:sticky lg:top-lg lg:col-span-4"
          >
            <h2 id="cart-summary-heading" className="font-display text-ink text-2xl">
              Order Summary
            </h2>
            {totals.hasInvalidLines ? (
              <p className="text-danger text-sm">
                Unavailable items are not included in your total.
              </p>
            ) : null}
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
                <dd className="text-ink text-base font-semibold">
                  <Price
                    amountMinor={totals.totalMinor}
                    currencyCode={settings.currencyCode}
                    locale={settings.currencyLocale}
                    size="lg"
                  />
                </dd>
              </div>
            </dl>
            <p className="text-ink-muted text-sm">Payment method: Cash on Delivery</p>

            {totals.hasInvalidLines ? (
              <>
                <Button
                  variant="primary"
                  size="lg"
                  disabled
                  aria-describedby="checkout-blocked-reason"
                  className="w-full tracking-label uppercase"
                >
                  Proceed to Checkout
                </Button>
                <p id="checkout-blocked-reason" className="text-danger text-sm">
                  Remove or adjust highlighted items to continue to checkout.
                </p>
              </>
            ) : (
              <ButtonLink
                href="/checkout"
                variant="primary"
                size="lg"
                className="w-full tracking-label uppercase"
              >
                Proceed to Checkout
              </ButtonLink>
            )}
          </aside>
        </div>
      )}
    </PageContainer>
  );
}
