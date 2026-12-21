import { cookies } from 'next/headers';
import { getServerEnv } from './env';
import { isUuid, parseUuid, UUID_PATTERN } from './uuid';

export const CART_COOKIE_NAME = 'fs_cart_id';
export const CART_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export { isUuid };
export { UUID_PATTERN };

export interface CartCookieOptions {
  httpOnly: true;
  sameSite: 'lax';
  path: '/';
  maxAge: number;
  secure: boolean;
}

export function parseCartCookieValue(value: string | undefined | null): string | null {
  return parseUuid(value);
}

export function buildCartCookieOptions(secure?: boolean): CartCookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: CART_COOKIE_MAX_AGE_SECONDS,
    secure: secure ?? getServerEnv().CART_COOKIE_SECURE,
  };
}

export async function readCartId(): Promise<string | null> {
  const cookieStore = await cookies();
  return parseCartCookieValue(cookieStore.get(CART_COOKIE_NAME)?.value);
}

export async function setCartCookie(cartId: string): Promise<void> {
  if (!isUuid(cartId)) {
    throw new Error('Cannot set a cart cookie with an invalid cart id.');
  }
  const cookieStore = await cookies();
  cookieStore.set(CART_COOKIE_NAME, cartId.toLowerCase(), buildCartCookieOptions());
}

export async function clearCartCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(CART_COOKIE_NAME, '', {
    ...buildCartCookieOptions(),
    maxAge: 0,
  });
}
