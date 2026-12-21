import { z } from 'zod';

export const addToCartSchema = z.object({
  productSlug: z.string().trim().min(1, 'This product is no longer available.'),
  size: z.string().trim().optional(),
  colour: z.string().trim().optional(),
});

export type AddToCartInput = z.infer<typeof addToCartSchema>;

export const changeCartLineQuantitySchema = z.object({
  variantId: z.coerce.number().int().positive(),
  delta: z.coerce
    .number()
    .int()
    .refine((value) => value === 1 || value === -1),
});

export type ChangeCartLineQuantityInput = z.infer<typeof changeCartLineQuantitySchema>;

export const removeCartLineSchema = z.object({
  variantId: z.coerce.number().int().positive(),
});

export type RemoveCartLineInput = z.infer<typeof removeCartLineSchema>;
