import { z } from 'zod';

const PHONE_PATTERN = /^\+?[0-9 ().-]+$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function hasValidPhone(value: string): boolean {
  if (!PHONE_PATTERN.test(value)) return false;
  const digits = value.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export const placeOrderSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, 'Enter your full name.')
    .max(100, 'Full name must be 100 characters or fewer.'),
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email address.')
    .max(254, 'Email address must be 254 characters or fewer.')
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address, like name@example.com.'),
  phone: z
    .string()
    .trim()
    .min(1, 'Enter your phone number.')
    .refine(hasValidPhone, 'Enter a valid phone number with 7 to 15 digits.'),
  deliveryAddress: z
    .string()
    .trim()
    .min(1, 'Enter your delivery address.')
    .max(500, 'Delivery address must be 500 characters or fewer.'),
  checkoutToken: z
    .string()
    .trim()
    .regex(UUID_PATTERN, 'Your checkout has expired. Return to your cart to try again.'),
});

export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;
