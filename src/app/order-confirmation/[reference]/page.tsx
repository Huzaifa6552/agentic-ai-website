import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageContainer } from '@/components/layout/PageContainer';
import { Alert } from '@/components/ui/Alert';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Price } from '@/components/ui/Price';
import { getDatabase } from '@/db/client';
import { getOrderByReference } from '@/db/repositories/orders';
import { getStoreSettings } from '@/db/repositories/settings';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Order Confirmation',
  robots: { index: false, follow: false },
};

interface OrderConfirmationPageProps {
  params: Promise<{ reference: string }>;
}

export default async function OrderConfirmationPage({ params }: OrderConfirmationPageProps) {
  const { reference } = await params;
  const db = getDatabase();
  const result = getOrderByReference(db, decodeURIComponent(reference));
  if (!result) {
    notFound();
  }

  const { order, items } = result;
  const settings = getStoreSettings(db);

  return (
    <PageContainer className="gap-xl py-xl flex flex-col md:py-2xl">
      <div className="gap-xs flex flex-col">
        <p className="text-ink-muted text-xs font-semibold tracking-label uppercase">
          Thank you for shopping with us
        </p>
        <h1 className="font-display text-ink text-3xl md:text-4xl">Order confirmed</h1>
        <p className="text-ink-muted max-w-prose text-base leading-relaxed">
          Thank you for your order. Your order has been placed successfully.
        </p>
      </div>

      <Alert tone="success" title={`Order reference: ${order.reference}`}>
        <p>Please keep this reference handy. Payment is by Cash on Delivery.</p>
      </Alert>

      <div className="gap-xl grid grid-cols-1 lg:grid-cols-12">
        <section
          aria-labelledby="confirmed-items-heading"
          className="border-border bg-surface gap-md p-lg shadow-sm flex flex-col rounded-lg border lg:col-span-7"
        >
          <h2 id="confirmed-items-heading" className="font-display text-ink text-2xl">
            Items
          </h2>
          <ul className="border-border flex flex-col border-t">
            {items.map((item) => (
              <li
                key={item.id}
                className="border-border gap-2xs py-sm flex flex-col border-b text-sm last:border-b-0"
              >
                <span className="text-ink font-semibold wrap-anywhere">{item.productName}</span>
                <span className="text-ink-muted text-xs tracking-wide">
                  Colour: {item.colour} · Size: {item.size} · Quantity: {item.quantity}
                </span>
                <span className="text-ink">
                  Line total:{' '}
                  <Price
                    amountMinor={item.lineTotalMinor}
                    currencyCode={order.currencyCode}
                    locale={settings.currencyLocale}
                    size="sm"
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
                  amountMinor={order.subtotalMinor}
                  currencyCode={order.currencyCode}
                  locale={settings.currencyLocale}
                />
              </dd>
            </div>
            <div className="gap-sm flex items-center justify-between">
              <dt className="text-ink-muted">Delivery</dt>
              <dd className="text-ink font-semibold">
                <Price
                  amountMinor={order.deliveryFeeMinor}
                  currencyCode={order.currencyCode}
                  locale={settings.currencyLocale}
                />
              </dd>
            </div>
            <div className="border-border pt-sm mt-xs gap-sm flex items-center justify-between border-t">
              <dt className="text-ink font-semibold">Total</dt>
              <dd className="text-ink font-semibold">
                <Price
                  amountMinor={order.totalMinor}
                  currencyCode={order.currencyCode}
                  locale={settings.currencyLocale}
                  size="lg"
                />
              </dd>
            </div>
          </dl>
        </section>

        <section
          aria-labelledby="confirmed-delivery-heading"
          className="border-border bg-surface gap-sm p-lg shadow-sm flex h-fit flex-col rounded-lg border lg:sticky lg:top-lg lg:col-span-5"
        >
          <h2 id="confirmed-delivery-heading" className="font-display text-ink text-2xl">
            Delivery details
          </h2>
          <div className="border-border pt-sm gap-2xs flex flex-col border-t">
            <p className="text-ink text-sm font-semibold">{order.customerName}</p>
            <p className="text-ink-muted text-sm">{order.email}</p>
            <p className="text-ink-muted text-sm">{order.phone}</p>
            <p className="text-ink-muted text-sm whitespace-pre-line">{order.deliveryAddress}</p>
          </div>
          <div className="border-border bg-surface-muted mt-sm p-sm rounded-md text-sm">
            <p className="text-ink">
              Payment method: <strong>{order.paymentMethod}</strong>
            </p>
          </div>
        </section>
      </div>

      <div>
        <ButtonLink href="/catalogue" variant="primary" size="lg" className="tracking-label uppercase">
          Continue Shopping
        </ButtonLink>
      </div>
    </PageContainer>
  );
}
