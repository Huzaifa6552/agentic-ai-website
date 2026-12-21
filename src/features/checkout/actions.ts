'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getDatabase } from '@/db/client';
import { clearCartCookie, readCartId } from '@/lib/cookies';
import { routeHref } from '@/lib/routes';
import { extractOrderFormValues, placeOrderForCart } from './place-order';
import type { PlaceOrderResult } from './place-order';

export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  let result: PlaceOrderResult;

  try {
    const db = getDatabase();
    const cartId = await readCartId();
    result = placeOrderForCart(db, cartId, input);
  } catch (error) {
    console.error(
      'placeOrder failed:',
      error instanceof Error ? error.message : 'Unknown server error',
    );
    return {
      status: 'error',
      reason: 'unexpected',
      message:
        "Something went wrong and your order wasn't placed. Your cart and details are still here. Please try again.",
      values: extractOrderFormValues(input),
    };
  }

  if (result.status === 'success' && result.reference) {
    await clearCartCookie();
    revalidatePath('/', 'layout');
    revalidatePath('/cart');
    redirect(routeHref(`/order-confirmation/${result.reference}`));
  }

  return result;
}
