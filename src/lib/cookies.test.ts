import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cookies } from 'next/headers';
import {
  CART_COOKIE_MAX_AGE_SECONDS,
  CART_COOKIE_NAME,
  buildCartCookieOptions,
  clearCartCookie,
  parseCartCookieValue,
  readCartId,
  setCartCookie,
} from './cookies';

vi.mock('next/headers', () => ({
  cookies: vi.fn(),
}));

const validId = '3f4c1a2b-4d5e-4f60-8a7b-9c0d1e2f3a4b';

function mockCookieStore(initial?: string) {
  const store = new Map<string, { value: string }>();
  if (initial !== undefined) store.set(CART_COOKIE_NAME, { value: initial });
  return {
    get: vi.fn((name: string) => store.get(name)),
    set: vi.fn((name: string, value: string) => {
      store.set(name, { value });
    }),
    store,
  };
}

describe('cart cookie helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uses the contract cookie name and 30-day lifetime', () => {
    expect(CART_COOKIE_NAME).toBe('fs_cart_id');
    expect(CART_COOKIE_MAX_AGE_SECONDS).toBe(60 * 60 * 24 * 30);
  });

  it('builds HttpOnly, SameSite=Lax, root-path options', () => {
    expect(buildCartCookieOptions(false)).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: CART_COOKIE_MAX_AGE_SECONDS,
      secure: false,
    });
    expect(buildCartCookieOptions(true).secure).toBe(true);
  });

  it('accepts only UUID cookie values', () => {
    expect(parseCartCookieValue(validId)).toBe(validId);
    expect(parseCartCookieValue(validId.toUpperCase())).toBe(validId);
    expect(parseCartCookieValue('not-a-uuid')).toBeNull();
    expect(parseCartCookieValue('')).toBeNull();
    expect(parseCartCookieValue(undefined)).toBeNull();
  });

  it('reads a valid cart id from the server cookie store', async () => {
    const store = mockCookieStore(validId);
    vi.mocked(cookies).mockResolvedValue(store as never);
    await expect(readCartId()).resolves.toBe(validId);
  });

  it('ignores malformed cookie values', async () => {
    const store = mockCookieStore('bad-cookie');
    vi.mocked(cookies).mockResolvedValue(store as never);
    await expect(readCartId()).resolves.toBeNull();
  });

  it('sets the cart cookie with secure attributes', async () => {
    const store = mockCookieStore();
    vi.mocked(cookies).mockResolvedValue(store as never);
    await setCartCookie(validId);
    expect(store.set).toHaveBeenCalledWith(
      CART_COOKIE_NAME,
      validId,
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: CART_COOKIE_MAX_AGE_SECONDS,
      }),
    );
  });

  it('clears the cart cookie with Max-Age zero', async () => {
    const store = mockCookieStore(validId);
    vi.mocked(cookies).mockResolvedValue(store as never);
    await clearCartCookie();
    expect(store.set).toHaveBeenCalledWith(
      CART_COOKIE_NAME,
      '',
      expect.objectContaining({ maxAge: 0, httpOnly: true, path: '/' }),
    );
  });
});
