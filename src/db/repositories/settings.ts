import { eq } from 'drizzle-orm';
import { storeSettings, type StoreSettings } from '../schema';
import { resolveOrm, type Queryable } from './queryable';

export type StoreSettingsView = StoreSettings;

const CONTROL_OR_SPACE = /[\u0000-\u001f\u007f\s]/;

/**
 * Accepts only same-origin, root-relative paths. Rejects absolute URLs,
 * protocol-relative URLs, backslashes, whitespace/control characters and
 * dot-segment traversal so settings can never point shoppers off-site.
 */
export function isInternalPath(value: string): boolean {
  if (typeof value !== 'string' || value.length === 0) return false;
  if (value.trim() !== value) return false;
  if (!value.startsWith('/') || value.startsWith('//')) return false;
  if (value.includes('\\')) return false;
  if (CONTROL_OR_SPACE.test(value)) return false;

  const pathPart = value.split(/[?#]/, 1)[0] ?? '';
  const segments = pathPart.split('/');
  if (segments.some((segment) => segment === '..' || segment === '.')) return false;

  return true;
}

function isInternalImagePath(value: string): boolean {
  return (
    isInternalPath(value) &&
    value.startsWith('/images/') &&
    !value.includes('?') &&
    !value.includes('#')
  );
}

export function getStoreSettings(db: Queryable): StoreSettingsView {
  const row = resolveOrm(db).select().from(storeSettings).where(eq(storeSettings.id, 1)).get();

  if (!row) {
    throw new Error('Store settings have not been configured.');
  }

  if (!isInternalPath(row.heroCtaHref)) {
    throw new Error('store_settings.hero_cta_href must be an internal path beginning with "/".');
  }

  if (!isInternalImagePath(row.heroImagePath)) {
    throw new Error('store_settings.hero_image_path must be an internal path under "/images/".');
  }

  return { ...row };
}
