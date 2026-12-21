export interface ServerEnv {
  DATABASE_PATH: string;
  NEXT_PUBLIC_SITE_URL: string;
  CART_COOKIE_SECURE: boolean;
  RATE_LIMIT_SECRET: string;
  NODE_ENV: 'development' | 'production' | 'test';
}

function parseBoolean(value: string | undefined, fallback: boolean, name: string): boolean {
  if (value === undefined || value === '') return fallback;
  if (value === 'true') return true;
  if (value === 'false') return false;
  throw new Error(`${name} must be "true" or "false".`);
}

export function parseServerEnv(source: NodeJS.ProcessEnv = process.env): ServerEnv {
  const nodeEnv =
    source.NODE_ENV === 'production' || source.NODE_ENV === 'test'
      ? source.NODE_ENV
      : 'development';

  const databasePath = source.DATABASE_PATH?.trim() || './data/store.db';
  const siteUrl = source.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000';

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(siteUrl);
  } catch {
    throw new Error('NEXT_PUBLIC_SITE_URL must be a valid http(s) URL.');
  }
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new Error('NEXT_PUBLIC_SITE_URL must be a valid http(s) URL.');
  }

  const isProduction = nodeEnv === 'production';
  const cookieSecure = parseBoolean(source.CART_COOKIE_SECURE, isProduction, 'CART_COOKIE_SECURE');
  const rateLimitSecret = source.RATE_LIMIT_SECRET?.trim() ?? '';

  if (isProduction && rateLimitSecret.length < 64) {
    throw new Error('RATE_LIMIT_SECRET must be at least 64 hex characters in production.');
  }

  return {
    DATABASE_PATH: databasePath,
    NEXT_PUBLIC_SITE_URL: parsedUrl.origin,
    CART_COOKIE_SECURE: cookieSecure,
    RATE_LIMIT_SECRET: rateLimitSecret,
    NODE_ENV: nodeEnv,
  };
}

export function getServerEnv(): ServerEnv {
  return parseServerEnv(process.env);
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}
