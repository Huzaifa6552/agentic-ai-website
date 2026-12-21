import type { Metadata } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SkipLink } from '@/components/layout/SkipLink';
import { AnnouncerProvider } from '@/components/ui/Announcer';
import { getDatabase } from '@/db/client';
import { getActiveCategories } from '@/db/repositories/catalogue';
import { getHeaderCartCount } from '@/db/repositories/carts';
import { getStoreSettings } from '@/db/repositories/settings';
import { readCartId } from '@/lib/cookies';
import './globals.css';

const displayFont = localFont({
  src: [
    {
      path: '../fonts/dm-serif-display-regular.woff2',
      weight: '400',
      style: 'normal',
    },
  ],
  variable: '--font-display',
  display: 'swap',
});

const sansFont = localFont({
  src: [
    {
      path: '../fonts/inter-regular.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../fonts/inter-semibold.woff2',
      weight: '600',
      style: 'normal',
    },
  ],
  variable: '--font-sans',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = getStoreSettings(getDatabase());
  return {
    title: {
      default: `${settings.storeName} | Modern fashion, delivered`,
      template: `%s | ${settings.storeName}`,
    },
    description: settings.heroBody,
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const db = getDatabase();
  const settings = getStoreSettings(db);
  const categories = getActiveCategories(db);
  const cartId = await readCartId();
  const cartCount = getHeaderCartCount(db, cartId);

  return (
    <html lang="en" className={`${displayFont.variable} ${sansFont.variable}`}>
      <body className="bg-canvas text-ink flex min-h-screen flex-col antialiased">
        <AnnouncerProvider>
          <SkipLink />
          <SiteHeader
            storeName={settings.storeName}
            categories={categories}
            cartCount={cartCount}
          />
          <main id="main" tabIndex={-1} className="flex-1">
            {children}
          </main>
          <SiteFooter storeName={settings.storeName} />
        </AnnouncerProvider>
      </body>
    </html>
  );
}
