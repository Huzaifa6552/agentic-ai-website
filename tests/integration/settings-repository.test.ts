import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getStoreSettings, isInternalPath } from '@/db/repositories/settings';
import { seedDatabase } from '@/db/seed';
import { createTestDatabase, type TestDatabase } from '../setup/test-db';

let testDb: TestDatabase;

beforeEach(() => {
  testDb = createTestDatabase();
  seedDatabase(testDb.connection);
});

afterEach(() => {
  testDb.cleanup();
});

describe('settings repository', () => {
  it('reads the singleton store settings with typed camelCase fields', () => {
    const settings = getStoreSettings(testDb.connection);

    expect(settings).toMatchObject({
      id: 1,
      storeName: 'Atelier North',
      currencyCode: 'GBP',
      currencyLocale: 'en-GB',
      deliveryFeeMinor: 499,
      heroImagePath: '/images/hero/hero.webp',
      heroCtaLabel: 'Shop the collection',
      heroCtaHref: '/catalogue',
    });
    expect(settings.heroHeadline.length).toBeGreaterThan(0);
    expect(settings.heroBody.length).toBeGreaterThan(0);
    expect(settings.heroImageAlt.length).toBeGreaterThan(10);
    expect(settings.deliverySummary).toContain('4.99');
    expect(settings.deliverySummary).toContain('Cash on Delivery');
    expect(settings.returnsSummary.length).toBeGreaterThan(10);
    expect(settings.helpDelivery).toContain('Cash on Delivery');
    expect(settings.helpReturns.length).toBeGreaterThan(10);
    expect(settings.helpPrivacy.length).toBeGreaterThan(10);
    expect(settings.helpContact.length).toBeGreaterThan(10);
    expect(Number.isNaN(Date.parse(settings.updatedAt))).toBe(false);

    // The ORM instance is accepted as well as the connection handle.
    expect(getStoreSettings(testDb.connection.orm).storeName).toBe('Atelier North');
  });

  it('fails clearly when the singleton settings row is missing', () => {
    testDb.connection.sqlite.prepare('DELETE FROM store_settings').run();
    expect(() => getStoreSettings(testDb.connection)).toThrow(/settings/i);
  });

  it('rejects external or malformed CTA targets while accepting internal paths', () => {
    const updateCta = (href: string) =>
      testDb.connection.sqlite
        .prepare('UPDATE store_settings SET hero_cta_href = ? WHERE id = 1')
        .run(href);

    for (const unsafe of [
      'https://evil.example/catalogue',
      'http://evil.example',
      '//evil.example/catalogue',
      'javascript:alert(1)',
      'catalogue',
      '/\\evil.example',
      '/catalogue with spaces\n',
    ]) {
      updateCta(unsafe);
      expect(() => getStoreSettings(testDb.connection), unsafe).toThrow(
        /internal path|hero_cta_href/i,
      );
    }

    for (const safe of ['/catalogue', '/help', '/products/tailored-linen-shirt']) {
      updateCta(safe);
      expect(getStoreSettings(testDb.connection).heroCtaHref, safe).toBe(safe);
    }
  });

  it('rejects external or malformed hero image paths', () => {
    const updateImage = (path: string) =>
      testDb.connection.sqlite
        .prepare('UPDATE store_settings SET hero_image_path = ? WHERE id = 1')
        .run(path);

    for (const unsafe of [
      'https://cdn.example/hero.webp',
      '//cdn.example/hero.webp',
      'images/hero/hero.webp',
      '/other/hero.webp',
      '/images/hero/../secret.webp',
    ]) {
      updateImage(unsafe);
      expect(() => getStoreSettings(testDb.connection), unsafe).toThrow(
        /internal|hero_image_path/i,
      );
    }

    updateImage('/images/hero/hero.webp');
    expect(getStoreSettings(testDb.connection).heroImagePath).toBe('/images/hero/hero.webp');
  });

  it('exposes a reusable internal-path check', () => {
    expect(isInternalPath('/catalogue')).toBe(true);
    expect(isInternalPath('/catalogue?category=women')).toBe(true);
    expect(isInternalPath('https://example.com')).toBe(false);
    expect(isInternalPath('//example.com')).toBe(false);
    expect(isInternalPath('')).toBe(false);
  });
});
