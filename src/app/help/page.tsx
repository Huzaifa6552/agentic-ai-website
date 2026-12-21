import type { Metadata } from 'next';
import { PageContainer } from '@/components/layout/PageContainer';
import { getDatabase } from '@/db/client';
import { getStoreSettings } from '@/db/repositories/settings';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Help & Policies',
};

export default function HelpPage() {
  const settings = getStoreSettings(getDatabase());

  return (
    <PageContainer className="gap-xl py-xl flex flex-col md:py-2xl">
      <div className="border-border gap-xs pb-lg flex flex-col border-b">
        <p className="text-ink-muted text-xs font-semibold tracking-label uppercase">
          Client care
        </p>
        <h1 className="font-display text-ink text-3xl md:text-4xl">Help &amp; Policies</h1>
        <p className="text-ink-muted max-w-prose text-base leading-relaxed">
          Everything you need to know about delivery, returns, privacy and reaching our team.
        </p>
      </div>

      <div className="gap-xl grid grid-cols-1 lg:grid-cols-12">
        <div className="gap-sm flex flex-col lg:col-span-4">
          <p className="text-ink-muted text-xs font-semibold tracking-label uppercase">
            At your service
          </p>
          <h2 className="font-display text-ink text-2xl leading-snug">
            Thoughtful service, from order to doorstep.
          </h2>
          <p className="text-ink-muted max-w-prose text-sm leading-relaxed">
            We keep ordering simple: clear delivery, easy returns and real help when you need it.
            Payment is by Cash on Delivery on every order.
          </p>
        </div>

        <div className="border-border flex flex-col border-t lg:col-span-8">
          <section className="border-border gap-sm py-lg grid grid-cols-1 border-b md:grid-cols-3">
            <h2 className="font-display text-ink text-xl">Delivery</h2>
            <p className="text-ink-muted text-base leading-relaxed md:col-span-2">
              {settings.helpDelivery}
            </p>
          </section>
          <section className="border-border gap-sm py-lg grid grid-cols-1 border-b md:grid-cols-3">
            <h2 className="font-display text-ink text-xl">Returns</h2>
            <p className="text-ink-muted text-base leading-relaxed md:col-span-2">
              {settings.helpReturns}
            </p>
          </section>
          <section className="border-border gap-sm py-lg grid grid-cols-1 border-b md:grid-cols-3">
            <h2 className="font-display text-ink text-xl">Privacy</h2>
            <p className="text-ink-muted text-base leading-relaxed md:col-span-2">
              {settings.helpPrivacy}
            </p>
          </section>
          <section className="gap-sm py-lg grid grid-cols-1 md:grid-cols-3">
            <h2 className="font-display text-ink text-xl">Contact</h2>
            <p className="text-ink-muted text-base leading-relaxed md:col-span-2">
              {settings.helpContact}
            </p>
          </section>
        </div>
      </div>
    </PageContainer>
  );
}
