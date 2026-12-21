'use server';

import { revalidatePath } from 'next/cache';
import { getDatabase } from '@/db/client';
import { clearCartCookie, readCartId, setCartCookie } from '@/lib/cookies';
import { EMPTY_CART_TOTALS } from './domain';
import type { CartActionResult } from './domain';
import {
  addToCartForCart,
  changeCartLineQuantityForCart,
  getCartSnapshot,
  removeCartLineForCart,
} from './service';

async function fallbackCart(): Promise<{
  cart: CartActionResult['cart'];
  empty: boolean;
}> {
  try {
    const db = getDatabase();
    const cartId = await readCartId();
    const snapshot = getCartSnapshot(db, cartId);
    return { cart: snapshot.totals, empty: snapshot.empty };
  } catch {
    return { cart: { ...EMPTY_CART_TOTALS }, empty: true };
  }
}

export async function addToCart(input: unknown): Promise<CartActionResult> {
  try {
    const db = getDatabase();
    const cookieCartId = await readCartId();
    const { result, createdCartId, mutatedCartId } = addToCartForCart(db, cookieCartId, input);

    if (result.status === 'success') {
      if (createdCartId) {
        await setCartCookie(createdCartId);
      } else if (mutatedCartId) {
        await setCartCookie(mutatedCartId);
      }
      revalidatePath('/', 'layout');
      revalidatePath('/cart');
    }

    return result;
  } catch (error) {
    console.error(
      'addToCart failed:',
      error instanceof Error ? error.message : 'Unknown server error',
    );
    const { cart, empty } = await fallbackCart();
    return {
      status: 'error',
      reason: 'unexpected',
      message: "Something went wrong and the item wasn't added. Please try again.",
      cart,
      empty,
    };
  }
}

export async function changeCartLineQuantity(input: unknown): Promise<CartActionResult> {
  try {
    const db = getDatabase();
    const cookieCartId = await readCartId();
    const { result, clearCookie } = changeCartLineQuantityForCart(db, cookieCartId, input);

    if (clearCookie) {
      await clearCartCookie();
    }
    if (result.status === 'success' || result.reason === 'line_not_found') {
      revalidatePath('/', 'layout');
      revalidatePath('/cart');
    }

    return result;
  } catch (error) {
    console.error(
      'changeCartLineQuantity failed:',
      error instanceof Error ? error.message : 'Unknown server error',
    );
    const { cart, empty } = await fallbackCart();
    return {
      status: 'error',
      reason: 'unexpected',
      message: "Something went wrong and the quantity wasn't updated. Please try again.",
      cart,
      empty,
    };
  }
}

export async function removeCartLine(input: unknown): Promise<CartActionResult> {
  try {
    const db = getDatabase();
    const cookieCartId = await readCartId();
    const { result, clearCookie } = removeCartLineForCart(db, cookieCartId, input);

    if (clearCookie) {
      await clearCartCookie();
    }
    revalidatePath('/', 'layout');
    revalidatePath('/cart');

    return result;
  } catch (error) {
    console.error(
      'removeCartLine failed:',
      error instanceof Error ? error.message : 'Unknown server error',
    );
    const { cart, empty } = await fallbackCart();
    return {
      status: 'error',
      reason: 'unexpected',
      message: "Something went wrong and the item wasn't removed. Please try again.",
      cart,
      empty,
    };
  }
}
