import { describe, expect, it } from 'vitest';
import { parseServerEnv } from './env';

describe('parseServerEnv', () => {
  it('uses safe development defaults', () => {
    const env = parseServerEnv({ NODE_ENV: 'development' });
    expect(env.DATABASE_PATH).toBe('./data/store.db');
    expect(env.NEXT_PUBLIC_SITE_URL).toBe('http://localhost:3000');
    expect(env.CART_COOKIE_SECURE).toBe(false);
    expect(env.RATE_LIMIT_SECRET).toBe('');
  });

  it('parses explicit values and cookie flags', () => {
    const env = parseServerEnv({
      NODE_ENV: 'production',
      DATABASE_PATH: './data/custom.db',
      NEXT_PUBLIC_SITE_URL: 'https://shop.example.com',
      CART_COOKIE_SECURE: 'true',
      RATE_LIMIT_SECRET: 'a'.repeat(64),
    });
    expect(env.DATABASE_PATH).toBe('./data/custom.db');
    expect(env.NEXT_PUBLIC_SITE_URL).toBe('https://shop.example.com');
    expect(env.CART_COOKIE_SECURE).toBe(true);
    expect(env.RATE_LIMIT_SECRET).toBe('a'.repeat(64));
  });

  it('defaults the cookie to secure in production', () => {
    const env = parseServerEnv({
      NODE_ENV: 'production',
      RATE_LIMIT_SECRET: 'b'.repeat(64),
    });
    expect(env.CART_COOKIE_SECURE).toBe(true);
  });

  it('requires a strong rate-limit secret in production', () => {
    expect(() =>
      parseServerEnv({
        NODE_ENV: 'production',
        RATE_LIMIT_SECRET: '',
      }),
    ).toThrow(/RATE_LIMIT_SECRET/);
    expect(() =>
      parseServerEnv({
        NODE_ENV: 'production',
        RATE_LIMIT_SECRET: 'too-short',
      }),
    ).toThrow(/RATE_LIMIT_SECRET/);
  });

  it('rejects an invalid public site URL', () => {
    expect(() =>
      parseServerEnv({
        NODE_ENV: 'development',
        NEXT_PUBLIC_SITE_URL: 'not-a-url',
      }),
    ).toThrow(/NEXT_PUBLIC_SITE_URL/);
  });
});
